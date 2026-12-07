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

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Error leyendo archivo'));
    reader.readAsDataURL(blob);
  });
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
async function optimizeImageIfNeeded(file: File): Promise<{ blob: Blob; mimeType: string }> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.size < 420_000) {
    return { blob: file, mimeType: file.type || 'image/jpeg' };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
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
        resolve({ blob: file, mimeType: file.type });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (out) => {
          if (out && out.size < file.size) {
            resolve({ blob: out, mimeType: 'image/webp' });
          } else {
            resolve({ blob: file, mimeType: file.type });
          }
        },
        'image/webp',
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ blob: file, mimeType: file.type });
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
  file: File,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; mimeType: string; sizeBytes: number }> {
  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');

  if (!isImage && !isVideo) {
    throw new Error('Formato no soportado. Usá videos (.mp4, .webm) o imágenes (.jpg, .png, .webp).');
  }

  let finalBlob: Blob = file;
  let finalMime = file.type;

  if (isImage) {
    const opt = await optimizeImageIfNeeded(file);
    finalBlob = opt.blob;
    finalMime = opt.mimeType;
  } else if (finalBlob.size > MAX_CLOUD_VIDEO_BYTES) {
    throw new Error(
      `El video pesa ${(finalBlob.size / (1024 * 1024)).toFixed(1)} MB. Para subirlo directo a la nube el límite es 14 MB (podés comprimirlo o pegar un link URL directo).`
    );
  }

  onProgress?.(10);
  const dataUrl = await blobToDataUrl(finalBlob);
  const commaIdx = dataUrl.indexOf(',');
  const rawBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;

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

  // Guardar también en caché local de este navegador para reproducción inmediata
  await saveMediaBlob(`blob-${mediaId}`, finalBlob);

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
