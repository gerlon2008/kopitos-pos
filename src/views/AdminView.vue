<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  DollarSign,
  IceCreamCone,
  Film,
  Monitor,
  ExternalLink,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  ShoppingBag,
  Search,
  Home,
  Image as ImageIcon,
  Video as VideoIcon,
  LayoutTemplate,
  Lock,
  Unlock,
  Cloud,
  CloudOff,
  Link2,
  AlertCircle,
  Check,
  EyeOff,
} from 'lucide-vue-next';
import { useSignageStore } from '@/stores/signage';
import {
  resolveCloudMediaBlob,
  snapshotFileToMemory,
  type PreparedCloudMedia,
} from '@/services/signageCloud';
import type { BgIntensity, ColumnNumber, MediaPlaylistItem, SeasonalTheme } from '@/types/signage';
import KopitosLogo from '@/components/signage/KopitosLogo.vue';
import AnimatedBackground from '@/components/signage/AnimatedBackground.vue';
import SeasonalEffects from '@/components/signage/SeasonalEffects.vue';

type AdminTab = 'precios' | 'sabores' | 'media' | 'pantalla';

const ADMIN_SESSION_KEY = 'kopitos_admin_unlocked_v1';

const router = useRouter();
const signage = useSignageStore();

const activeTab = ref<AdminTab>('precios');
const toastMessage = ref<string | null>(null);
const toastType = ref<'success' | 'error'>('success');
let toastTimeout: ReturnType<typeof setTimeout> | null = null;

// --- SEGURIDAD PIN PARA /admin ---
const pinInput = ref('');
const pinError = ref(false);
const sessionUnlocked = ref<boolean>(sessionStorage.getItem(ADMIN_SESSION_KEY) === '1');
const newPinDraft = ref('');

const isAdminUnlocked = computed(() => {
  if (!signage.settings.adminPinEnabled) return true;
  return sessionUnlocked.value;
});

function appendPinDigit(digit: string) {
  pinError.value = false;
  if (pinInput.value.length >= 8) return;
  pinInput.value += digit;
  // Auto-validar apenas coincide con el largo del PIN actual
  const expected = (signage.settings.adminPin || '1234').trim();
  if (pinInput.value.length === expected.length) {
    submitPin();
  }
}

function backspacePin() {
  pinError.value = false;
  pinInput.value = pinInput.value.slice(0, -1);
}

function submitPin() {
  const expected = (signage.settings.adminPin || '1234').trim();
  if (pinInput.value.trim() === expected) {
    sessionUnlocked.value = true;
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    pinInput.value = '';
    pinError.value = false;
  } else {
    pinError.value = true;
    pinInput.value = '';
  }
}

function lockAdminSession() {
  sessionUnlocked.value = false;
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  pinInput.value = '';
}

function handleSaveNewPin() {
  const clean = newPinDraft.value.replace(/\D/g, '').trim();
  if (clean.length < 4 || clean.length > 8) {
    showToast('El PIN debe tener entre 4 y 8 números');
    return;
  }
  signage.settings.adminPin = clean;
  signage.saveChanges();
  newPinDraft.value = '';
  showToast('PIN actualizado en la nube para todos los dispositivos');
}

function showToast(msg: string, type: 'success' | 'error' = 'success') {
  toastMessage.value = msg;
  toastType.value = type;
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastMessage.value = null;
  }, type === 'error' ? 6500 : 3200);
}

// --- TAB PRECIOS ---
const newWeightLabel = ref('');
const newWeightSubtitle = ref('Hasta 2 sabores');
const newWeightPrice = ref<number>(10000);
const newCatItemDraft = ref<Record<string, { label: string; price: number }>>({});

function getCatDraft(catId: string) {
  if (!newCatItemDraft.value[catId]) {
    newCatItemDraft.value[catId] = { label: '', price: 5000 };
  }
  return newCatItemDraft.value[catId];
}

function handleAddWeightPrice() {
  if (!newWeightLabel.value.trim()) return;
  signage.addWeightPrice(newWeightLabel.value, newWeightSubtitle.value, newWeightPrice.value);
  newWeightLabel.value = '';
  newWeightSubtitle.value = 'Hasta 2 sabores';
  newWeightPrice.value = 10000;
  showToast('Formato agregado a "Potes por Peso" y sincronizado en TV 2');
}

function handleAddCategoryItem(catId: string, catTitle: string) {
  const draft = getCatDraft(catId);
  if (!draft.label.trim()) return;
  signage.addCategoryItem(catId, draft.label, draft.price);
  draft.label = '';
  draft.price = 5000;
  showToast(`Producto agregado a "${catTitle}" y sincronizado en TV 2`);
}

function handleSyncFromPos() {
  const count = signage.syncPricesFromPos();
  if (count > 0) {
    showToast(`Se actualizaron ${count} precios desde la app de ventas (POS)`);
  } else {
    showToast('Los precios vinculados ya coinciden con el POS');
  }
}

// --- TAB SABORES ---
type FlavorFilter = 'all' | 'carried' | 'available' | 'out_of_stock' | 'not_carried';
const flavorSearch = ref('');
const flavorFilter = ref<FlavorFilter>('all');
const newFlavorName = ref('');
const newFlavorColumn = ref<ColumnNumber>(1);
const editingFlavorId = ref<string | null>(null);
const editingFlavorText = ref('');

const isFlavorListFiltered = computed(
  () => flavorFilter.value !== 'all' || flavorSearch.value.trim().length > 0
);

function getFilteredColumnFlavors(col: ColumnNumber) {
  const term = flavorSearch.value.trim().toLowerCase();
  return signage.getFlavorsByColumn(col, 'all').filter((f) => {
    if (flavorFilter.value === 'carried' && !f.carried) return false;
    if (flavorFilter.value === 'available' && !(f.carried && f.active)) return false;
    if (flavorFilter.value === 'out_of_stock' && !(f.carried && !f.active)) return false;
    if (flavorFilter.value === 'not_carried' && f.carried) return false;
    if (term && !f.name.toLowerCase().includes(term)) return false;
    return true;
  });
}

function handleAddFlavor() {
  if (!newFlavorName.value.trim()) return;
  signage.addFlavor(newFlavorName.value, newFlavorColumn.value);
  showToast(`"${newFlavorName.value.trim()}" agregado a Columna ${newFlavorColumn.value}`);
  newFlavorName.value = '';
}

function startEditFlavor(id: string, currentName: string) {
  editingFlavorId.value = id;
  editingFlavorText.value = currentName;
}

function commitEditFlavor(id: string) {
  if (editingFlavorId.value !== id) return;
  const trimmed = editingFlavorText.value.trim();
  if (trimmed) {
    signage.updateFlavor(id, { name: trimmed });
  }
  editingFlavorId.value = null;
  editingFlavorText.value = '';
}

// --- TAB VIDEOS Y PROMOS ---
const uploadInput = ref<HTMLInputElement | null>(null);
const isUploading = ref(false);
const uploadProgress = ref(0);
const isDraggingMedia = ref(false);
const uploadDurationSec = ref(8);
const previewUrls = ref<Record<string, string>>({});

const remoteUrlInput = ref('');
const remoteUrlTitle = ref('');
const remoteUrlType = ref<'video' | 'image'>('video');

const newSlideTag = ref("PROMO KOPITO'S");
const newSlideTitle = ref('');
const newSlideSubtitle = ref('');
const newSlideCta = ref('¡PROBALO HOY!');

const sortedPlaylist = computed(() =>
  [...signage.playlist].sort((a, b) => a.order - b.order)
);

const totalMediaSizeMB = computed(() => {
  const bytes = signage.playlist.reduce((acc, i) => acc + (i.fileSizeBytes || 0), 0);
  return (bytes / (1024 * 1024)).toFixed(1);
});

