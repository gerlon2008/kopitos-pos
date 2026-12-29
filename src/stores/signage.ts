import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type {
  ColumnConfig,
  ColumnNumber,
  FlavorItem,
  MediaPlaylistItem,
  PriceCategory,
  PriceWeightItem,
  SignageSettings,
  SignageStateSnapshot,
} from '@/types/signage';
import { deleteMediaBlob } from '@/services/mediaDb';
import {
  deleteCloudMedia,
  inferMediaMimeType,
  saveSignageConfigToCloud,
  subscribeSignageConfig,
  uploadCloudMedia,
  type PreparedCloudMedia,
} from '@/services/signageCloud';
import { usePosStore } from '@/stores/pos';

const STORAGE_KEY = 'kopitos_signage_config_v1';
const BROADCAST_CHANNEL_NAME = 'kopitos_signage_sync_v1';
const SCHEMA_VERSION = 4;
const CLIENT_ID = `client-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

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
    list.push({
      id: `flv-1-${idx + 1}`,
      name: item.name,
      column: 1,
      carried: item.active,
      active: item.active,
      order: idx,
    })
  );
  col2.forEach((item, idx) =>
    list.push({
      id: `flv-2-${idx + 1}`,
      name: item.name,
      column: 2,
      carried: item.active,
      active: item.active,
      order: idx,
    })
  );
  col3.forEach((item, idx) =>
    list.push({
      id: `flv-3-${idx + 1}`,
      name: item.name,
      column: 3,
      carried: item.active,
      active: item.active,
      order: idx,
    })
  );
  return list;
}

function normalizeFlavorItem(raw: Partial<FlavorItem> & Pick<FlavorItem, 'id' | 'name' | 'column' | 'active' | 'order'>): FlavorItem {
  const carried = typeof raw.carried === 'boolean' ? raw.carried : Boolean(raw.active);
  const active = carried ? Boolean(raw.active) : false;
  return {
    ...raw,
    carried,
    active,
  };
}

function createDefaultWeightPrices(): PriceWeightItem[] {
  return [
    {
      id: 'w-1kg',
      label: '1 KG',
      subtitle: 'Hasta 4 sabores',
      price: 28000,
      badge: '★ TOP',
      accent: 'pink-solid',
      active: true,
      posProductoId: 'p-1',
    },
    {
      id: 'w-500g',
      label: '1/2 KG',
      subtitle: 'Hasta 3 sabores',
      price: 18000,
      accent: 'white-outline',
      active: true,
      posProductoId: 'p-2',
    },
    {
      id: 'w-250g',
      label: '1/4 KG',
      subtitle: 'Hasta 2 sabores',
      price: 10000,
      accent: 'pink-outline',
      active: true,
      posProductoId: 'p-3',
    },
  ];
}

function createDefaultPriceCategories(): PriceCategory[] {
  return [
    {
      id: 'cat-bochas',
      title: 'CUCURUCHO / VASITO',
      placement: 'left',
      active: true,
      items: [
        { id: 'b-1', label: '1 Bocha', price: 6000, active: true, posProductoId: 'p-5' },
        { id: 'b-2', label: '2 Bochas', price: 8000, active: true, posProductoId: 'p-4' },
        { id: 'b-3', label: '3 Bochas', price: 10000, active: true },
      ],
    },
    {
      id: 'cat-malteadas',
      title: 'MALTEADAS',
      placement: 'left',
      active: true,
      items: [
        {
          id: 'm-1',
          label: 'Malteada',
          subtitle: 'Sin fruta • Con fruta • Con café',
          price: 8000,
          active: true,
        },
      ],
    },
    {
      id: 'cat-copas',
      title: 'COPAS',
      placement: 'right',
      active: true,
      items: [
        { id: 'c-1', label: 'Capelina', price: 9000, active: true },
        { id: 'c-2', label: 'Copa Sundae', price: 11000, active: true },
        { id: 'c-3', label: "Copa Kopito's", price: 12000, active: true },
        { id: 'c-4', label: 'Lemon Champ', price: 12000, active: true },
        { id: 'c-5', label: 'Don Pedro', price: 11000, active: true },
      ],
    },
    {
      id: 'cat-palitos',
      title: 'PALITOS',
      placement: 'right',
      active: true,
      items: [
        { id: 'pal-1', label: 'Agua', price: 1000, active: true },
        { id: 'pal-2', label: 'Bombón', price: 2000, active: true },
        { id: 'pal-3', label: 'Escocés', price: 3000, active: true },
      ],
    },
    {
      id: 'cat-envasados',
      title: 'ENVASADOS',
      placement: 'right',
      active: true,
      items: [
        { id: 'env-1', label: 'Tacita x125cc', price: 4000, active: true },
        { id: 'env-2', label: 'Pote 1 Lt.', price: 11000, active: true },
        { id: 'env-3', label: 'Pote 3 Lt.', price: 19000, active: true },
      ],
    },
    {
      id: 'cat-extras',
      title: 'EXTRAS',
      placement: 'right',
      active: true,
      items: [
        { id: 'ext-1', label: 'Torta Helada', price: 28000, active: true },
        { id: 'ext-2', label: 'Baño de Chocolate', price: 2000, active: true },
        { id: 'ext-3', label: 'Porción Crema', price: 4000, active: true },
      ],
    },
  ];
}

const DEFAULT_PAYMENT_METHODS = 'Efectivo • Tarjetas • QR';
const LEGACY_PAYMENT_METHODS_RE =
  /^efectivo\s*[•·\-]\s*transferencia\s*[•·\-]\s*mercado\s*pago\s*[•·\-]\s*d[ée]bito$/i;

function normalizePaymentMethods(value?: string): string {
  const trimmed = (value || '').trim();
  if (!trimmed || LEGACY_PAYMENT_METHODS_RE.test(trimmed)) {
    return DEFAULT_PAYMENT_METHODS;
  }
  return value as string;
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
    adminPin: '1234',
    adminPinEnabled: true,
    outOfStockMode: 'dim',
    showColumnHeaders: true,
    showPinkDots: true,
    monitor1Footer: 'Sin TACC: Consultar variedades disponibles',
    monitor2PaymentMethods: DEFAULT_PAYMENT_METHODS,
    monitor2FooterBrand: "Kopito's Helados Artesanales",
    featuredPromo: {
      active: true,
      tag: 'PROMO DESTACADA',
      title: '2 x 1/4 KG',
      subtitle: 'Elegí tus sabores artesanales favoritos para compartir',
      priceText: '$18.000',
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
    priceCategories: createDefaultPriceCategories(),
    playlist: createDefaultPlaylist(),
    settings: createDefaultSettings(),
  };
}

export const useSignageStore = defineStore('signage', () => {
  const columns = ref<ColumnConfig[]>(createDefaultColumns());
  const flavors = ref<FlavorItem[]>(createDefaultFlavors());
  const weightPrices = ref<PriceWeightItem[]>(createDefaultWeightPrices());
  const priceCategories = ref<PriceCategory[]>(createDefaultPriceCategories());
  const playlist = ref<MediaPlaylistItem[]>(createDefaultPlaylist());
  const settings = ref<SignageSettings>(createDefaultSettings());
  const lastUpdatedAt = ref<number>(Date.now());
  const mediaVersion = ref<number>(1);
  const cloudStatus = ref<'connecting' | 'connected' | 'saving' | 'offline' | 'error'>('connecting');
  const cloudErrorMessage = ref<string | null>(null);
  const cloudInitialized = ref<boolean>(false);

  let channel: BroadcastChannel | null = null;
  let initialized = false;
  let applyingRemote = false;
  let cloudSaveTimer: ReturnType<typeof setTimeout> | null = null;
  let localWritePendingUntil = 0;

  function buildSnapshot(): SignageStateSnapshot {
    return {
      version: SCHEMA_VERSION,
      updatedAt: lastUpdatedAt.value,
      columns: columns.value,
      flavors: flavors.value,
      weightPrices: weightPrices.value,
      priceCategories: priceCategories.value,
      playlist: playlist.value,
      settings: settings.value,
    };
  }

  function applySnapshot(snapshot: Partial<SignageStateSnapshot>) {
    applyingRemote = true;
    try {
      const isLegacyPreV4 = (snapshot.version ?? 1) < 4;
      if (Array.isArray(snapshot.columns) && snapshot.columns.length === 3) {
        columns.value = snapshot.columns;
      }
      if (Array.isArray(snapshot.flavors)) {
        flavors.value = snapshot.flavors.map((f) => normalizeFlavorItem(f));
      }
      if (Array.isArray(snapshot.weightPrices)) {
        weightPrices.value = snapshot.weightPrices;
      }
      if (Array.isArray(snapshot.priceCategories) && snapshot.priceCategories.length > 0) {
        priceCategories.value = snapshot.priceCategories;
      }
      if (Array.isArray(snapshot.playlist)) {
        playlist.value = snapshot.playlist;
      }
      if (snapshot.settings) {
        const defaults = createDefaultSettings();
        settings.value = {
          ...defaults,
          ...snapshot.settings,
          outOfStockMode: isLegacyPreV4
            ? 'dim'
            : snapshot.settings.outOfStockMode || defaults.outOfStockMode,
          monitor2PaymentMethods: normalizePaymentMethods(snapshot.settings.monitor2PaymentMethods),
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

  async function pushToCloudNow() {
    cloudStatus.value = 'saving';
    cloudErrorMessage.value = null;
    try {
      await saveSignageConfigToCloud(buildSnapshot(), CLIENT_ID);
      cloudStatus.value = 'connected';
    } catch (err) {
      console.error('[SignageStore] Error guardando en Firestore:', err);
      cloudStatus.value = navigator.onLine ? 'error' : 'offline';
      cloudErrorMessage.value =
        err instanceof Error ? err.message : 'No se pudo sincronizar con la nube';
    }
  }

  function persistAndBroadcast(mediaChanged = false, immediateCloud = false) {
    if (applyingRemote) return;
    lastUpdatedAt.value = Date.now();
    localWritePendingUntil = Date.now() + 1800;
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

    // Sincronizar con la nube (Firestore) para todos los dispositivos
    if (cloudSaveTimer) {
      clearTimeout(cloudSaveTimer);
      cloudSaveTimer = null;
    }

    if (immediateCloud) {
      void pushToCloudNow();
    } else {
      cloudStatus.value = 'saving';
      cloudSaveTimer = setTimeout(() => {
        cloudSaveTimer = null;
        void pushToCloudNow();
      }, 260);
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

        const prevVersion = parsed.version || 1;
        if (prevVersion < 2) {
          const defaults = createDefaultFlavors();
          const normalize = (s: string) => s.trim().toLowerCase();
          const existingNames = new Set(flavors.value.map((f) => normalize(f.name)));

          const chocoNaranja = flavors.value.find(
            (f) => normalize(f.name) === 'chocolate con naranja'
          );
          if (chocoNaranja) {
            chocoNaranja.carried = false;
            chocoNaranja.active = false;
          }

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
        }

        if (prevVersion < 3) {
          // Migrar a lista completa real de precios de Kopito's (Potes, Bochas, Malteadas, Copas, Palitos, Envasados, Extras)
          weightPrices.value = createDefaultWeightPrices();
          priceCategories.value = createDefaultPriceCategories();
          if (settings.value.featuredPromo.priceText === '$8.400') {
            settings.value.featuredPromo.priceText = '$18.000';
          }
        }

        if (prevVersion < SCHEMA_VERSION) {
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

    // 4. Sincronización en tiempo real con Firebase Firestore (UNA SOLA VERSIÓN para todos los dispositivos)
    void subscribeSignageConfig(
      (remoteSnapshot, fromCache) => {
        cloudInitialized.value = true;
        cloudStatus.value = fromCache && !navigator.onLine ? 'offline' : 'connected';
        cloudErrorMessage.value = null;

        if (!remoteSnapshot) {
          // Primera vez que se conecta: subir la configuración inicial a la nube
          if (!fromCache) {
            void pushToCloudNow();
          }
          return;
        }

        const remoteWithWriter = remoteSnapshot as Partial<SignageStateSnapshot> & {
          lastWriterId?: string;
        };

        // Ignorar eco inmediato de nuestra propia escritura mientras el usuario sigue escribiendo
        if (
          remoteWithWriter.lastWriterId === CLIENT_ID &&
          Date.now() < localWritePendingUntil &&
          (remoteSnapshot.updatedAt || 0) <= lastUpdatedAt.value
        ) {
          return;
        }

        const prevPlaylistJson = JSON.stringify(playlist.value);
        applySnapshot(remoteSnapshot);

        // Guardar también en localStorage como caché instantáneo de respaldo
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(buildSnapshot()));
        } catch {
          // Ignorar cuota local si el navegador está restringido
        }

        if (JSON.stringify(playlist.value) !== prevPlaylistJson) {
          mediaVersion.value++;
        }
      },
      (err) => {
        cloudInitialized.value = true;
        cloudStatus.value = navigator.onLine ? 'error' : 'offline';
        cloudErrorMessage.value = err.message;
      }
    );

    window.addEventListener('online', () => {
      if (cloudStatus.value === 'offline') {
        cloudStatus.value = 'connected';
      }
    });
    window.addEventListener('offline', () => {
      cloudStatus.value = 'offline';
    });
  }

  // Inicializar inmediatamente al instanciar el store
  initSync();

  // Computeds
  const carriedFlavorsCount = computed(() => flavors.value.filter((f) => f.carried).length);
  const activeFlavorsCount = computed(
    () => flavors.value.filter((f) => f.carried && f.active).length
  );
  const outOfStockFlavorsCount = computed(
    () => flavors.value.filter((f) => f.carried && !f.active).length
  );
  const notCarriedFlavorsCount = computed(() => flavors.value.filter((f) => !f.carried).length);

  function getFlavorsByColumn(
    col: ColumnNumber,
    mode: 'all' | 'carried' | 'available' = 'all'
  ): FlavorItem[] {
    return flavors.value
      .filter((f) => {
        if (f.column !== col) return false;
        if (mode === 'carried') return f.carried;
        if (mode === 'available') return f.carried && f.active;
        return true;
      })
      .sort((a, b) => a.order - b.order);
  }

  const activeWeightPrices = computed(() => weightPrices.value.filter((p) => p.active));
  const activeLeftCategories = computed(() =>
    priceCategories.value
      .filter((c) => c.active && c.placement === 'left')
      .map((c) => ({ ...c, items: c.items.filter((i) => i.active) }))
      .filter((c) => c.items.length > 0)
  );
  const activeRightCategories = computed(() =>
    priceCategories.value
      .filter((c) => c.active && c.placement === 'right')
      .map((c) => ({ ...c, items: c.items.filter((i) => i.active) }))
      .filter((c) => c.items.length > 0)
  );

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
  /** Alterna si "Tenemos" stock del sabor en este momento (si no lo traíamos, también lo marca en "Traemos") */
  function toggleFlavor(id: string) {
    const item = flavors.value.find((f) => f.id === id);
    if (!item) return;
    if (!item.carried) {
      item.carried = true;
      item.active = true;
    } else {
      item.active = !item.active;
    }
    persistAndBroadcast();
  }

  /** Alterna si "Traemos" habitualmente este sabor (al quitarlo deja de aparecer en TV 1) */
  function toggleFlavorCarried(id: string) {
    const item = flavors.value.find((f) => f.id === id);
    if (!item) return;
    if (item.carried) {
      item.carried = false;
      item.active = false;
    } else {
      item.carried = true;
      item.active = true;
    }
    persistAndBroadcast();
  }

  function addFlavor(name: string, column: ColumnNumber, carried = true) {
    const trimmed = name.trim();
    if (!trimmed) return;
    const colItems = getFlavorsByColumn(column, 'all');
    const maxOrder = colItems.reduce((acc, f) => Math.max(acc, f.order), -1);
    flavors.value.push({
      id: `flv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      column,
      carried,
      active: carried,
      order: maxOrder + 1,
    });
    persistAndBroadcast();
  }

  function updateFlavor(
    id: string,
    patch: Partial<Pick<FlavorItem, 'name' | 'column' | 'active' | 'carried'>>
  ) {
    const item = flavors.value.find((f) => f.id === id);
    if (!item) return;
    if (typeof patch.name === 'string') item.name = patch.name;
    if (typeof patch.carried === 'boolean') {
      item.carried = patch.carried;
      if (!item.carried) {
        item.active = false;
      }
    }
    if (typeof patch.active === 'boolean') {
      item.active = patch.active;
      if (item.active) {
        item.carried = true;
      }
    }
    if (patch.column && patch.column !== item.column) {
      const targetCol = getFlavorsByColumn(patch.column, 'all');
      const maxOrder = targetCol.reduce((acc, f) => Math.max(acc, f.order), -1);
      item.column = patch.column;
      item.order = maxOrder + 1;
    }
    persistAndBroadcast();
  }

  function moveFlavorInColumn(id: string, direction: 'up' | 'down') {
    const item = flavors.value.find((f) => f.id === id);
    if (!item) return;
    const colItems = getFlavorsByColumn(item.column, 'all');
    const idx = colItems.findIndex((f) => f.id === id);
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || targetIdx < 0 || targetIdx >= colItems.length) return;

    const swapped = colItems[targetIdx];
    const tempOrder = item.order;
    item.order = swapped.order;
    swapped.order = tempOrder;

    // Normalizar órdenes
    getFlavorsByColumn(item.column, 'all').forEach((f, i) => {
      f.order = i;
    });
    persistAndBroadcast();
  }

  function deleteFlavor(id: string) {
    flavors.value = flavors.value.filter((f) => f.id !== id);
    persistAndBroadcast();
  }

  /** Repone o pausa el stock ("Tenemos") solo de los sabores que actualmente "Traemos" */
  function setAllFlavorsActive(active: boolean) {
    flavors.value.forEach((f) => {
      if (f.carried) {
        f.active = active;
      }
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

  function addCategoryItem(categoryId: string, label: string, price: number, subtitle = '') {
    const cat = priceCategories.value.find((c) => c.id === categoryId);
    const trimmed = label.trim();
    if (!cat || !trimmed) return;
    cat.items.push({
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: trimmed,
      subtitle: subtitle.trim() || undefined,
      price: Math.max(0, Math.round(price)),
      active: true,
    });
    persistAndBroadcast();
  }

  function deleteCategoryItem(categoryId: string, itemId: string) {
    const cat = priceCategories.value.find((c) => c.id === categoryId);
    if (!cat) return;
    cat.items = cat.items.filter((i) => i.id !== itemId);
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

    priceCategories.value.forEach((cat) => {
      cat.items.forEach((item) => {
        if (!item.posProductoId) return;
        const prod = pos.productos.find((p) => p.id === item.posProductoId);
        if (prod && prod.precio !== item.price) {
          item.price = prod.precio;
          updated++;
        }
      });
    });

    if (updated > 0) {
      persistAndBroadcast();
    }
    return updated;
  }

  // Acciones de Multimedia / Playlist (Nube + Caché local)
  async function addMediaFile(
    source: File | PreparedCloudMedia,
    durationSec = 8,
    onProgress?: (pct: number) => void
  ): Promise<MediaPlaylistItem> {
    const mimeType = source instanceof File ? inferMediaMimeType(source) : source.mimeType;
    const isVideo = mimeType.startsWith('video/');
    const isImage = mimeType.startsWith('image/');
    if (!isVideo && !isImage) {
      throw new Error('Formato no soportado. Subí videos (.mp4, .webm, .mov) o imágenes (.jpg, .png, .webp).');
    }

    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const blobKey = `blob-${id}`;

    // Subir a la nube (Firestore) + cachear localmente en IndexedDB
    const uploaded = await uploadCloudMedia(id, source, onProgress);

    const maxOrder = playlist.value.reduce((acc, item) => Math.max(acc, item.order), -1);
    const newItem: MediaPlaylistItem = {
      id,
      type: isVideo ? 'video' : 'image',
      title: source.name.replace(/\.[^.]+$/, ''),
      active: true,
      durationSec: Math.max(2, Math.round(durationSec)),
      order: maxOrder + 1,
      mediaBlobKey: blobKey,
      cloudMediaId: id,
      mimeType: uploaded.mimeType,
      fileSizeBytes: uploaded.sizeBytes,
    };

    playlist.value.push(newItem);
    persistAndBroadcast(true, true);
    return newItem;
  }

  function addRemoteMediaUrl(
    url: string,
    type: 'video' | 'image',
    title: string,
    durationSec = 8
  ) {
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    const maxOrder = playlist.value.reduce((acc, item) => Math.max(acc, item.order), -1);
    playlist.value.push({
      id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      title: title.trim() || (type === 'video' ? 'Video promocional (URL)' : 'Flyer promocional (URL)'),
      active: true,
      durationSec: Math.max(2, Math.round(durationSec)),
      order: maxOrder + 1,
      remoteUrl: cleanUrl,
    });
    persistAndBroadcast(true, true);
  }

  function addNativeSlide(title: string, tag: string, subtitle: string, cta: string) {
    const maxOrder = playlist.value.reduce((acc, item) => Math.max(acc, item.order), -1);
    playlist.value.push({
      id: `native-${Date.now()}`,
      type: 'native',
      title: title.trim() || "Placa Kopito's",
      active: true,
      durationSec: 8,
      order: maxOrder + 1,
      nativeSlide: {
        tag: tag.trim() || "ESPECIAL KOPITO'S",
        title: title.trim() || 'Helado Artesanal Todos los Días',
        subtitle: subtitle.trim() || 'Elaborado con ingredientes seleccionados',
        cta: cta.trim() || '¡PROBALOS!',
        theme: 'light',
        icon: 'star',
      },
    });
    persistAndBroadcast(true, true);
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
    if (target?.cloudMediaId) {
      await deleteCloudMedia(target.cloudMediaId);
    }
    playlist.value = playlist.value.filter((i) => i.id !== id);
    playlist.value
      .sort((a, b) => a.order - b.order)
      .forEach((item, idx) => {
        item.order = idx;
      });
    persistAndBroadcast(true, true);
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
    priceCategories,
    playlist,
    settings,
    lastUpdatedAt,
    mediaVersion,
    cloudStatus,
    cloudErrorMessage,
    cloudInitialized,
    carriedFlavorsCount,
    activeFlavorsCount,
    outOfStockFlavorsCount,
    notCarriedFlavorsCount,
    activeWeightPrices,
    activeLeftCategories,
    activeRightCategories,
    activePlaylist,
    getFlavorsByColumn,
    toggleFlavor,
    toggleFlavorCarried,
    addFlavor,
    updateFlavor,
    moveFlavorInColumn,
    deleteFlavor,
    setAllFlavorsActive,
    updateColumnTitle,
    saveChanges,
    addWeightPrice,
    deleteWeightPrice,
    addCategoryItem,
    deleteCategoryItem,
    syncPricesFromPos,
    addMediaFile,
    addRemoteMediaUrl,
    addNativeSlide,
    removePlaylistItem,
    movePlaylistItem,
    exportConfigJson,
    importConfigJson,
    resetToDefaults,
    pushToCloudNow,
  };
});
