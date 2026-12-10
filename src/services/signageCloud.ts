import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { initFirebase } from '@/services/firebase';
import { getMediaBlob, saveMediaBlob } from '@/services/mediaDb';
import type { SignageStateSnapshot } from '@/types/signage';

const TENANT_ID = 'heladeria-kopitos';
const CHUNK_CHAR_SIZE = 650_000; // ~485 KB binarios por doc (seguro debajo del límite de 1 MB de Firestore)
const MAX_CLOUD_VIDEO_BYTES = 14 * 1024 * 1024; // 14 MB máx. para videos subidos directo a Firestore

/** Limpia valores undefined antes de guardar en Firestore */
function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export interface PreparedCloudMedia {
  blob: Blob;
  mimeType: string;
  name: string;
}

const EXT_TO_MIME: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogg': 'video/ogg',
  '.ogv': 'video/ogg',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

/** Detecta el MIME real aunque Android/algunos navegadores entreguen file.type vacío */
export function inferMediaMimeType(file: Pick<File, 'type' | 'name'>): string {
  if (file.type && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
    return file.type;
  }
  const lower = (file.name || '').toLowerCase();
  const dotIdx = lower.lastIndexOf('.');
  if (dotIdx >= 0) {
    const ext = lower.slice(dotIdx);
    if (EXT_TO_MIME[ext]) return EXT_TO_MIME[ext];
  }
  return file.type || '';
}

function readFileWithFileReader(file: Blob): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el contenido binario del archivo.'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Error leyendo archivo'));
    reader.readAsArrayBuffer(file);
  });
}

function isFilePermissionReadError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name || '') : '';
  const msg = 'message' in err ? String((err as { message?: unknown }).message || '') : '';
  return (
    name === 'NotReadableError' ||
    name === 'SecurityError' ||
    msg.toLowerCase().includes('could not be read') ||
    msg.toLowerCase().includes('permission problems')
  );
}

/**
 * Copia el archivo seleccionado a un Blob en memoria apenas se elige en el input.
 * Evita que Chrome en Android revoque el permiso temporal (NotReadableError) durante
 * la optimización, subida por fragmentos o guardado en caché local.
 */
export async function snapshotFileToMemory(file: File): Promise<PreparedCloudMedia> {
  const mimeType = inferMediaMimeType(file);
  const isImage = mimeType.startsWith('image/');
  const isVideo = mimeType.startsWith('video/');

  if (!isImage && !isVideo) {
    throw new Error('Formato no soportado. Usá videos (.mp4, .webm, .mov) o imágenes (.jpg, .png, .webp).');
  }

  if (isVideo && file.size > MAX_CLOUD_VIDEO_BYTES) {
    throw new Error(
      `El video pesa ${(file.size / (1024 * 1024)).toFixed(1)} MB. Para subirlo directo a la nube el límite es 14 MB (podés comprimirlo o pegar un link URL directo).`
    );
  }

  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch (firstErr) {
    try {
      buffer = await readFileWithFileReader(file);
    } catch (secondErr) {
      if (isFilePermissionReadError(firstErr) || isFilePermissionReadError(secondErr)) {
        throw new Error(
          `No se pudo leer "${file.name}" desde el dispositivo. Si está en Google Fotos, Drive o "Recientes", descargalo primero a la carpeta Descargas (almacenamiento interno) y volvé a elegirlo.`
        );
      }
      throw secondErr;
    }
  }

  return {
    blob: new Blob([buffer], { type: mimeType }),
    mimeType,
    name: file.name,
  };
}

/** Convierte un ArrayBuffer a base64 sin depender de FileReader (chunks múltiplos de 3 bytes) */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 30_720; // 3 * 10240: sin padding intermedio y seguro para String.fromCharCode
  const parts: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const slice = bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length));
    let binary = '';
    for (let i = 0; i < slice.length; i++) {
      binary += String.fromCharCode(slice[i]);
    }
    parts.push(btoa(binary));
  }
  return parts.join('');
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  return new Blob([new Uint8Array(byteNumbers)], { type: mimeType });
}