function formatBytes(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getPreviewSrc(item: MediaPlaylistItem): string | null {
  if (item.remoteUrl) return item.remoteUrl;
  const key = item.mediaBlobKey || (item.cloudMediaId ? `blob-${item.cloudMediaId}` : '');
  return key ? previewUrls.value[key] || null : null;
}

async function hydratePreviews() {
  const activeMap = new Map<string, { cloudMediaId?: string; localBlobKey?: string }>();
  for (const item of signage.playlist) {
    if (!item.remoteUrl && (item.mediaBlobKey || item.cloudMediaId)) {
      const key = item.mediaBlobKey || `blob-${item.cloudMediaId}`;
      activeMap.set(key, { cloudMediaId: item.cloudMediaId, localBlobKey: item.mediaBlobKey });
    }
  }
  for (const key of Object.keys(previewUrls.value)) {
    if (!activeMap.has(key)) {
      URL.revokeObjectURL(previewUrls.value[key]);
      delete previewUrls.value[key];
    }
  }
  for (const [key, info] of activeMap.entries()) {
    if (!previewUrls.value[key]) {
      const blob = await resolveCloudMediaBlob(info.cloudMediaId, info.localBlobKey);
      if (blob) {
        previewUrls.value[key] = URL.createObjectURL(blob);
      }
    }
  }
}

async function processIncomingMediaFiles(files: FileList | File[]) {
  const list = Array.from(files);
  if (list.length === 0) return;

  isUploading.value = true;
  uploadProgress.value = 3;
  let added = 0;
  try {
    // Copiar todos los archivos a memoria de inmediato mientras el permiso del selector está activo
    const preparedList: PreparedCloudMedia[] = [];
    for (const file of list) {
      preparedList.push(await snapshotFileToMemory(file));
    }
    uploadProgress.value = 8;

    for (const prepared of preparedList) {
      await signage.addMediaFile(prepared, uploadDurationSec.value, (pct) => {
        uploadProgress.value = pct;
      });
      added++;
    }
    await hydratePreviews();
    showToast(`${added} archivo(s) subidos a la nube y enviados a todos los TVs`);
  } catch (err) {
    if (added > 0) {
      await hydratePreviews().catch(() => undefined);
    }
    showToast(err instanceof Error ? err.message : 'Error subiendo archivo', 'error');
  } finally {
    isUploading.value = false;
    uploadProgress.value = 0;
  }
}

function handleAddRemoteUrl() {
  if (!remoteUrlInput.value.trim()) return;
  signage.addRemoteMediaUrl(
    remoteUrlInput.value,
    remoteUrlType.value,
    remoteUrlTitle.value,
    uploadDurationSec.value
  );
  remoteUrlInput.value = '';
  remoteUrlTitle.value = '';
  showToast('Link multimedia agregado y sincronizado en todos los TVs');
}

async function handleFilesSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  if (!input.files || input.files.length === 0) return;
  const pickedFiles = Array.from(input.files);
  try {
    await processIncomingMediaFiles(pickedFiles);
  } finally {
    input.value = '';
  }
}

async function handleMediaDrop(event: DragEvent) {
  isDraggingMedia.value = false;
  const files = event.dataTransfer?.files;
  if (!files || files.length === 0) return;
  await processIncomingMediaFiles(Array.from(files));
}

function handleAddNativeSlide() {
  if (!newSlideTitle.value.trim()) return;
  signage.addNativeSlide(
    newSlideTitle.value,
    newSlideTag.value,
    newSlideSubtitle.value,
    newSlideCta.value
  );
  newSlideTitle.value = '';
  newSlideSubtitle.value = '';
  showToast('Nueva placa promocional Kopito\'s agregada a la playlist');
}

async function handleRemovePlaylistItem(id: string) {
  await signage.removePlaylistItem(id);
  await hydratePreviews();
  showToast('Pieza eliminada de la playlist');
}

// --- TAB PANTALLA Y EFECTOS ---
const importFileInput = ref<HTMLInputElement | null>(null);
const logoFileInput = ref<HTMLInputElement | null>(null);

function handleLogoUpload(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  const isValid =
    file.type === 'image/svg+xml' ||
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    file.name.toLowerCase().endsWith('.svg');

  if (!isValid) {
    showToast('Subí tu logo en formato .SVG (recomendado) o .PNG con fondo transparente', 'error');
    input.value = '';
    return;
  }

  if (file.size > 450 * 1024) {
    showToast('El logo debe pesar menos de 450 KB para sincronizar en la nube (recomendado: .SVG).', 'error');
    input.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    signage.settings.customLogo = {
      ...signage.settings.customLogo,
      dataUrl: String(reader.result || ''),
      fileName: file.name,
    };
    signage.saveChanges();
    showToast(`Logo "${file.name}" cargado y sincronizado en los monitores`);
    input.value = '';
  };
  reader.onerror = () => {
    showToast(
      'No se pudo leer el logo desde el dispositivo. Guardalo en la carpeta Descargas e intentá de nuevo.',
      'error'
    );
    input.value = '';
  };
  reader.readAsDataURL(file);
}

function handleClearCustomLogo() {
  signage.settings.customLogo = {
    dataUrl: null,
    fileName: undefined,
    colorMode: 'white',
    scale: 1,
  };
  signage.saveChanges();
  showToast('Logo restaurado al diseño vectorial por defecto');
}

const intensityOptions: { value: BgIntensity; label: string; desc: string }[] = [
  { value: 'suave', label: 'Suave', desc: 'Movimiento muy sutil y calma visual máxima.' },
  { value: 'medio', label: 'Medio (Recomendado)', desc: 'Equilibrio ideal anti-burn-in para TV 43".' },
  { value: 'intenso', label: 'Intenso', desc: 'Mayor contraste de manchas verdes dinámicas.' },
  { value: 'estatico', label: 'Estático', desc: 'Sin animación (fondo verde esmeralda fijo).' },
];

const seasonalOptions: { value: SeasonalTheme; emoji: string; label: string; desc: string }[] = [
  { value: 'ninguno', emoji: '✨', label: 'Normal', desc: 'Sin decoración extra.' },
  { value: 'navidad', emoji: '❄️', label: 'Navidad', desc: 'Nieve cayendo, luces y nieve acumulada.' },
  { value: 'anio_nuevo', emoji: '🥂', label: 'Año Nuevo', desc: 'Destellos dorados y brillos festivos.' },
  { value: 'san_valentin', emoji: '💖', label: 'San Valentín', desc: 'Corazones rosas flotando suavemente.' },
  { value: 'primavera', emoji: '🌸', label: 'Primavera', desc: 'Pétalos suaves cayendo con brisa.' },
  { value: 'halloween', emoji: '🎃', label: 'Halloween', desc: 'Brasas naranjas y siluetas sutiles.' },
];

function openMonitorPopup(path: string, windowName: string, leftOffset: number) {
  const features = `popup=yes,width=1280,height=720,left=${leftOffset},top=60,menubar=no,toolbar=no,location=no,status=no`;
  window.open(path, windowName, features);
}

function openBothMonitors() {
  openMonitorPopup('/monitor-1', 'kopitos_monitor_1', 40);
  setTimeout(() => {
    openMonitorPopup('/monitor-2', 'kopitos_monitor_2', 700);
  }, 150);
}

