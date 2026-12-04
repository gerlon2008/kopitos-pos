import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type {
  ColumnConfig,
  ColumnNumber,
  FlavorItem,
  MediaPlaylistItem,
  PriceStepItem,
  PriceWeightItem,
  SignageSettings,
  SignageStateSnapshot,
} from '@/types/signage';
import { deleteMediaBlob, saveMediaBlob } from '@/services/mediaDb';
import { usePosStore } from '@/stores/pos';

const STORAGE_KEY = 'kopitos_signage_config_v1';
const BROADCAST_CHANNEL_NAME = 'kopitos_signage_sync_v1';
const SCHEMA_VERSION = 2;

function createDefaultColumns(): ColumnConfig[] {
  return [
    { column: 1, title: 'CREMAS Y ESPECIALES', accent: 'pink' },
    { column: 2, title: 'POSTRES Y FRUTALES', accent: 'white' },
    { column: 3, title: 'DULCE DE LECHE Y CHOCOS', accent: 'pink' },
  ];
}

function createDefaultFlavors(): FlavorItem[] {
  const col1: { name: string; active: boolean }[] = [
    { name: 'Americana', active: true },
    { name: 'Granizado', active: true },
    { name: 'Cereza', active: true },
    { name: 'Frutilla a la crema', active: true },
    { name: 'Crema del cielo', active: true },
    { name: 'Tramontana', active: true },
    { name: 'Menta granizada', active: true },
    { name: 'Mantecol', active: true },
    { name: 'Mascarpone con mango', active: true },
    { name: 'Avellanas', active: true },
    { name: 'Pistacho', active: true },
    // Tachados / desmarcados por defecto
    { name: 'Crema rusa', active: false },
    { name: 'Mascarpone con frutos rojos', active: false },
  ];

  const col2: { name: string; active: boolean }[] = [
    { name: 'Vainilla', active: true },
    { name: 'Flan', active: true },
    { name: 'Tiramisú', active: true },
    { name: 'Sambayón', active: true },
    { name: 'Mousse de maracuyá', active: true },
    { name: 'Arándanos', active: true },
    { name: 'Frambuesa', active: true },
    { name: 'Limón', active: true },
    { name: 'Limón primavera', active: true },
    { name: 'Mango', active: true },
    { name: 'Mandarina', active: true },
    // Tachados / desmarcados por defecto
    { name: 'Banana split', active: false },
    { name: 'Durazno', active: false },
    { name: 'Ananá', active: false },
    { name: 'Limón crunch', active: false },
  ];

  const col3: { name: string; active: boolean }[] = [
    { name: 'Frutilla al agua', active: true },
    { name: 'Dulce de leche', active: true },
    { name: 'Dulce de leche granizado', active: true },
    { name: 'Dulce de leche con almendras', active: true },
    { name: 'Dulce de leche merengado', active: true },
    { name: 'Chocolate', active: true },
    { name: "Chocolate Kopito's", active: true },
    { name: 'Marroc', active: true },
    { name: 'Chocolate amargo', active: true },
    { name: 'Chocolate blanco', active: true },
    { name: 'Bon o bon', active: true },
    // Tachados / desmarcados por defecto
    { name: 'Chocolate con naranja', active: false },
    { name: 'Brownie con dulce de leche', active: false },
    { name: 'Chocolate split', active: false },
  ];

  const list: FlavorItem[] = [];
  col1.forEach((item, idx) =>
    list.push({ id: `flv-1-${idx + 1}`, name: item.name, column: 1, active: item.active, order: idx })
  );
  col2.forEach((item, idx) =>
    list.push({ id: `flv-2-${idx + 1}`, name: item.name, column: 2, active: item.active, order: idx })
  );
  col3.forEach((item, idx) =>
    list.push({ id: `flv-3-${idx + 1}`, name: item.name, column: 3, active: item.active, order: idx })
  );
  return list;
}

function createDefaultWeightPrices(): PriceWeightItem[] {
  return [
    {
      id: 'w-1kg',
      label: '1 KG',
      subtitle: 'Hasta 4 sabores',
      price: 14500,
      badge: '★ TOP',
      accent: 'pink-solid',
      active: true,
      posProductoId: 'p-1',
    },
    {
      id: 'w-500g',
      label: '1/2 KG',
      subtitle: 'Hasta 3 sabores',
      price: 8200,
      accent: 'white-outline',
      active: true,
      posProductoId: 'p-2',
    },
    {
      id: 'w-250g',
      label: '1/4 KG',
      subtitle: 'Hasta 2 sabores',
      price: 4600,
      accent: 'pink-outline',
      active: true,
      posProductoId: 'p-3',
    },
  ];
}