/** Optimiza imágenes grandes (hasta 1920px) para que suban rápido y se vean nítidas en TV */
async function optimizeImageIfNeeded(
  sourceBlob: Blob,
  mimeType: string
): Promise<{ blob: Blob; mimeType: string }> {
  if (!mimeType.startsWith('image/') || mimeType === 'image/svg+xml' || sourceBlob.size < 420_000) {
    return { blob: sourceBlob, mimeType: mimeType || 'image/jpeg' };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(sourceBlob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1920;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ blob: sourceBlob, mimeType });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (out) => {
          if (out && out.size < sourceBlob.size) {
            resolve({ blob: out, mimeType: 'image/webp' });
          } else {
            resolve({ blob: sourceBlob, mimeType });
          }
        },
        'image/webp',
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ blob: sourceBlob, mimeType });
    };
    img.src = url;
  });
}

export async function subscribeSignageConfig(
  onRemoteSnapshot: (snapshot: Partial<SignageStateSnapshot> | null, fromCache: boolean) => void,
  onError?: (err: Error) => void
): Promise<Unsubscribe> {
  const { db } = await initFirebase();
  const configRef = doc(db, 'tenants', TENANT_ID, 'signage', 'config');

  return onSnapshot(
    configRef,
    (snap) => {
      if (snap.exists()) {
        onRemoteSnapshot(snap.data() as Partial<SignageStateSnapshot>, snap.metadata.fromCache);
      } else {
        onRemoteSnapshot(null, snap.metadata.fromCache);
      }
    },
    (err) => {
      console.error('[SignageCloud] Error en suscripción tiempo real:', err);
      onError?.(err);
    }
  );
}

export async function saveSignageConfigToCloud(
  snapshot: SignageStateSnapshot,
  clientId: string
): Promise<void> {
  const { db } = await initFirebase();
  const configRef = doc(db, 'tenants', TENANT_ID, 'signage', 'config');
  await setDoc(
    configRef,
    stripUndefined({
      ...snapshot,
      lastWriterId: clientId,
    })
  );
}

/**
 * Sube una imagen o video (hasta 14 MB) a Firestore dividido en fragmentos seguros,
 * para que cualquier TV o celular lo descargue automáticamente sin requerir Firebase Storage pago.
 */
export async function uploadCloudMedia(
  mediaId: string,
  source: File | PreparedCloudMedia,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; mimeType: string; sizeBytes: number }> {
  const prepared = source instanceof File ? await snapshotFileToMemory(source) : source;
  const isImage = prepared.mimeType.startsWith('image/');
  const isVideo = prepared.mimeType.startsWith('video/');

  if (!isImage && !isVideo) {
    throw new Error('Formato no soportado. Usá videos (.mp4, .webm, .mov) o imágenes (.jpg, .png, .webp).');
  }

  let finalBlob: Blob = prepared.blob;
  let finalMime = prepared.mimeType;

  if (isImage) {
    const opt = await optimizeImageIfNeeded(prepared.blob, prepared.mimeType);
    finalBlob = opt.blob;
    finalMime = opt.mimeType;
  } else if (finalBlob.size > MAX_CLOUD_VIDEO_BYTES) {
    throw new Error(
      `El video pesa ${(finalBlob.size / (1024 * 1024)).toFixed(1)} MB. Para subirlo directo a la nube el límite es 14 MB (podés comprimirlo o pegar un link URL directo).`
    );
  }

  onProgress?.(10);
  const finalBuffer = await finalBlob.arrayBuffer();
  const rawBase64 = arrayBufferToBase64(finalBuffer);

  const { db } = await initFirebase();
  const mediaDocRef = doc(db, 'tenants', TENANT_ID, 'signage_media', mediaId);

  const totalChunks = Math.ceil(rawBase64.length / CHUNK_CHAR_SIZE);

  // Si entra en un solo doc (< 650k chars), lo guardamos directo sin subcolección
  if (totalChunks <= 1) {
    await setDoc(mediaDocRef, {
      mimeType: finalMime,
      sizeBytes: finalBlob.size,
      totalChunks: 1,
      inlineData: rawBase64,
      updatedAt: Date.now(),
    });
    onProgress?.(100);
  } else {
    for (let i = 0; i < totalChunks; i++) {
      const part = rawBase64.slice(i * CHUNK_CHAR_SIZE, (i + 1) * CHUNK_CHAR_SIZE);
      const chunkRef = doc(
        db,
        'tenants',
        TENANT_ID,
        'signage_media',
        mediaId,
        'chunks',
        String(i).padStart(4, '0')
      );
      await setDoc(chunkRef, { index: i, data: part });
      onProgress?.(Math.round(15 + ((i + 1) / totalChunks) * 80));
    }

    await setDoc(mediaDocRef, {
      mimeType: finalMime,
      sizeBytes: finalBlob.size,
      totalChunks,
      updatedAt: Date.now(),
    });
    onProgress?.(100);
  }

  // Guardar también en caché local de este navegador (sin abortar la subida si IndexedDB falla)
  try {
    await saveMediaBlob(`blob-${mediaId}`, finalBlob);
  } catch (err) {
    console.warn('[SignageCloud] No se pudo cachear localmente en IndexedDB:', err);
  }

  return {
    blob: finalBlob,
    mimeType: finalMime,
    sizeBytes: finalBlob.size,
  };
}