function handleExportJson() {
  const json = signage.exportConfigJson();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `kopitos-carteleria-respaldo-${dateStr}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Respaldo JSON descargado');
}

function handleImportJson(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      signage.importConfigJson(String(reader.result || ''));
      showToast('Configuración importada y sincronizada con los monitores');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error importando respaldo JSON');
    }
    input.value = '';
  };
  reader.readAsText(file);
}

function handleResetDefaults() {
  if (confirm('¿Restaurar los 33 sabores, precios y placas por defecto de Kopito\'s?')) {
    signage.resetToDefaults();
    showToast('Valores originales restaurados');
  }
}

watch(
  () => signage.mediaVersion,
  () => {
    hydratePreviews();
  }
);

onMounted(() => {
  hydratePreviews();
});

onUnmounted(() => {
  Object.values(previewUrls.value).forEach((url) => URL.revokeObjectURL(url));
  previewUrls.value = {};
});
</script>

<template>
  <!-- PANTALLA DE BLOQUEO POR PIN (protege /admin en internet) -->
  <div
    v-if="!isAdminUnlocked"
    class="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-5 text-white font-signage-ui"
  >
    <AnimatedBackground :intensity="signage.settings.bgIntensity" />

    <div class="relative z-10 w-full max-w-sm rounded-3xl bg-[#05362B]/90 backdrop-blur-xl border-2 border-[#F776D4]/70 p-6 shadow-2xl flex flex-col items-center gap-5">
      <KopitosLogo size="md" :show-holiday-accent="false" />

      <div class="text-center space-y-1">
        <div class="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F776D4]">
          <Lock class="w-3.5 h-3.5" />
          <span>Acceso Administración</span>
        </div>
        <h1 class="text-xl font-extrabold">Ingresá tu PIN</h1>
        <p class="text-xs text-white/65">
          Los cambios se aplican en tiempo real en todos los TVs.
        </p>
      </div>

      <!-- Indicador de dígitos / input teclado -->
      <form @submit.prevent="submitPin" class="w-full space-y-3">
        <input
          v-model="pinInput"
          type="password"
          inputmode="numeric"
          autocomplete="one-time-code"
          placeholder="••••"
          @input="pinError = false"
          class="w-full text-center text-3xl tracking-[0.55em] font-black py-3 rounded-2xl bg-[#04231C] border-2 focus:outline-none transition-colors"
          :class="pinError ? 'border-rose-400 text-rose-200' : 'border-white/20 focus:border-[#F776D4] text-white'"
        />
        <p v-if="pinError" class="text-xs text-center font-bold text-rose-300">
          PIN incorrecto. Probá nuevamente.
        </p>

        <!-- Teclado numérico táctil -->
        <div class="grid grid-cols-3 gap-2.5 pt-1">
          <button
            v-for="n in ['1', '2', '3', '4', '5', '6', '7', '8', '9']"
            :key="n"
            type="button"
            @click="appendPinDigit(n)"
            class="py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-95 font-black text-xl border border-white/10 transition-all"
          >
            {{ n }}
          </button>
          <button
            type="button"
            @click="backspacePin"
            class="py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 active:scale-95 font-bold text-sm border border-white/10 text-white/75"
          >
            Borrar
          </button>
          <button
            type="button"
            @click="appendPinDigit('0')"
            class="py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-95 font-black text-xl border border-white/10 transition-all"
          >
            0
          </button>
          <button
            type="submit"
            class="py-3.5 rounded-2xl bg-[#F776D4] hover:bg-[#f98edc] active:scale-95 font-extrabold text-sm text-[#05362B] shadow-md"
          >
            Entrar
          </button>
        </div>
      </form>

      <button
        type="button"
        @click="router.push('/')"
        class="text-xs text-white/65 hover:text-white underline underline-offset-4"
      >
        Volver al lanzador de pantallas
      </button>
    </div>
  </div>

  <!-- PANEL ADMIN DESBLOQUEADO -->
  <div v-else class="min-h-screen bg-[#04231C] text-slate-100 font-signage-ui flex flex-col">
    <!-- BARRA SUPERIOR -->
    <header class="sticky top-0 z-30 bg-[#05362B]/95 backdrop-blur-md border-b border-white/10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 flex-wrap">
          <button @click="router.push('/')" class="hover:opacity-90 transition-opacity" title="Volver al inicio">
            <KopitosLogo size="sm" />
          </button>

          <!-- Indicador de estado de la Nube en tiempo real -->
          <span
            v-if="signage.cloudStatus === 'connected'"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-400/15 border border-emerald-400/35 text-emerald-300 text-xs font-semibold"
          >
            <Cloud class="w-3.5 h-3.5" />
            <span>Nube en vivo (todos los TVs)</span>
          </span>
          <span
            v-else-if="signage.cloudStatus === 'saving' || signage.cloudStatus === 'connecting'"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-200 text-xs font-semibold"
          >
            <RefreshCw class="w-3.5 h-3.5 animate-spin" />
            <span>{{ signage.cloudStatus === 'saving' ? 'Guardando en la nube...' : 'Conectando nube...' }}</span>
          </span>
          <span
            v-else
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-semibold"
            :title="signage.cloudErrorMessage || 'Sin conexión a Firebase'"
          >
            <CloudOff class="w-3.5 h-3.5" />
            <span>Offline (caché local)</span>
          </span>
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <button
            @click="openMonitorPopup('/monitor-1', 'kopitos_monitor_1', 40)"
            class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold inline-flex items-center gap-1.5 transition-all"
          >
            <ExternalLink class="w-3.5 h-3.5 text-[#F776D4]" />
            <span>TV 1 Sabores</span>
          </button>
          <button
            @click="openMonitorPopup('/monitor-2', 'kopitos_monitor_2', 700)"
            class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold inline-flex items-center gap-1.5 transition-all"
          >
            <ExternalLink class="w-3.5 h-3.5 text-[#F776D4]" />
            <span>TV 2 Precios</span>
          </button>
          <button
            @click="router.push('/pos')"
            class="px-3 py-1.5 rounded-xl bg-emerald-600/80 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all"
          >
            <ShoppingBag class="w-3.5 h-3.5" />
            <span>POS</span>
          </button>
          <button
            v-if="signage.settings.adminPinEnabled"
            @click="lockAdminSession"
            class="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80"
            title="Bloquear Admin (pedir PIN)"
          >
            <Unlock class="w-4 h-4" />
          </button>
          <button
            @click="router.push('/')"
            class="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80"
            title="Inicio"
          >
            <Home class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- PESTAÑAS DE NAVEGACIÓN -->
      <div class="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
        <button
          @click="activeTab = 'precios'"
          :class="[
            'px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-all shrink-0',
            activeTab === 'precios'
              ? 'bg-[#F776D4] text-[#05362B] shadow-md'
              : 'bg-white/5 text-white/80 hover:bg-white/10',
          ]"
        >
          <DollarSign class="w-4 h-4" />
          <span>Precios y Promo</span>
        </button>

        <button
          @click="activeTab = 'sabores'"
          :class="[
            'px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-all shrink-0',
            activeTab === 'sabores'
              ? 'bg-[#F776D4] text-[#05362B] shadow-md'
              : 'bg-white/5 text-white/80 hover:bg-white/10',
          ]"
        >
          <IceCreamCone class="w-4 h-4" />
          <span>Sabores ({{ signage.activeFlavorsCount }}/{{ signage.carriedFlavorsCount }})</span>
        </button>

        <button
          @click="activeTab = 'media'"
          :class="[
            'px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-all shrink-0',
            activeTab === 'media'
              ? 'bg-[#F776D4] text-[#05362B] shadow-md'
              : 'bg-white/5 text-white/80 hover:bg-white/10',
          ]"
        >
          <Film class="w-4 h-4" />
          <span>Videos y Promos ({{ signage.playlist.length }})</span>
        </button>

        <button
          @click="activeTab = 'pantalla'"
          :class="[
            'px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-all shrink-0',
            activeTab === 'pantalla'
              ? 'bg-[#F776D4] text-[#05362B] shadow-md'
              : 'bg-white/5 text-white/80 hover:bg-white/10',
          ]"
        >
          <Monitor class="w-4 h-4" />
          <span>Pantalla y Efectos</span>
        </button>
      </div>
    </header>

    <!-- CONTENIDO DE PESTAÑAS -->
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
      <!-- ===================== 1. PESTAÑA PRECIOS ===================== -->
      <section v-if="activeTab === 'precios'" class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 class="text-2xl font-extrabold text-white">Precios y Promoción Destacada</h1>
            <p class="text-sm text-emerald-200/75">
              Cada cambio se refleja al instante en el Monitor 2 sin recargar la pantalla.
            </p>
          </div>
          <button
            @click="handleSyncFromPos"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700/60 hover:bg-emerald-600/70 border border-emerald-400/30 text-xs font-bold text-emerald-100 transition-all self-start sm:self-auto"
            title="Traer precios configurados actualmente en el módulo POS"
          >
            <RefreshCw class="w-4 h-4" />
            <span>Traer precios base desde POS</span>
          </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <!-- POTES POR PESO -->
          <div class="rounded-2xl bg-[#073B30] border border-white/10 p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 class="font-extrabold text-base uppercase tracking-wider text-[#F776D4]">
                Potes por Peso (Destacados)
              </h2>
              <span class="text-xs text-white/60">Bloque superior izq. TV 2</span>
            </div>

            <div class="space-y-3">
              <div
                v-for="item in signage.weightPrices"
                :key="item.id"
                class="rounded-xl bg-black/25 border border-white/10 p-4 space-y-3"
              >
                <div class="flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2.5 flex-1">
                    <input
                      type="text"
                      v-model="item.label"
                      @input="signage.saveChanges()"
                      class="w-28 px-2.5 py-1 rounded-lg bg-[#F776D4] text-[#05362B] font-black text-sm focus:outline-none"
                    />
                    <span v-if="item.posProductoId" class="text-[11px] font-mono text-emerald-300/70">
                      POS: {{ item.posProductoId }}
                    </span>
                  </div>
                  <div class="flex items-center gap-2">
                    <label class="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        v-model="item.active"
                        @change="signage.saveChanges()"
                        class="w-4 h-4 accent-[#F776D4] rounded"
                      />
                      <span>Visible</span>
                    </label>
                    <button
                      v-if="signage.weightPrices.length > 1"
                      @click="signage.deleteWeightPrice(item.id)"
                      class="p-1.5 rounded-lg text-rose-300/70 hover:text-rose-300 hover:bg-rose-500/15"
                      title="Eliminar formato"
                    >
                      <Trash2 class="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs text-white/65 mb-1">Precio ($ ARS)</label>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      v-model.number="item.price"
                      @input="signage.saveChanges()"
                      class="w-full px-3.5 py-2.5 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-xl font-black text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label class="block text-xs text-white/65 mb-1">Subtítulo de sabores</label>
                    <input
                      type="text"
                      v-model="item.subtitle"
                      @input="signage.saveChanges()"
                      class="w-full px-3.5 py-2.5 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm font-semibold text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
            <!-- Agregar nuevo formato por peso -->
            <form
              @submit.prevent="handleAddWeightPrice"
              class="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-12 gap-2"
            >
              <input
                v-model="newWeightLabel"
                type="text"
                placeholder="Ej: 1/8 KG"
                class="sm:col-span-3 px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm font-bold"
              />
              <input
                v-model="newWeightSubtitle"
                type="text"
                placeholder="Subtítulo"
                class="sm:col-span-4 px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm"
              />
              <input
                v-model.number="newWeightPrice"
                type="number"
                min="0"
                step="100"
                class="sm:col-span-3 px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm font-bold"
              />
              <button
                type="submit"
                class="sm:col-span-2 px-3 py-2 rounded-xl bg-[#F776D4] hover:bg-[#f98edc] text-[#05362B] font-extrabold text-sm inline-flex items-center justify-center gap-1"
              >
                <Plus class="w-4 h-4" />
              </button>
            </form>
          </div>

          <!-- TODAS LAS CATEGORÍAS DE PRECIOS (CUCURUCHO, MALTEADAS, COPAS, PALITOS, ENVASADOS, EXTRAS) -->
          <div
            v-for="cat in signage.priceCategories"
            :key="cat.id"
            class="rounded-2xl bg-[#073B30] border border-white/10 p-5 space-y-4"
          >
            <div class="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div class="flex items-center gap-2 flex-1">
                <input
                  type="text"
                  v-model="cat.title"
                  @input="signage.saveChanges()"
                  class="bg-transparent font-extrabold text-base uppercase tracking-wider text-[#F776D4] focus:outline-none focus:bg-black/20 rounded px-1 -ml-1 w-full"
                />
              </div>
              <label class="inline-flex items-center gap-2 text-xs font-bold cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  v-model="cat.active"
                  @change="signage.saveChanges()"
                  class="w-4 h-4 accent-[#F776D4]"
                />
                <span>Visible en TV</span>
              </label>
            </div>

            <div class="space-y-2.5">
              <div
                v-for="item in cat.items"
                :key="item.id"
                class="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl bg-black/25 border border-white/10 p-2.5"
              >
                <input
                  type="checkbox"
                  v-model="item.active"
                  @change="signage.saveChanges()"
                  class="w-4 h-4 accent-[#F776D4] shrink-0"
                  title="Mostrar en TV 2"
                />
                <div class="flex-1 min-w-[140px] space-y-1">
                  <input
                    type="text"
                    v-model="item.label"
                    @input="signage.saveChanges()"
                    class="w-full px-3 py-1.5 rounded-lg bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm font-semibold text-white"
                  />
                  <input
                    v-if="item.subtitle !== undefined"
                    type="text"
                    v-model="item.subtitle"
                    @input="signage.saveChanges()"
                    placeholder="Detalle / variantes"
                    class="w-full px-3 py-1 rounded-lg bg-[#04231C]/70 border border-white/10 focus:border-[#F776D4] focus:outline-none text-xs text-white/75"
                  />
                </div>
                <div class="relative w-32 shrink-0">
                  <span class="absolute left-3 top-1/2 -translate-y-1/2 text-white/50 font-bold text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    v-model.number="item.price"
                    @input="signage.saveChanges()"
                    class="w-full pl-7 pr-3 py-1.5 rounded-lg bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm font-black text-white tabular-nums"
                  />
                </div>
                <button
                  @click="signage.deleteCategoryItem(cat.id, item.id)"
                  class="p-2 rounded-lg text-rose-300/70 hover:text-rose-300 hover:bg-rose-500/15 transition-colors"
                  title="Eliminar producto"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- Agregar nuevo producto a la categoría -->
            <form
              @submit.prevent="handleAddCategoryItem(cat.id, cat.title)"
              class="pt-2 border-t border-white/10 flex flex-wrap sm:flex-nowrap gap-2"
            >
              <input
                v-model="getCatDraft(cat.id).label"
                type="text"
                :placeholder="`Agregar a ${cat.title}...`"
                class="flex-1 min-w-[150px] px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm"
              />
              <input
                v-model.number="getCatDraft(cat.id).price"
                type="number"
                min="0"
                step="500"
                class="w-28 px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm font-bold"
              />
              <button
                type="submit"
                class="px-3.5 py-2 rounded-xl bg-[#F776D4] hover:bg-[#f98edc] text-[#05362B] font-extrabold text-sm inline-flex items-center gap-1"
              >
                <Plus class="w-4 h-4" />
                <span>Agregar</span>
              </button>
            </form>
          </div>
        </div>

        <!-- PROMO DESTACADA Y TEXTOS DE PIE -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="rounded-2xl bg-[#073B30] border border-[#F776D4]/35 p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-white/10 pb-3">
              <div class="flex items-center gap-2">
                <Sparkles class="w-4 h-4 text-[#F776D4]" />
                <h2 class="font-extrabold text-base uppercase tracking-wider text-[#F776D4]">
                  Placa Promo Destacada (Monitor 2)
                </h2>
              </div>
              <label class="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  v-model="signage.settings.featuredPromo.active"
                  @change="signage.saveChanges()"
                  class="w-4 h-4 accent-[#F776D4]"
                />
                <span>Activa</span>
              </label>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs text-white/65 mb-1">Etiqueta superior</label>
                <input
                  type="text"
                  v-model="signage.settings.featuredPromo.tag"
                  @input="signage.saveChanges()"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm font-bold"
                />
              </div>
              <div>
                <label class="block text-xs text-white/65 mb-1">Precio / Texto destacado</label>
                <input
                  type="text"
                  v-model="signage.settings.featuredPromo.priceText"
                  @input="signage.saveChanges()"
                  placeholder="Ej: $8.400"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm font-black text-[#F776D4]"
                />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs text-white/65 mb-1">Título de la Promo</label>
                <input
                  type="text"
                  v-model="signage.settings.featuredPromo.title"
                  @input="signage.saveChanges()"
                  placeholder="Ej: 2 x 1/4 KG"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-base font-extrabold"
                />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs text-white/65 mb-1">Descripción</label>
                <input
                  type="text"
                  v-model="signage.settings.featuredPromo.subtitle"
                  @input="signage.saveChanges()"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm"
                />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs text-white/65 mb-1">Botón visual (CTA)</label>
                <input
                  type="text"
                  v-model="signage.settings.featuredPromo.cta"
                  @input="signage.saveChanges()"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm font-bold"
                />
              </div>
            </div>
          </div>

          <div class="rounded-2xl bg-[#073B30] border border-white/10 p-5 space-y-4">
            <h2 class="font-extrabold text-base uppercase tracking-wider text-[#F776D4] border-b border-white/10 pb-3">
              Textos de Pie de Pantalla
            </h2>
            <div class="space-y-3">
              <div>
                <label class="block text-xs text-white/65 mb-1">Pie Monitor 1 (Nota Sin TACC / aclaración)</label>
                <input
                  type="text"
                  v-model="signage.settings.monitor1Footer"
                  @input="signage.saveChanges()"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm"
                />
              </div>
              <div>
                <label class="block text-xs text-white/65 mb-1">Pie Monitor 2 (Medios de pago)</label>
                <input
                  type="text"
                  v-model="signage.settings.monitor2PaymentMethods"
                  @input="signage.saveChanges()"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm"
                />
              </div>
              <div>
                <label class="block text-xs text-white/65 mb-1">Firma de marca inferior</label>
                <input
                  type="text"
                  v-model="signage.settings.monitor2FooterBrand"
                  @input="signage.saveChanges()"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ===================== 2. PESTAÑA SABORES ===================== -->
      <section v-if="activeTab === 'sabores'" class="space-y-5">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 class="text-2xl font-extrabold text-white">Carta de Sabores (Monitor 1)</h1>
            <p class="text-sm text-emerald-200/75">
              Elegí qué gustos <strong>traés habitualmente</strong> (aparecen en TV 1) y marcá cuáles <strong>tenés en stock</strong> ahora. Los que se terminan quedan tachados suave sin desaparecer.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <!-- Modo Sin Stock (solo afecta a los que "Traemos") -->
            <div class="inline-flex rounded-xl bg-[#073B30] border border-white/15 p-1 text-xs font-bold">
              <button
                @click="
                  signage.settings.outOfStockMode = 'dim';
                  signage.saveChanges();
                "
                :class="[
                  'px-3 py-1.5 rounded-lg transition-all',
                  signage.settings.outOfStockMode === 'dim'
                    ? 'bg-[#F776D4] text-[#05362B]'
                    : 'text-white/75 hover:text-white',
                ]"
                title="Los gustos que traemos y se terminan quedan tachados suave en TV 1"
              >
                Tachado suave
              </button>
              <button
                @click="
                  signage.settings.outOfStockMode = 'hide';
                  signage.saveChanges();
                "
                :class="[
                  'px-3 py-1.5 rounded-lg transition-all',
                  signage.settings.outOfStockMode === 'hide'
                    ? 'bg-[#F776D4] text-[#05362B]'
                    : 'text-white/75 hover:text-white',
                ]"
                title="Ocultar temporalmente en TV 1 los gustos sin stock"
              >
                Ocultar agotados
              </button>
            </div>

            <button
              @click="
                signage.setAllFlavorsActive(true);
                showToast('Stock repuesto en todos los gustos que traemos');
              "
              class="px-3 py-2 rounded-xl bg-emerald-700/60 hover:bg-emerald-600/70 text-xs font-bold border border-emerald-400/25"
              title="Marca como 'Tenemos' todos los gustos que están marcados en 'Traemos'"
            >
              Reponer todos (traemos)
            </button>
          </div>
        </div>

        <!-- Barra de búsqueda + Agregar nuevo sabor + Filtros de estado -->
        <div class="rounded-2xl bg-[#073B30] border border-white/10 p-4 space-y-3">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div class="lg:col-span-5 relative">
              <Search class="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                v-model="flavorSearch"
                type="text"
                placeholder="Buscar sabor..."
                class="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm"
              />
            </div>

            <form
              @submit.prevent="handleAddFlavor"
              class="lg:col-span-7 flex flex-wrap sm:flex-nowrap gap-2"
            >
              <input
                v-model="newFlavorName"
                type="text"
                placeholder="Agregar nuevo sabor (ej: Banana Split)"
                class="flex-1 min-w-[180px] px-3.5 py-2.5 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm"
              />
              <select
                v-model.number="newFlavorColumn"
                class="px-3 py-2.5 rounded-xl bg-[#04231C] border border-white/15 text-sm font-semibold focus:border-[#F776D4] focus:outline-none"
              >
                <option :value="1">Columna 1</option>
                <option :value="2">Columna 2</option>
                <option :value="3">Columna 3</option>
              </select>
              <button
                type="submit"
                class="px-4 py-2.5 rounded-xl bg-[#F776D4] hover:bg-[#f98edc] text-[#05362B] font-extrabold text-sm inline-flex items-center gap-1.5 shrink-0"
              >
                <Plus class="w-4 h-4" />
                <span>Agregar</span>
              </button>
            </form>
          </div>

          <!-- Filtros rápidos con contadores -->
          <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10 text-xs font-bold">
            <button
              type="button"
              @click="flavorFilter = 'all'"
              :class="[
                'px-3 py-1.5 rounded-lg border transition-all',
                flavorFilter === 'all'
                  ? 'bg-white text-[#05362B] border-white'
                  : 'bg-black/20 text-white/75 border-white/10 hover:bg-black/30',
              ]"
            >
              Todos ({{ signage.flavors.length }})
            </button>
            <button
              type="button"
              @click="flavorFilter = 'carried'"
              :class="[
                'px-3 py-1.5 rounded-lg border transition-all',
                flavorFilter === 'carried'
                  ? 'bg-emerald-400 text-[#05362B] border-emerald-300'
                  : 'bg-emerald-500/10 text-emerald-200 border-emerald-400/25 hover:bg-emerald-500/20',
              ]"
            >
              Traemos ({{ signage.carriedFlavorsCount }})
            </button>
            <button
              type="button"
              @click="flavorFilter = 'available'"
              :class="[
                'px-3 py-1.5 rounded-lg border transition-all',
                flavorFilter === 'available'
                  ? 'bg-[#F776D4] text-[#05362B] border-[#F776D4]'
                  : 'bg-[#F776D4]/10 text-[#F776D4] border-[#F776D4]/30 hover:bg-[#F776D4]/20',
              ]"
            >
              Tenemos ({{ signage.activeFlavorsCount }})
            </button>
            <button
              type="button"
              @click="flavorFilter = 'out_of_stock'"
              :class="[
                'px-3 py-1.5 rounded-lg border transition-all',
                flavorFilter === 'out_of_stock'
                  ? 'bg-amber-300 text-[#05362B] border-amber-300'
                  : 'bg-amber-500/10 text-amber-200 border-amber-400/30 hover:bg-amber-500/20',
              ]"
            >
              Sin stock ({{ signage.outOfStockFlavorsCount }})
            </button>
            <button
              type="button"
              @click="flavorFilter = 'not_carried'"
              :class="[
                'px-3 py-1.5 rounded-lg border transition-all',
                flavorFilter === 'not_carried'
                  ? 'bg-slate-200 text-[#05362B] border-slate-200'
                  : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10',
              ]"
            >
              No traemos ({{ signage.notCarriedFlavorsCount }})
            </button>
          </div>
        </div>

        <!-- Grilla editable de las 3 columnas -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div
            v-for="col in signage.columns"
            :key="col.column"
            class="rounded-2xl bg-[#073B30] border border-white/10 p-4 flex flex-col gap-3"
          >
            <!-- Encabezado editable de la columna -->
            <div class="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div class="flex-1 min-w-0">
                <span class="text-[10px] uppercase tracking-widest text-white/50 font-bold">
                  Columna {{ col.column }}
                </span>
                <input
                  :value="col.title"
                  @input="signage.updateColumnTitle(col.column, ($event.target as HTMLInputElement).value)"
                  class="w-full bg-transparent text-sm font-extrabold uppercase tracking-wider text-[#F776D4] focus:outline-none focus:bg-black/20 rounded px-1 -ml-1"
                />
              </div>
              <div class="flex flex-col items-end shrink-0">
                <span
                  class="px-2 py-0.5 rounded-full bg-black/30 text-xs font-bold text-white/90"
                  title="Tenemos en stock / Traemos en carta"
                >
                  {{ signage.getFlavorsByColumn(col.column, 'available').length }}/{{ signage.getFlavorsByColumn(col.column, 'carried').length }}
                </span>
                <span
                  v-if="signage.getFlavorsByColumn(col.column, 'all').length > signage.getFlavorsByColumn(col.column, 'carried').length"
                  class="text-[10px] text-white/45 mt-0.5"
                >
                  +{{ signage.getFlavorsByColumn(col.column, 'all').length - signage.getFlavorsByColumn(col.column, 'carried').length }} no traemos
                </span>
              </div>
            </div>

            <!-- Lista de sabores -->
            <div class="space-y-2">
              <div
                v-if="getFilteredColumnFlavors(col.column).length === 0"
                class="py-6 text-center text-xs text-white/45 border border-dashed border-white/10 rounded-xl"
              >
                Sin sabores en este filtro
              </div>

              <div
                v-for="(flavor, idx) in getFilteredColumnFlavors(col.column)"
                :key="flavor.id"
                :class="[
                  'rounded-xl px-3 py-2.5 border transition-all flex flex-col gap-2',
                  flavor.carried && flavor.active
                    ? 'bg-black/25 border-white/10'
                    : flavor.carried && !flavor.active
                      ? 'bg-amber-950/35 border-amber-400/35'
                      : 'bg-black/45 border-white/5 opacity-60',
                ]"
              >
                <!-- Fila superior: Nombre + Controles rápidos (columna, orden, eliminar) -->
                <div class="flex items-center justify-between gap-2 min-w-0">
                  <div class="flex items-center gap-2 min-w-0 flex-1">
                    <input
                      v-if="editingFlavorId === flavor.id"
                      v-model="editingFlavorText"
                      @blur="commitEditFlavor(flavor.id)"
                      @keyup.enter="commitEditFlavor(flavor.id)"
                      @keyup.esc="editingFlavorId = null"
                      autofocus
                      class="w-full px-2 py-0.5 rounded bg-[#04231C] border border-[#F776D4] text-sm font-semibold text-white focus:outline-none"
                    />
                    <button
                      v-else
                      type="button"
                      @click="startEditFlavor(flavor.id, flavor.name)"
                      class="text-left text-sm font-bold truncate hover:text-[#F776D4] transition-colors flex-1"
                      :class="
                        flavor.carried && flavor.active
                          ? 'text-white'
                          : flavor.carried
                            ? 'line-through decoration-amber-300/70 text-white/75'
                            : 'text-white/55'
                      "
                      title="Clic para renombrar"
                    >
                      {{ flavor.name }}
                    </button>
                  </div>

                  <!-- Controles rápidos: columna, orden, eliminar -->
                  <div class="flex items-center gap-0.5 shrink-0">
                    <select
                      :value="flavor.column"
                      @change="
                        signage.updateFlavor(flavor.id, {
                          column: Number(($event.target as HTMLSelectElement).value) as ColumnNumber,
                        })
                      "
                      class="bg-[#04231C] border border-white/10 rounded text-[10px] font-bold px-1 py-0.5 text-white/80"
                      title="Mover a columna"
                    >
                      <option :value="1">C1</option>
                      <option :value="2">C2</option>
                      <option :value="3">C3</option>
                    </select>

                    <button
                      type="button"
                      :disabled="isFlavorListFiltered || idx === 0"
                      @click="signage.moveFlavorInColumn(flavor.id, 'up')"
                      class="p-1 rounded hover:bg-white/10 disabled:opacity-25"
                      :title="isFlavorListFiltered ? 'Quitá el filtro para reordenar' : 'Subir'"
                    >
                      <ArrowUp class="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      :disabled="isFlavorListFiltered || idx === getFilteredColumnFlavors(col.column).length - 1"
                      @click="signage.moveFlavorInColumn(flavor.id, 'down')"
                      class="p-1 rounded hover:bg-white/10 disabled:opacity-25"
                      :title="isFlavorListFiltered ? 'Quitá el filtro para reordenar' : 'Bajar'"
                    >
                      <ArrowDown class="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      @click="signage.deleteFlavor(flavor.id)"
                      class="p-1 rounded text-rose-300/70 hover:text-rose-300 hover:bg-rose-500/15"
                      title="Eliminar sabor"
                    >
                      <Trash2 class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <!-- Fila inferior: Selectores claros "Traemos" y "Tenemos" -->
                <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-white/[0.08]">
                  <!-- Botón "Traemos" -->
                  <button
                    type="button"
                    @click="signage.toggleFlavorCarried(flavor.id)"
                    :class="[
                      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all',
                      flavor.carried
                        ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/30'
                        : 'bg-white/5 border-white/10 text-white/55 hover:bg-white/10 hover:text-white/85',
                    ]"
                    :title="
                      flavor.carried
                        ? 'Lo traemos (clic para marcar que NO lo traemos y ocultarlo de TV 1)'
                        : 'No lo traemos (clic para sumarlo a los gustos que traemos)'
                    "
                  >
                    <Check v-if="flavor.carried" class="w-3 h-3 text-emerald-300" />
                    <EyeOff v-else class="w-3 h-3 text-white/45" />
                    <span>{{ flavor.carried ? 'Traemos' : 'No traemos' }}</span>
                  </button>

                  <!-- Switch "Tenemos" (activo solo si lo traemos) -->
                  <button
                    v-if="flavor.carried"
                    type="button"
                    @click="signage.toggleFlavor(flavor.id)"
                    class="inline-flex items-center gap-2"
                    :title="
                      flavor.active
                        ? 'Tenemos stock (clic para dejarlo tachado suave / sin stock)'
                        : 'Se terminó — tachado suave en TV 1 (clic cuando vuelva a haber stock)'
                    "
                  >
                    <span
                      class="text-[11px] font-bold transition-colors"
                      :class="flavor.active ? 'text-[#F776D4]' : 'text-amber-300'"
                    >
                      {{ flavor.active ? 'Tenemos' : 'Sin stock' }}
                    </span>
                    <span
                      :class="[
                        'w-9 h-5 rounded-full transition-colors relative shrink-0',
                        flavor.active
                          ? 'bg-[#F776D4]'
                          : 'bg-amber-400/25 border border-amber-300/45',
                      ]"
                    >
                      <span
                        :class="[
                          'block w-3.5 h-3.5 rounded-full bg-white shadow transition-transform absolute top-[3px]',
                          flavor.active ? 'translate-x-[19px]' : 'translate-x-[3px]',
                        ]"
                      />
                    </span>
                  </button>
                  <span v-else class="text-[11px] text-white/40 italic">
                    Oculto en TV 1
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ===================== 3. PESTAÑA VIDEOS Y PROMOS ===================== -->
      <section v-if="activeTab === 'media'" class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 class="text-2xl font-extrabold text-white">Videos, Flyers y Placas (Monitor 2)</h1>
            <p class="text-sm text-emerald-200/75">
              Todo lo que subas desde tu celular o PC se guarda en la nube y aparece automáticamente en el TV (videos hasta 14 MB directo o cualquier tamaño por URL).
            </p>
          </div>
          <span class="px-3 py-1.5 rounded-xl bg-[#073B30] border border-white/15 text-xs font-bold text-emerald-200 self-start sm:self-auto">
            Almacenamiento usado: {{ totalMediaSizeMB }} MB
          </span>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Columna izquierda: Subir archivos + Crear placa nativa -->
          <div class="lg:col-span-5 space-y-5">
            <!-- Subir video/imagen (con arrastrar y soltar) -->
            <div
              @dragover.prevent="isDraggingMedia = true"
              @dragleave.prevent="isDraggingMedia = false"
              @drop.prevent="handleMediaDrop"
              :class="[
                'rounded-2xl border-2 border-dashed p-5 space-y-4 transition-all',
                isDraggingMedia
                  ? 'bg-[#F776D4]/20 border-[#F776D4] scale-[1.01]'
                  : 'bg-[#073B30] border-[#F776D4]/55',
              ]"
            >
              <div class="flex items-center gap-2.5">
                <Film class="w-5 h-5 text-[#F776D4]" />
                <h2 class="font-extrabold text-base text-white">Subir Videos o Flyers Publicitarios</h2>
              </div>
              <p class="text-xs text-white/75 leading-relaxed">
                Arrastrá archivos aquí o hacé clic abajo. Admite videos <strong>.mp4, .webm, .mov</strong> (reproducción automática en bucle sin sonido) e imágenes <strong>.jpg, .png, .webp</strong>.
              </p>

              <div class="flex items-center gap-3">
                <label class="text-xs text-white/75 shrink-0">Duración por imagen (seg):</label>
                <input
                  v-model.number="uploadDurationSec"
                  type="number"
                  min="2"
                  max="120"
                  class="w-20 px-2.5 py-1.5 rounded-lg bg-[#04231C] border border-white/15 text-sm font-bold text-center"
                />
              </div>

              <input
                ref="uploadInput"
                type="file"
                multiple
                accept="image/*,video/*"
                @change="handleFilesSelected"
                class="hidden"
              />
              <button
                type="button"
                :disabled="isUploading"
                @click="uploadInput?.click()"
                class="w-full py-3 rounded-xl bg-[#F776D4] hover:bg-[#f98edc] disabled:opacity-50 text-[#05362B] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-all"
              >
                <Upload class="w-4 h-4" />
                <span>
                  {{
                    isUploading
                      ? `Subiendo a la nube (${uploadProgress}%)...`
                      : 'Elegir o arrastrar videos / imágenes'
                  }}
                </span>
              </button>

              <!-- Barra de progreso de subida a la nube -->
              <div v-if="isUploading" class="w-full h-2 rounded-full bg-black/40 overflow-hidden">
                <div
                  class="h-full bg-[#F776D4] transition-all duration-200"
                  :style="{ width: `${uploadProgress}%` }"
                />
              </div>
            </div>

            <!-- Agregar Video / Imagen por Link directo (URL) -->
            <form
              @submit.prevent="handleAddRemoteUrl"
              class="rounded-2xl bg-[#073B30] border border-white/10 p-5 space-y-3"
            >
              <div class="flex items-center gap-2">
                <Link2 class="w-4 h-4 text-[#F776D4]" />
                <h2 class="font-extrabold text-base text-white">Agregar Video o Flyer por Link (URL)</h2>
              </div>
              <p class="text-xs text-white/65">
                Ideal si tenés un video pesado (&gt;14 MB) alojado en internet: pegá el link directo al <code>.mp4</code> o imagen.
              </p>
              <div class="flex gap-2">
                <select
                  v-model="remoteUrlType"
                  class="px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 text-xs font-bold"
                >
                  <option value="video">Video</option>
                  <option value="image">Imagen</option>
                </select>
                <input
                  v-model="remoteUrlTitle"
                  type="text"
                  placeholder="Título (opcional)"
                  class="flex-1 px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 text-sm"
                />
              </div>
              <input
                v-model="remoteUrlInput"
                type="url"
                placeholder="https://.../promo-kopitos.mp4"
                class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm"
              />
              <button
                type="submit"
                class="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 font-bold text-sm inline-flex items-center justify-center gap-1.5"
              >
                <Plus class="w-4 h-4 text-[#F776D4]" />
                <span>Agregar link a la playlist</span>
              </button>
            </form>

            <!-- Crear placa nativa Kopito's -->
            <form
              @submit.prevent="handleAddNativeSlide"
              class="rounded-2xl bg-[#073B30] border border-white/10 p-5 space-y-3"
            >
              <div class="flex items-center gap-2">
                <LayoutTemplate class="w-4 h-4 text-[#F776D4]" />
                <h2 class="font-extrabold text-base text-white">Nueva Placa Dinámica Kopito's</h2>
              </div>

              <div>
                <label class="block text-xs text-white/65 mb-1">Etiqueta superior</label>
                <input
                  v-model="newSlideTag"
                  type="text"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 text-sm font-bold"
                />
              </div>
              <div>
                <label class="block text-xs text-white/65 mb-1">Título principal</label>
                <input
                  v-model="newSlideTitle"
                  type="text"
                  placeholder="Ej: ¡Llegó Pistacho Siciliano!"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 text-sm font-bold"
                />
              </div>
              <div>
                <label class="block text-xs text-white/65 mb-1">Subtítulo</label>
                <input
                  v-model="newSlideSubtitle"
                  type="text"
                  placeholder="Ej: Pedilo en pote o cucurucho"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 text-sm"
                />
              </div>
              <div>
                <label class="block text-xs text-white/65 mb-1">Botón visual (CTA)</label>
                <input
                  v-model="newSlideCta"
                  type="text"
                  class="w-full px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 text-sm font-bold"
                />
              </div>

              <button
                type="submit"
                class="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 font-bold text-sm inline-flex items-center justify-center gap-1.5"
              >
                <Plus class="w-4 h-4 text-[#F776D4]" />
                <span>Agregar placa a la playlist</span>
              </button>
            </form>
          </div>

          <!-- Columna derecha: Playlist activa -->
          <div class="lg:col-span-7 rounded-2xl bg-[#073B30] border border-white/10 p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 class="font-extrabold text-base uppercase tracking-wider text-[#F776D4]">
                Playlist en Bucle (Orden de reproducción)
              </h2>
              <span class="text-xs text-white/65">{{ signage.activePlaylist.length }} activos</span>
            </div>

            <div class="space-y-3">
              <div
                v-for="(item, idx) in sortedPlaylist"
                :key="item.id"
                :class="[
                  'rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5 transition-all',
                  item.active
                    ? 'bg-black/25 border-white/15'
                    : 'bg-black/45 border-white/5 opacity-60',
                ]"
              >
                <!-- Miniatura -->
                <div class="w-full sm:w-28 h-20 rounded-lg overflow-hidden bg-[#04231C] border border-white/10 shrink-0 flex items-center justify-center relative">
                  <video
                    v-if="item.type === 'video' && getPreviewSrc(item)"
                    :src="getPreviewSrc(item) || undefined"
                    muted
                    class="w-full h-full object-cover"
                  />
                  <img
                    v-else-if="item.type === 'image' && getPreviewSrc(item)"
                    :src="getPreviewSrc(item) || undefined"
                    :alt="item.title"
                    class="w-full h-full object-cover"
                  />
                  <div v-else class="flex flex-col items-center gap-1 text-[#F776D4]">
                    <Sparkles class="w-5 h-5" />
                    <span class="text-[10px] font-bold uppercase">Placa Kopito's</span>
                  </div>

                  <span class="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-bold uppercase inline-flex items-center gap-1">
                    <VideoIcon v-if="item.type === 'video'" class="w-2.5 h-2.5 text-[#F776D4]" />
                    <ImageIcon v-else-if="item.type === 'image'" class="w-2.5 h-2.5 text-emerald-300" />
                    <LayoutTemplate v-else class="w-2.5 h-2.5 text-amber-300" />
                    {{ item.type }}
                  </span>
                </div>

                <!-- Info y duración -->
                <div class="flex-1 min-w-0 space-y-1.5">
                  <div class="flex items-center gap-2">
                    <span class="font-bold text-sm text-white truncate">{{ item.title }}</span>
                    <span v-if="item.fileSizeBytes" class="text-[11px] text-white/50 shrink-0">
                      {{ formatBytes(item.fileSizeBytes) }}
                    </span>
                  </div>

                  <div class="flex flex-wrap items-center gap-3 text-xs">
                    <label class="inline-flex items-center gap-1.5 cursor-pointer font-semibold">
                      <input
                        type="checkbox"
                        v-model="item.active"
                        @change="signage.saveChanges()"
                        class="w-4 h-4 accent-[#F776D4]"
                      />
                      <span>Activo</span>
                    </label>

                    <div v-if="item.type !== 'video'" class="inline-flex items-center gap-1.5">
                      <span class="text-white/60">Duración:</span>
                      <input
                        type="number"
                        min="2"
                        max="120"
                        v-model.number="item.durationSec"
                        @input="signage.saveChanges()"
                        class="w-16 px-2 py-0.5 rounded bg-[#04231C] border border-white/15 font-bold text-center"
                      />
                      <span class="text-white/60">seg</span>
                    </div>
                    <span v-else class="text-emerald-300/80">
                      Avanza automáticamente al terminar el video
                    </span>
                  </div>
                </div>

                <!-- Acciones orden / eliminar -->
                <div class="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    :disabled="idx === 0"
                    @click="signage.movePlaylistItem(item.id, 'up')"
                    class="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-25"
                    title="Subir en orden"
                  >
                    <ArrowUp class="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    :disabled="idx === sortedPlaylist.length - 1"
                    @click="signage.movePlaylistItem(item.id, 'down')"
                    class="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-25"
                    title="Bajar en orden"
                  >
                    <ArrowDown class="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    @click="handleRemovePlaylistItem(item.id)"
                    class="p-2 rounded-lg text-rose-300/75 hover:text-rose-300 hover:bg-rose-500/15"
                    title="Eliminar pieza"
                  >
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ===================== 4. PESTAÑA PANTALLA Y EFECTOS ===================== -->
      <section v-if="activeTab === 'pantalla'" class="space-y-6">
        <div>
          <h1 class="text-2xl font-extrabold text-white">Pantalla, Fondo Animado y Respaldo</h1>
          <p class="text-sm text-emerald-200/75">
            Ajustá el movimiento continuo anti-imagen-estática, lanzá las ventanas de los 2 televisores y guardá copias de seguridad.
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <!-- Intensidad del fondo + Vista previa -->
          <div class="rounded-2xl bg-[#073B30] border border-white/10 p-5 space-y-4">
            <h2 class="font-extrabold text-base uppercase tracking-wider text-[#F776D4]">
              Intensidad de Manchas Animadas (60 FPS GPU)
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                v-for="opt in intensityOptions"
                :key="opt.value"
                type="button"
                @click="
                  signage.settings.bgIntensity = opt.value;
                  signage.saveChanges();
                  showToast(`Fondo actualizado a modo: ${opt.label}`);
                "
                :class="[
                  'p-3.5 rounded-xl border text-left transition-all',
                  signage.settings.bgIntensity === opt.value
                    ? 'bg-[#F776D4]/20 border-[#F776D4] text-white shadow-md'
                    : 'bg-black/20 border-white/10 text-white/80 hover:bg-black/30',
                ]"
              >
                <div class="font-extrabold text-sm">{{ opt.label }}</div>
                <div class="text-xs text-white/65 mt-0.5">{{ opt.desc }}</div>
              </button>
            </div>

            <!-- Mini preview en vivo del fondo + logo + evento especial -->
            <div class="relative h-48 rounded-2xl overflow-hidden border border-white/20 flex flex-col items-center justify-center gap-2">
              <div class="absolute inset-0">
                <AnimatedBackground :intensity="signage.settings.bgIntensity" contained />
                <SeasonalEffects
                  :theme="signage.settings.seasonalTheme"
                  :snow-accumulation="signage.settings.seasonalSnowAccumulation"
                  contained
                />
              </div>
              <div class="relative z-10 flex flex-col items-center text-center px-4 gap-2">
                <KopitosLogo size="md" />
                <div class="font-signage-flavor text-3xl font-extrabold text-white signage-text-shadow leading-none">
                  Dulce de leche granizado
                </div>
                <div class="text-[11px] text-[#F776D4] font-bold uppercase tracking-widest">
                  Vista previa en vivo (Logo + Fondo + Evento)
                </div>
              </div>
            </div>

            <!-- Animaciones decorativas para eventos especiales -->
            <div class="pt-3 border-t border-white/10 space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="font-extrabold text-sm uppercase tracking-wider text-[#F776D4]">
                  Animaciones para Eventos Especiales
                </h3>
                <span class="text-[11px] text-white/60">Se aplica en ambos TVs</span>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  v-for="ev in seasonalOptions"
                  :key="ev.value"
                  type="button"
                  @click="
                    signage.settings.seasonalTheme = ev.value;
                    signage.saveChanges();
                    showToast(`Decoración activada: ${ev.label}`);
                  "
                  :class="[
                    'p-2.5 rounded-xl border text-left transition-all',
                    signage.settings.seasonalTheme === ev.value
                      ? 'bg-[#F776D4]/20 border-[#F776D4] text-white shadow'
                      : 'bg-black/20 border-white/10 text-white/80 hover:bg-black/30',
                  ]"
                >
                  <div class="font-extrabold text-xs flex items-center gap-1.5">
                    <span>{{ ev.emoji }}</span>
                    <span>{{ ev.label }}</span>
                  </div>
                  <div class="text-[11px] text-white/60 mt-0.5 leading-snug">{{ ev.desc }}</div>
                </button>
              </div>

              <label
                v-if="signage.settings.seasonalTheme === 'navidad'"
                class="flex items-center justify-between gap-3 cursor-pointer text-xs bg-black/25 border border-white/10 rounded-xl px-3.5 py-2.5"
              >
                <span class="font-semibold text-white/90">❄️ Acumular nieve suavemente en el borde inferior</span>
                <input
                  type="checkbox"
                  v-model="signage.settings.seasonalSnowAccumulation"
                  @change="signage.saveChanges()"
                  class="w-4 h-4 accent-[#F776D4]"
                />
              </label>

              <label
                v-if="signage.settings.seasonalTheme !== 'ninguno'"
                class="flex items-center justify-between gap-3 cursor-pointer text-xs bg-black/25 border border-white/10 rounded-xl px-3.5 py-2.5"
              >
                <span class="font-semibold text-white/90">🎅 Mostrar gorrito / adorno festivo sobre el logo</span>
                <input
                  type="checkbox"
                  v-model="signage.settings.showHolidayLogoAccent"
                  @change="signage.saveChanges()"
                  class="w-4 h-4 accent-[#F776D4]"
                />
              </label>
            </div>

            <!-- Opciones visuales extra Monitor 1 -->
            <div class="pt-2 border-t border-white/10 space-y-2.5">
              <label class="flex items-center justify-between gap-3 cursor-pointer text-sm">
                <span class="font-semibold">Mostrar encabezados de categoría en las 3 columnas</span>
                <input
                  type="checkbox"
                  v-model="signage.settings.showColumnHeaders"
                  @change="signage.saveChanges()"
                  class="w-4 h-4 accent-[#F776D4]"
                />
              </label>
              <label class="flex items-center justify-between gap-3 cursor-pointer text-sm">
                <span class="font-semibold">Mostrar punto rosa (#F776D4) al inicio de cada sabor</span>
                <input
                  type="checkbox"
                  v-model="signage.settings.showPinkDots"
                  @change="signage.saveChanges()"
                  class="w-4 h-4 accent-[#F776D4]"
                />
              </label>
            </div>
          </div>

          <!-- Logo personalizado + Lanzador Dual Monitor + Backup JSON -->
          <div class="space-y-6">
            <!-- Logo de la Marca (SVG / PNG) -->
            <div class="rounded-2xl bg-[#073B30] border border-[#F776D4]/35 p-5 space-y-4">
              <div class="flex items-center justify-between gap-2">
                <h2 class="font-extrabold text-base uppercase tracking-wider text-[#F776D4]">
                  Logo Oficial (Subir SVG o PNG)
                </h2>
                <span v-if="signage.settings.customLogo.fileName" class="text-[11px] font-mono text-emerald-300 truncate max-w-[160px]">
                  {{ signage.settings.customLogo.fileName }}
                </span>
              </div>
              <p class="text-xs text-white/75 leading-relaxed">
                Subí tu logo en <strong>.SVG</strong> (nitidez perfecta en 4K) o <strong>.PNG</strong> transparente. Si lo subís en negro / sin color, la página lo tiñe automáticamente al blanco o rosa oficial.
              </p>

              <input
                ref="logoFileInput"
                type="file"
                accept=".svg,image/svg+xml,image/png,image/webp"
                @change="handleLogoUpload"
                class="hidden"
              />

              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  @click="logoFileInput?.click()"
                  class="flex-1 px-4 py-2.5 rounded-xl bg-[#F776D4] hover:bg-[#f98edc] text-[#05362B] font-extrabold text-sm inline-flex items-center justify-center gap-2"
                >
                  <Upload class="w-4 h-4" />
                  <span>{{ signage.settings.customLogo.dataUrl ? 'Cambiar logo SVG / PNG' : 'Subir mi logo SVG / PNG' }}</span>
                </button>
                <button
                  v-if="signage.settings.customLogo.dataUrl"
                  type="button"
                  @click="handleClearCustomLogo"
                  class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-rose-500/20 text-rose-200 border border-white/15 text-xs font-bold"
                >
                  Quitar
                </button>
              </div>

              <!-- Selector de color y tamaño cuando hay logo subido -->
              <div v-if="signage.settings.customLogo.dataUrl" class="space-y-3 pt-2 border-t border-white/10">
                <div>
                  <span class="block text-xs text-white/70 font-semibold mb-1.5">Color aplicado por la página:</span>
                  <div class="grid grid-cols-3 gap-2 text-xs font-bold">
                    <button
                      type="button"
                      @click="
                        signage.settings.customLogo.colorMode = 'white';
                        signage.saveChanges();
                      "
                      :class="[
                        'py-2 px-2 rounded-xl border transition-all',
                        signage.settings.customLogo.colorMode === 'white'
                          ? 'bg-white text-[#05362B] border-white'
                          : 'bg-black/25 text-white/80 border-white/10 hover:bg-black/35',
                      ]"
                    >
                      Blanco (#FFF)
                    </button>
                    <button
                      type="button"
                      @click="
                        signage.settings.customLogo.colorMode = 'pink';
                        signage.saveChanges();
                      "
                      :class="[
                        'py-2 px-2 rounded-xl border transition-all',
                        signage.settings.customLogo.colorMode === 'pink'
                          ? 'bg-[#F776D4] text-[#05362B] border-[#F776D4]'
                          : 'bg-black/25 text-white/80 border-white/10 hover:bg-black/35',
                      ]"
                    >
                      Rosa Kopito's
                    </button>
                    <button
                      type="button"
                      @click="
                        signage.settings.customLogo.colorMode = 'original';
                        signage.saveChanges();
                      "
                      :class="[
                        'py-2 px-2 rounded-xl border transition-all',
                        signage.settings.customLogo.colorMode === 'original'
                          ? 'bg-emerald-400 text-[#05362B] border-emerald-300'
                          : 'bg-black/25 text-white/80 border-white/10 hover:bg-black/35',
                      ]"
                    >
                      Color original
                    </button>
                  </div>
                </div>

                <div class="flex items-center gap-3">
                  <span class="text-xs text-white/70 shrink-0">Tamaño del logo:</span>
                  <input
                    type="range"
                    min="0.7"
                    max="1.5"
                    step="0.05"
                    v-model.number="signage.settings.customLogo.scale"
                    @input="signage.saveChanges()"
                    class="flex-1 accent-[#F776D4]"
                  />
                  <span class="text-xs font-mono font-bold w-10 text-right">
                    {{ Math.round((signage.settings.customLogo.scale || 1) * 100) }}%
                  </span>
                </div>
              </div>
            </div>

            <div class="rounded-2xl bg-[#073B30] border border-white/10 p-5 space-y-4">
              <h2 class="font-extrabold text-base uppercase tracking-wider text-[#F776D4]">
                Lanzador Rápido de Televisores (Windows)
              </h2>
              <p class="text-xs text-white/75 leading-relaxed">
                Abrí cada monitor en una ventana limpia sin pestañas, arrastrala a su TV 43&quot; en modo pantalla extendida y hacé <strong>doble clic</strong> (o presioná <strong>F11</strong>).
              </p>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  @click="openMonitorPopup('/monitor-1', 'kopitos_monitor_1', 40)"
                  class="px-4 py-3 rounded-xl bg-white text-[#05362B] hover:bg-white/90 font-extrabold text-sm inline-flex items-center justify-center gap-2"
                >
                  <ExternalLink class="w-4 h-4" />
                  <span>Abrir Monitor 1</span>
                </button>
                <button
                  type="button"
                  @click="openMonitorPopup('/monitor-2', 'kopitos_monitor_2', 700)"
                  class="px-4 py-3 rounded-xl bg-white text-[#05362B] hover:bg-white/90 font-extrabold text-sm inline-flex items-center justify-center gap-2"
                >
                  <ExternalLink class="w-4 h-4" />
                  <span>Abrir Monitor 2</span>
                </button>
              </div>

              <button
                type="button"
                @click="openBothMonitors"
                class="w-full py-3 rounded-xl bg-[#F776D4] hover:bg-[#f98edc] text-[#05362B] font-extrabold text-sm shadow-lg"
              >
                Abrir ambos monitores en simultáneo
              </button>
            </div>

            <!-- Seguridad PIN de Administración -->
            <div class="rounded-2xl bg-[#073B30] border border-white/10 p-5 space-y-4">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <Lock class="w-4 h-4 text-[#F776D4]" />
                  <h2 class="font-extrabold text-base uppercase tracking-wider text-[#F776D4]">
                    Seguridad del Panel (/admin)
                  </h2>
                </div>
                <label class="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    v-model="signage.settings.adminPinEnabled"
                    @change="signage.saveChanges()"
                    class="w-4 h-4 accent-[#F776D4]"
                  />
                  <span>Pedir PIN</span>
                </label>
              </div>
              <p class="text-xs text-white/75">
                Protege el panel para que solo vos puedas cambiar precios desde internet. Los televisores (<code>/monitor-1</code> y <code>/monitor-2</code>) siempre abren directo sin clave.
              </p>
              <form @submit.prevent="handleSaveNewPin" class="flex gap-2">
                <input
                  v-model="newPinDraft"
                  type="password"
                  inputmode="numeric"
                  maxlength="8"
                  placeholder="Nuevo PIN (4 a 8 números)"
                  class="flex-1 px-3 py-2 rounded-xl bg-[#04231C] border border-white/15 focus:border-[#F776D4] focus:outline-none text-sm font-bold"
                />
                <button
                  type="submit"
                  class="px-4 py-2 rounded-xl bg-[#F776D4] hover:bg-[#f98edc] text-[#05362B] font-extrabold text-sm shrink-0"
                >
                  Cambiar PIN
                </button>
              </form>
              <p class="text-[11px] text-white/55">
                PIN inicial por defecto: <span class="font-mono font-bold text-white/85">1234</span> (cambiálo cuando quieras).
              </p>
            </div>

            <!-- Exportar / Importar Respaldo JSON -->
            <div class="rounded-2xl bg-[#073B30] border border-white/10 p-5 space-y-4">
              <h2 class="font-extrabold text-base uppercase tracking-wider text-[#F776D4]">
                Respaldo de Configuración (JSON)
              </h2>
              <p class="text-xs text-white/75">
                Guardá tus precios, gustos y textos en un archivo JSON para restaurarlos rápido en otra PC.
              </p>

              <div class="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  @click="handleExportJson"
                  class="flex-1 px-4 py-2.5 rounded-xl bg-emerald-700/70 hover:bg-emerald-600/80 border border-emerald-400/30 font-bold text-sm inline-flex items-center justify-center gap-2"
                >
                  <Download class="w-4 h-4" />
                  <span>Exportar JSON</span>
                </button>

                <input
                  ref="importFileInput"
                  type="file"
                  accept="application/json"
                  @change="handleImportJson"
                  class="hidden"
                />
                <button
                  type="button"
                  @click="importFileInput?.click()"
                  class="flex-1 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 font-bold text-sm inline-flex items-center justify-center gap-2"
                >
                  <Upload class="w-4 h-4" />
                  <span>Importar JSON</span>
                </button>
              </div>

              <div class="pt-2 border-t border-white/10">
                <button
                  type="button"
                  @click="handleResetDefaults"
                  class="text-xs font-bold text-rose-300/80 hover:text-rose-200 inline-flex items-center gap-1.5"
                >
                  <RotateCcw class="w-3.5 h-3.5" />
                  <span>Restaurar valores iniciales de fábrica</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- TOAST DE CONFIRMACIÓN / ERROR -->
    <Transition name="slide-fade">
      <div
        v-if="toastMessage"
        class="fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-2xl bg-[#05362B] border-2 text-white shadow-2xl flex items-center gap-2.5 text-sm font-bold"
        :class="toastType === 'error' ? 'border-rose-400' : 'border-[#F776D4]'"
      >
        <AlertCircle v-if="toastType === 'error'" class="w-5 h-5 text-rose-400 shrink-0" />
        <CheckCircle2 v-else class="w-5 h-5 text-[#F776D4] shrink-0" />
        <span>{{ toastMessage }}</span>
      </div>
    </Transition>
  </div>
</template>