function createDefaultStepPrices(): PriceStepItem[] {
  return [
    { id: 's-vaso1', label: 'Vasito 1 Bocha', price: 2500, active: true, posProductoId: 'p-5' },
    { id: 's-vaso2', label: 'Vasito 2 Bochas', price: 3400, active: true },
    { id: 's-cucu', label: 'Cucurucho', price: 3600, active: true, posProductoId: 'p-4' },
    { id: 's-milk', label: 'Milkshake / Batido', price: 4200, active: true },
  ];
}

function createDefaultSettings(): SignageSettings {
  return {
    bgIntensity: 'medio',
    seasonalTheme: 'ninguno',
    seasonalSnowAccumulation: true,
    showHolidayLogoAccent: true,
    customLogo: {
      dataUrl: null,
      colorMode: 'white',
      scale: 1,
    },
    outOfStockMode: 'hide',
    showColumnHeaders: true,
    showPinkDots: true,
    monitor1Footer: 'Sin TACC: Consultar variedades disponibles',
    monitor2PaymentMethods: 'Efectivo • Transferencia • Mercado Pago • Débito',
    monitor2FooterBrand: "Kopito's Helados Artesanales",
    featuredPromo: {
      active: true,
      tag: 'PROMO DESTACADA',
      title: '2 x 1/4 KG',
      subtitle: 'Elegí tus sabores artesanales favoritos para compartir',
      priceText: '$8.400',
      cta: '¡APROVECHALA HOY!',
    },
  };
}

function createDefaultPlaylist(): MediaPlaylistItem[] {
  return [
    {
      id: 'slide-native-premium',
      type: 'native',
      title: 'Nuevos Sabores Premium',
      active: true,
      durationSec: 8,
      order: 0,
      nativeSlide: {
        tag: 'NUEVOS SABORES PREMIUM',
        title: "Pistacho • Marroc • Chocolate Kopito's",
        subtitle: 'Cremosidad artesanal hecha todos los días',
        cta: '¡PROBALOS!',
        theme: 'light',
        icon: 'cup',
      },
    },
    {
      id: 'slide-native-promo',
      type: 'native',
      title: 'Promo Destacada (editable desde Precios)',
      active: true,
      durationSec: 8,
      order: 1,
      useFeaturedPromo: true,
      nativeSlide: {
        tag: 'PROMO DESTACADA',
        title: '2 x 1/4 KG',
        subtitle: 'Elegí tus sabores artesanales favoritos para compartir',
        highlight: '$8.400',
        cta: '¡APROVECHALA HOY!',
        theme: 'emerald',
        icon: 'promo',
      },
    },
  ];
}

function createDefaultSnapshot(): SignageStateSnapshot {
  return {
    version: SCHEMA_VERSION,
    updatedAt: Date.now(),
    columns: createDefaultColumns(),
    flavors: createDefaultFlavors(),
    weightPrices: createDefaultWeightPrices(),
    stepPrices: createDefaultStepPrices(),
    playlist: createDefaultPlaylist(),
    settings: createDefaultSettings(),
  };
}