/**
 * Obtiene un archivo multimedia: primero desde caché local IndexedDB,
 * y si este TV todavía no lo tiene, lo descarga de Firestore y lo cachea localmente.
 */
export async function resolveCloudMediaBlob(
  cloudMediaId?: string,
  localBlobKey?: string
): Promise<Blob | null> {
  const cacheKey = localBlobKey || (cloudMediaId ? `blob-${cloudMediaId}` : '');
  if (cacheKey) {
    try {
      const cached = await getMediaBlob(cacheKey);
      if (cached) return cached;
    } catch {
      // Continuar a descarga desde la nube
    }
  }

  if (!cloudMediaId) return null;

  try {
    const { db } = await initFirebase();
    const mediaDocRef = doc(db, 'tenants', TENANT_ID, 'signage_media', cloudMediaId);
    const metaSnap = await getDoc(mediaDocRef);
    if (!metaSnap.exists()) return null;

    const meta = metaSnap.data() as {
      mimeType?: string;
      totalChunks?: number;
      inlineData?: string;
    };

    const mimeType = meta.mimeType || 'application/octet-stream';
    let fullBase64 = '';

    if (meta.inlineData) {
      fullBase64 = meta.inlineData;
    } else {
      const chunksCol = collection(db, 'tenants', TENANT_ID, 'signage_media', cloudMediaId, 'chunks');
      const chunksSnap = await getDocs(chunksCol);
      const ordered = chunksSnap.docs
        .map((d) => d.data() as { index: number; data: string })
        .sort((a, b) => a.index - b.index);
      fullBase64 = ordered.map((c) => c.data).join('');
    }

    if (!fullBase64) return null;
    const blob = base64ToBlob(fullBase64, mimeType);

    if (cacheKey) {
      try {
        await saveMediaBlob(cacheKey, blob);
      } catch {
        // No bloquear reproducción si IndexedDB falla
      }
    }

    return blob;
  } catch (err) {
    console.warn('[SignageCloud] No se pudo descargar archivo multimedia de la nube:', cloudMediaId, err);
    return null;
  }
}

export async function deleteCloudMedia(cloudMediaId: string): Promise<void> {
  try {
    const { db } = await initFirebase();
    const chunksCol = collection(db, 'tenants', TENANT_ID, 'signage_media', cloudMediaId, 'chunks');
    const chunksSnap = await getDocs(chunksCol);
    for (const d of chunksSnap.docs) {
      await deleteDoc(d.ref);
    }
    const mediaDocRef = doc(db, 'tenants', TENANT_ID, 'signage_media', cloudMediaId);
    await deleteDoc(mediaDocRef);
  } catch (err) {
    console.warn('[SignageCloud] Error eliminando media en la nube:', err);
  }
}
