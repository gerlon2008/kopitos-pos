export type BgIntensity = 'suave' | 'medio' | 'intenso' | 'estatico';
export type SeasonalTheme =
  | 'ninguno'
  | 'navidad'
  | 'anio_nuevo'
  | 'san_valentin'
  | 'halloween'
  | 'primavera';
export type LogoColorMode = 'original' | 'white' | 'pink';
export type OutOfStockMode = 'hide' | 'dim';
export type ColumnNumber = 1 | 2 | 3;

export interface CustomLogoConfig {
  dataUrl: string | null;
  fileName?: string;
  colorMode: LogoColorMode;
  scale: number;
}

export interface FlavorItem {
  id: string;
  name: string;
  column: ColumnNumber;
  /** Si el sabor forma parte de la carta habitual que traemos ("Traemos"). Si es false, no aparece en TV 1. */
  carried: boolean;
  /** Si actualmente hay stock disponible ("Tenemos"). Cuando carried es true y active es false, se muestra tachado suave. */
  active: boolean;
  order: number;
  /** Referencia opcional para futura vinculación con stock de latas del POS */
  posGustoId?: string;
}

export interface ColumnConfig {
  column: ColumnNumber;
  title: string;
  accent: 'pink' | 'white';
}

export interface PriceWeightItem {
  id: string;
  label: string;
  subtitle: string;
  price: number;
  badge?: string;
  accent: 'pink-solid' | 'white-outline' | 'pink-outline';
  active: boolean;
  /** Referencia opcional al producto del POS (ej: 'p-1', 'p-2', 'p-3') */
  posProductoId?: string;
}

export interface PriceStepItem {
  id: string;
  label: string;
  subtitle?: string;
  price: number;
  active: boolean;
  /** Referencia opcional al producto del POS */
  posProductoId?: string;
}

export interface PriceCategory {
  id: string;
  title: string;
  /** 'left' = debajo de Potes por Peso | 'right' = columna central de categorías */
  placement: 'left' | 'right';
  active: boolean;
  items: PriceStepItem[];
}

export interface FeaturedPromo {
  active: boolean;
  tag: string;
  title: string;
  subtitle: string;
  priceText: string;
  cta: string;
}

export interface NativePromoSlide {
  tag: string;
  title: string;
  subtitle: string;
  highlight?: string;
  cta: string;
  theme: 'light' | 'emerald' | 'pink';
  icon: 'cup' | 'promo' | 'star';
}

export interface MediaPlaylistItem {
  id: string;
  type: 'video' | 'image' | 'native';
  title: string;
  active: boolean;
  /** Duración en segundos para imágenes o placas nativas (los videos avanzan al finalizar) */
  durationSec: number;
  order: number;
  /** Clave local de caché en IndexedDB */
  mediaBlobKey?: string;
  /** ID del archivo guardado en la nube (Firestore signage_media) */
  cloudMediaId?: string;
  /** URL pública directa (si el usuario pegó un link de imagen/video o Firebase Storage) */
  remoteUrl?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  /** Configuración de placa nativa (cuando type === 'native') */
  nativeSlide?: NativePromoSlide;
  /** Si es true, toma el contenido dinámicamente de settings.featuredPromo */
  useFeaturedPromo?: boolean;
}

export interface SignageSettings {
  bgIntensity: BgIntensity;
  seasonalTheme: SeasonalTheme;
  seasonalSnowAccumulation: boolean;
  showHolidayLogoAccent: boolean;
  customLogo: CustomLogoConfig;
  adminPin: string;
  adminPinEnabled: boolean;
  outOfStockMode: OutOfStockMode;
  showColumnHeaders: boolean;
  showPinkDots: boolean;
  monitor1Footer: string;
  monitor2PaymentMethods: string;
  monitor2FooterBrand: string;
  featuredPromo: FeaturedPromo;
}

export interface SignageStateSnapshot {
  version: number;
  updatedAt: number;
  columns: ColumnConfig[];
  flavors: FlavorItem[];
  weightPrices: PriceWeightItem[];
  stepPrices?: PriceStepItem[];
  priceCategories: PriceCategory[];
  playlist: MediaPlaylistItem[];
  settings: SignageSettings;
}