export const useSignageStore = defineStore('signage', () => {
  const columns = ref<ColumnConfig[]>(createDefaultColumns());
  const flavors = ref<FlavorItem[]>(createDefaultFlavors());
  const weightPrices = ref<PriceWeightItem[]>(createDefaultWeightPrices());
  const stepPrices = ref<PriceStepItem[]>(createDefaultStepPrices());
  const playlist = ref<MediaPlaylistItem[]>(createDefaultPlaylist());
  const settings = ref<SignageSettings>(createDefaultSettings());
  const lastUpdatedAt = ref<number>(Date.now());
  const mediaVersion = ref<number>(1);

  let channel: BroadcastChannel | null = null;
  let initialized = false;
  let applyingRemote = false;

  function buildSnapshot(): SignageStateSnapshot {
    return {
      version: SCHEMA_VERSION,
      updatedAt: lastUpdatedAt.value,
      columns: columns.value,
      flavors: flavors.value,
      weightPrices: weightPrices.value,
      stepPrices: stepPrices.value,
      playlist: playlist.value,
      settings: settings.value,
    };
  }

  function applySnapshot(snapshot: Partial<SignageStateSnapshot>) {
    applyingRemote = true;
    try {
      if (Array.isArray(snapshot.columns) && snapshot.columns.length === 3) {
        columns.value = snapshot.columns;
      }
      if (Array.isArray(snapshot.flavors)) {
        flavors.value = snapshot.flavors;
      }
      if (Array.isArray(snapshot.weightPrices)) {
        weightPrices.value = snapshot.weightPrices;
      }
      if (Array.isArray(snapshot.stepPrices)) {
        stepPrices.value = snapshot.stepPrices;
      }
      if (Array.isArray(snapshot.playlist)) {
        playlist.value = snapshot.playlist;
      }
      if (snapshot.settings) {
        const defaults = createDefaultSettings();
        settings.value = {
          ...defaults,
          ...snapshot.settings,
          customLogo: {
            ...defaults.customLogo,
            ...(snapshot.settings.customLogo || {}),
          },
          featuredPromo: {
            ...defaults.featuredPromo,
            ...(snapshot.settings.featuredPromo || {}),
          },
        };
      }
      if (typeof snapshot.updatedAt === 'number') {
        lastUpdatedAt.value = snapshot.updatedAt;
      }
    } finally {
      applyingRemote = false;
    }
  }

  function persistAndBroadcast(mediaChanged = false) {
    if (applyingRemote) return;
    lastUpdatedAt.value = Date.now();
    if (mediaChanged) {
      mediaVersion.value++;
    }
    const snapshot = buildSnapshot();
    const raw = JSON.stringify(snapshot);
    try {
      localStorage.setItem(STORAGE_KEY, raw);
    } catch (err) {
      console.error('Error guardando configuración de cartelería en localStorage:', err);
    }

    if (channel) {
      try {
        channel.postMessage({
          type: 'SIGNAGE_STATE_UPDATE',
          payload: snapshot,
          mediaChanged,
        });
      } catch (err) {
        console.warn('No se pudo emitir por BroadcastChannel:', err);
      }
    }
  }

  function initSync() {
    if (initialized) return;
    initialized = true;

    // 1. Cargar estado guardado en localStorage (con migración automática a v2)
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<SignageStateSnapshot>;
        applySnapshot(parsed);

        if ((parsed.version || 1) < SCHEMA_VERSION) {
          const defaults = createDefaultFlavors();
          const normalize = (s: string) => s.trim().toLowerCase();
          const existingNames = new Set(flavors.value.map((f) => normalize(f.name)));

          // Marcar Chocolate con naranja como desmarcado según lista actualizada
          const chocoNaranja = flavors.value.find(
            (f) => normalize(f.name) === 'chocolate con naranja'
          );
          if (chocoNaranja) {
            chocoNaranja.active = false;
          }

          // Incorporar sabores nuevos (activos y tachados/desmarcados) si aún no existen
          for (const def of defaults) {
            if (!existingNames.has(normalize(def.name))) {
              const colItems = flavors.value.filter((f) => f.column === def.column);
              const maxOrder = colItems.reduce((acc, f) => Math.max(acc, f.order), -1);
              flavors.value.push({
                ...def,
                id: `flv-v2-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                order: maxOrder + 1,
              });
            }
          }

          localStorage.setItem(STORAGE_KEY, JSON.stringify(buildSnapshot()));
        }
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(buildSnapshot()));
      }
    } catch (err) {
      console.warn('No se pudo leer configuración previa, usando valores por defecto:', err);
    }

    // 2. Sincronización instantánea vía BroadcastChannel
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent) => {
        const data = event.data as {
          type?: string;
          payload?: Partial<SignageStateSnapshot>;
          mediaChanged?: boolean;
        };
        if (data?.type === 'SIGNAGE_STATE_UPDATE' && data.payload) {
          applySnapshot(data.payload);
          if (data.mediaChanged) {
            mediaVersion.value++;
          }
        }
      };
    }

    // 3. Fallback con evento nativo 'storage' de localStorage
    window.addEventListener('storage', (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue) as Partial<SignageStateSnapshot>;
          applySnapshot(parsed);
          mediaVersion.value++;
        } catch (err) {
          console.warn('Error sincronizando evento storage:', err);
        }
      }
    });
  }

  // Inicializar inmediatamente al instanciar el store
  initSync();

  // Computeds
  const activeFlavorsCount = computed(() => flavors.value.filter((f) => f.active).length);

  function getFlavorsByColumn(col: ColumnNumber, includeInactive = true): FlavorItem[] {
    return flavors.value
      .filter((f) => f.column === col && (includeInactive || f.active))
      .sort((a, b) => a.order - b.order);
  }

  const activeWeightPrices = computed(() => weightPrices.value.filter((p) => p.active));
  const activeStepPrices = computed(() => stepPrices.value.filter((p) => p.active));

  const activePlaylist = computed(() => {
    const items = [...playlist.value]
      .filter((item) => {
        if (!item.active) return false;
        if (item.useFeaturedPromo && !settings.value.featuredPromo.active) return false;
        return true;
      })
      .sort((a, b) => a.order - b.order);

    // Si el usuario desactivó todo, mostrar al menos una placa institucional Kopito's
    if (items.length === 0) {
      return [createDefaultPlaylist()[0]];
    }
    return items;
  });

  // Acciones de Sabores
  function toggleFlavor(id: string) {
    const item = flavors.value.find((f) => f.id === id);
    if (!item) return;
    item.active = !item.active;
    persistAndBroadcast();
  }

  function addFlavor(name: string, column: ColumnNumber) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const colItems = getFlavorsByColumn(column, true);
    const maxOrder = colItems.reduce((acc, f) => Math.max(acc, f.order), -1);
    flavors.value.push({
      id: `flv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      column,
      active: true,
      order: maxOrder + 1,
    });
    persistAndBroadcast();
  }

  function updateFlavor(id: string, patch: Partial<Pick<FlavorItem, 'name' | 'column' | 'active'>>) {
    const item = flavors.value.find((f) => f.id === id);
    if (!item) return;
    if (typeof patch.name === 'string') item.name = patch.name;
    if (typeof patch.active === 'boolean') item.active = patch.active;
    if (patch.column && patch.column !== item.column) {
      const targetCol = getFlavorsByColumn(patch.column, true);
      const maxOrder = targetCol.reduce((acc, f) => Math.max(acc, f.order), -1);
      item.column = patch.column;
      item.order = maxOrder + 1;
    }
    persistAndBroadcast();
  }

  function moveFlavorInColumn(id: string, direction: 'up' | 'down') {
    const item = flavors.value.find((f) => f.id === id);
    if (!item) return;
    const colItems = getFlavorsByColumn(item.column, true);
    const idx = colItems.findIndex((f) => f.id === id);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || targetIdx < 0 || targetIdx >= colItems.length) return;

    const swapped = colItems[targetIdx];
    const tempOrder = item.order;
    item.order = swapped.order;
    swapped.order = tempOrder;

    // Normalizar órdenes
    getFlavorsByColumn(item.column, true).forEach((f, i) => {
      f.order = i;
    });
    persistAndBroadcast();
  }

  function deleteFlavor(id: string) {
    flavors.value = flavors.value.filter((f) => f.id !== id);
    persistAndBroadcast();
  }

  function setAllFlavorsActive(active: boolean) {
    flavors.value.forEach((f) => {
      f.active = active;
    });
    persistAndBroadcast();
  }

  function updateColumnTitle(col: ColumnNumber, title: string) {
    const found = columns.value.find((c) => c.column === col);
    if (!found) return;
    found.title = title;
    persistAndBroadcast();
  }

  // Acciones de Precios
  function saveChanges() {
    persistAndBroadcast();
  }

  function addWeightPrice(label: string, subtitle: string, price: number) {
    const trimmed = label.trim();
    if (!trimmed) return;
    weightPrices.value.push({
      id: `w-${Date.now()}`,
      label: trimmed,
      subtitle: subtitle.trim() || 'A elección',
      price: Math.max(0, Math.round(price)),
      accent: 'white-outline',
      active: true,
    });
    persistAndBroadcast();
  }

  function deleteWeightPrice(id: string) {
    weightPrices.value = weightPrices.value.filter((p) => p.id !== id);
    persistAndBroadcast();
  }

  function addStepPrice(label: string, price: number) {
    const trimmed = label.trim();
    if (!trimmed) return;
    stepPrices.value.push({
      id: `step-${Date.now()}`,
      label: trimmed,
      price: Math.max(0, Math.round(price)),
      active: true,
    });
    persistAndBroadcast();
  }

  function deleteStepPrice(id: string) {
    stepPrices.value = stepPrices.value.filter((p) => p.id !== id);
    persistAndBroadcast();
  }

  /**
   * Puente inicial con la app de ventas (POS):
   * sincroniza los precios de los productos vinculados mediante `posProductoId`.
   */
  function syncPricesFromPos(): number {
    const pos = usePosStore();
    let updated = 0;

    weightPrices.value.forEach((item) => {
      if (!item.posProductoId) return;
      const prod = pos.productos.find((p) => p.id === item.posProductoId);
      if (prod && prod.precio !== item.price) {
        item.price = prod.precio;
        updated++;
      }
    });

    stepPrices.value.forEach((item) => {
      if (!item.posProductoId) return;
      const prod = pos.productos.find((p) => p.id === item.posProductoId);
      if (prod && prod.precio !== item.price) {
        item.price = prod.precio;
        updated++;
      }
    });

    if (updated > 0) {
      persistAndBroadcast();
    }
    return updated;
  }

  // Acciones de Multimedia / Playlist
  async function addMediaFile(file: File, durationSec = 8): Promise<MediaPlaylistItem> {
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      throw new Error('Formato no soportado. Subí videos (.mp4, .webm) o imágenes (.jpg, .png, .webp).');
    }

    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const blobKey = `blob-${id}`;
    await saveMediaBlob(blobKey, file);

    const maxOrder = playlist.value.reduce((acc, item) => Math.max(acc, item.order), -1);
    const newItem: MediaPlaylistItem = {
      id,
      type: isVideo ? 'video' : 'image',
      title: file.name.replace(/\.[^.]+$/, ''),
      active: true,
      durationSec: Math.max(2, Math.round(durationSec)),
      order: maxOrder + 1,
      mediaBlobKey: blobKey,
      mimeType: file.type,
      fileSizeBytes: file.size,
    };

    playlist.value.push(newItem);
    persistAndBroadcast(true);
    return newItem;
  }

  function addNativeSlide(title: string, tag: string, subtitle: string, cta: string) {
    const maxOrder = playlist.value.reduce((acc, item) => Math.max(acc, item.order), -1);
    playlist.value.push({
      id: `native-${Date.now()}`,
      type: 'native',
      title: title.trim() || 'Placa Kopito\'s',
      active: true,
      durationSec: 8,
      order: maxOrder + 1,
      nativeSlide: {
        tag: tag.trim() || 'ESPECIAL KOPITO\'S',
        title: title.trim() || 'Helado Artesanal Todos los Días',
        subtitle: subtitle.trim() || 'Elaborado con ingredientes seleccionados',
        cta: cta.trim() || '¡PROBALOS!',
        theme: 'light',
        icon: 'star',
      },
    });
    persistAndBroadcast(true);
  }

  async function removePlaylistItem(id: string) {
    const target = playlist.value.find((i) => i.id === id);
    if (target?.mediaBlobKey) {
      try {
        await deleteMediaBlob(target.mediaBlobKey);
      } catch (err) {
        console.warn('No se pudo eliminar blob de IndexedDB:', err);
      }
    }
    playlist.value = playlist.value.filter((i) => i.id !== id);
    playlist.value
      .sort((a, b) => a.order - b.order)
      .forEach((item, idx) => {
        item.order = idx;
      });
    persistAndBroadcast(true);
  }

  function movePlaylistItem(id: string, direction: 'up' | 'down') {
    const sorted = [...playlist.value].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((i) => i.id === id);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return;

    const current = sorted[idx];
    const swapped = sorted[targetIdx];
    const tmp = current.order;
    current.order = swapped.order;
    swapped.order = tmp;

    sorted
      .sort((a, b) => a.order - b.order)
      .forEach((item, i) => {
        item.order = i;
      });
    persistAndBroadcast(true);
  }

  // Exportar / Importar JSON y Reset
  function exportConfigJson(): string {
    return JSON.stringify(buildSnapshot(), null, 2);
  }

  function importConfigJson(rawJson: string): void {
    const parsed = JSON.parse(rawJson) as Partial<SignageStateSnapshot>;
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Archivo JSON inválido.');
    }
    if (!Array.isArray(parsed.flavors) || !Array.isArray(parsed.weightPrices)) {
      throw new Error('El respaldo JSON no contiene sabores o precios válidos.');
    }
    applySnapshot(parsed);
    persistAndBroadcast(true);
  }

  function resetToDefaults() {
    const defaults = createDefaultSnapshot();
    applySnapshot(defaults);
    persistAndBroadcast(true);
  }

  return {
    columns,
    flavors,
    weightPrices,
    stepPrices,
    playlist,
    settings,
    lastUpdatedAt,
    mediaVersion,
    activeFlavorsCount,
    activeWeightPrices,
    activeStepPrices,
    activePlaylist,
    getFlavorsByColumn,
    toggleFlavor,
    addFlavor,
    updateFlavor,
    moveFlavorInColumn,
    deleteFlavor,
    setAllFlavorsActive,
    updateColumnTitle,
    saveChanges,
    addWeightPrice,
    deleteWeightPrice,
    addStepPrice,
    deleteStepPrice,
    syncPricesFromPos,
    addMediaFile,
    addNativeSlide,
    removePlaylistItem,
    movePlaylistItem,
    exportConfigJson,
    importConfigJson,
    resetToDefaults,
  };
});
