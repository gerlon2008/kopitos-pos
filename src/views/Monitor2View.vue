<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useSignageStore } from '@/stores/signage';
import { resolveCloudMediaBlob } from '@/services/signageCloud';
import type { MediaPlaylistItem, PriceCategory } from '@/types/signage';
import AnimatedBackground from '@/components/signage/AnimatedBackground.vue';
import KopitosLogo from '@/components/signage/KopitosLogo.vue';
import NativePromoCard from '@/components/signage/NativePromoCard.vue';
import SeasonalEffects from '@/components/signage/SeasonalEffects.vue';

const signage = useSignageStore();

const currentIndex = ref(0);
const blobUrls = ref<Record<string, string>>({});
let slideTimer: ReturnType<typeof setTimeout> | null = null;

const activeSlides = computed(() => signage.activePlaylist);

// Todas las categorías activas con al menos 1 producto visible
const allActiveCategories = computed<PriceCategory[]>(() =>
  signage.priceCategories
    .filter((c) => c.active)
    .map((c) => ({ ...c, items: c.items.filter((i) => i.active) }))
    .filter((c) => c.items.length > 0)
);

function isBochasCategory(cat: PriceCategory): boolean {
  return cat.id === 'cat-bochas' || /bocha|cucurucho|vasito/i.test(cat.title);
}

// Destacar Cucurucho / Vasito (bochas) arriba de todo porque es lo que más llevan
const bochasCategory = computed<PriceCategory | null>(
  () => allActiveCategories.value.find((c) => isBochasCategory(c)) || null
);

const otherActiveCategories = computed<PriceCategory[]>(() =>
  allActiveCategories.value.filter((c) => c.id !== bochasCategory.value?.id)
);

const totalExtraItems = computed(() =>
  allActiveCategories.value.reduce((acc, c) => acc + c.items.length, 0)
);

// Peso visual aproximado de cada bloque para repartir columnas de forma equilibrada
function categoryVisualWeight(cat: PriceCategory): number {
  const subtitleBonus = cat.items.filter((i) => Boolean(i.subtitle)).length * 0.45;
  return cat.items.length + 1.15 + subtitleBonus;
}

const bochasVisualWeight = computed(() => {
  const cat = bochasCategory.value;
  if (!cat) return 0;
  const subtitleBonus = cat.items.filter((i) => Boolean(i.subtitle)).length * 0.45;
  return cat.items.length * 1.65 + 1.15 + subtitleBonus;
});

const potesVisualWeight = computed(() =>
  Math.max(0, signage.activeWeightPrices.length) * 1.65 +
  (signage.activeWeightPrices.length > 0 ? 1.05 : 0)
);

/**
 * Auto-ordenamiento inteligente:
 * - Si hay 6 ítems extra o menos (ej. Bochas + Malteada + Copa + Baño de chocolate),
 *   apila TODO prolijo en 1 sola columna (46%) y agranda la zona de videos/promos (54%).
 * - Si hay más de 6 ítems extra, reparte automáticamente las categorías restantes en 2 columnas
 *   minimizando la diferencia de altura para que nunca quede un hueco vacío.
 */
const layoutColumns = computed(() => {
  const cats = otherActiveCategories.value;
  if (cats.length === 0) {
    return { twoColumns: false, colA: [] as PriceCategory[], colB: [] as PriceCategory[] };
  }

  const heroWeight = bochasVisualWeight.value + potesVisualWeight.value;
  const singleColumnTotalWeight =
    heroWeight + cats.reduce((acc, c) => acc + categoryVisualWeight(c), 0);

  if (totalExtraItems.value <= 6 && singleColumnTotalWeight <= 21.5) {
    return { twoColumns: false, colA: cats, colB: [] as PriceCategory[] };
  }

  // Buscar el punto de corte k (respetando el orden) que deje ambas columnas lo más parejas posible
  let bestK = 0;
  let bestDiff = Number.POSITIVE_INFINITY;

  for (let k = 0; k < cats.length; k++) {
    const leftCats = cats.slice(0, k);
    const rightCats = cats.slice(k);
    if (rightCats.length === 0) continue;

    const leftWeight =
      heroWeight + leftCats.reduce((acc, c) => acc + categoryVisualWeight(c), 0);
    const rightWeight = rightCats.reduce((acc, c) => acc + categoryVisualWeight(c), 0);
    const diff = Math.abs(leftWeight - rightWeight);

    if (diff < bestDiff) {
      bestDiff = diff;
      bestK = k;
    }
  }

  return {
    twoColumns: true,
    colA: cats.slice(0, bestK),
    colB: cats.slice(bestK),
  };
});

const hasTwoColumns = computed(() => layoutColumns.value.twoColumns);

const colAItemsCount = computed(() =>
  layoutColumns.value.colA.reduce((acc, c) => acc + c.items.length, 0)
);

const colBItemsCount = computed(() =>
  layoutColumns.value.colB.reduce((acc, c) => acc + c.items.length, 0)
);

// Tipografía destacada para Bochas (arriba, protagonista)
const bochasLabelFontSize = computed(() => {
  if (!hasTwoColumns.value) {
    return colAItemsCount.value <= 3 ? 'min(2.85vw, 5.0vh)' : 'min(2.45vw, 4.3vh)';
  }
  return colAItemsCount.value <= 2 ? 'min(2.35vw, 4.15vh)' : 'min(2.05vw, 3.6vh)';
});

const bochasPriceFontSize = computed(() => {
  if (!hasTwoColumns.value) {
    return colAItemsCount.value <= 3 ? 'min(3.45vw, 6.1vh)' : 'min(2.95vw, 5.2vh)';
  }
  return colAItemsCount.value <= 2 ? 'min(2.85vw, 5.0vh)' : 'min(2.5vw, 4.4vh)';
});

// Tipografía adaptable según densidad de cada columna
const weightPriceFontSize = computed(() => {
  if (!hasTwoColumns.value) {
    return colAItemsCount.value <= 3 ? 'min(3.55vw, 6.25vh)' : 'min(3.15vw, 5.55vh)';
  }
  return colAItemsCount.value <= 2 ? 'min(3.05vw, 5.35vh)' : 'min(2.75vw, 4.85vh)';
});

const weightLabelFontSize = computed(() => {
  if (!hasTwoColumns.value) {
    return colAItemsCount.value <= 3 ? 'min(1.85vw, 3.25vh)' : 'min(1.7vw, 3.0vh)';
  }
  return 'min(1.65vw, 2.9vh)';
});

const colAItemFontSize = computed(() => {
  if (!hasTwoColumns.value) {
    return colAItemsCount.value <= 3 ? 'min(2.05vw, 3.6vh)' : 'min(1.85vw, 3.25vh)';
  }
  return colAItemsCount.value <= 2 ? 'min(1.95vw, 3.45vh)' : 'min(1.75vw, 3.08vh)';
});

const colBItemFontSize = computed(() => {
  if (colBItemsCount.value <= 7) return 'min(2.25vw, 3.95vh)';
  if (colBItemsCount.value <= 11) return 'min(2.02vw, 3.55vh)';
  if (colBItemsCount.value <= 15) return 'min(1.85vw, 3.28vh)';
  return 'min(1.62vw, 2.85vh)';
});

const colBPriceFontSize = computed(() => {
  if (colBItemsCount.value <= 7) return 'min(2.15vw, 3.75vh)';
  if (colBItemsCount.value <= 11) return 'min(1.92vw, 3.38vh)';
  if (colBItemsCount.value <= 15) return 'min(1.74vw, 3.08vh)';
  return 'min(1.52vw, 2.68vh)';
});

const currentSlide = computed(() => {
  if (activeSlides.value.length === 0) return null;
  const safeIndex = currentIndex.value % activeSlides.value.length;
  return activeSlides.value[safeIndex];
});

function formatPrice(val: number): string {
  return '$' + Math.round(val || 0).toLocaleString('es-AR');
}

function getSlideMediaSrc(slide: MediaPlaylistItem): string | null {
  if (slide.remoteUrl) return slide.remoteUrl;
  const key = slide.mediaBlobKey || (slide.cloudMediaId ? `blob-${slide.cloudMediaId}` : '');
  return key ? blobUrls.value[key] || null : null;
}

function revokeAllBlobUrls() {
  Object.values(blobUrls.value).forEach((url) => {
    URL.revokeObjectURL(url);
  });
  blobUrls.value = {};
}

async function hydrateMediaUrls() {
  const needed = new Map<string, { cloudMediaId?: string; localBlobKey?: string }>();
  for (const item of activeSlides.value) {
    if ((item.type === 'video' || item.type === 'image') && !item.remoteUrl) {
      const key = item.mediaBlobKey || (item.cloudMediaId ? `blob-${item.cloudMediaId}` : '');
      if (key) {
        needed.set(key, { cloudMediaId: item.cloudMediaId, localBlobKey: item.mediaBlobKey });
      }
    }
  }

  for (const key of Object.keys(blobUrls.value)) {
    if (!needed.has(key)) {
      URL.revokeObjectURL(blobUrls.value[key]);
      delete blobUrls.value[key];
    }
  }

  for (const [key, refInfo] of needed.entries()) {
    if (!blobUrls.value[key]) {
      try {
        const blob = await resolveCloudMediaBlob(refInfo.cloudMediaId, refInfo.localBlobKey);
        if (blob) {
          blobUrls.value[key] = URL.createObjectURL(blob);
        }
      } catch (err) {
        console.warn('Error cargando archivo multimedia:', key, err);
      }
    }
  }
}

function clearSlideTimer() {
  if (slideTimer) {
    clearTimeout(slideTimer);
    slideTimer = null;
  }
}

function nextSlide() {
  if (activeSlides.value.length <= 1) return;
  currentIndex.value = (currentIndex.value + 1) % activeSlides.value.length;
}

function scheduleCurrentSlide() {
  clearSlideTimer();
  const slide = currentSlide.value;
  if (!slide) return;

  if (slide.type === 'video') {
    if (!getSlideMediaSrc(slide)) {
      slideTimer = setTimeout(nextSlide, 4000);
    }
    return;
  }

  if (activeSlides.value.length > 1) {
    const durationMs = Math.max(2, slide.durationSec || 8) * 1000;
    slideTimer = setTimeout(nextSlide, durationMs);
  }
}

function handleVideoEnded() {
  if (activeSlides.value.length > 1) {
    nextSlide();
  }
}

function handleVideoError() {
  if (activeSlides.value.length > 1) {
    slideTimer = setTimeout(nextSlide, 2000);
  }
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

watch(
  () => [signage.mediaVersion, activeSlides.value.length],
  async () => {
    if (currentIndex.value >= activeSlides.value.length) {
      currentIndex.value = 0;
    }
    await hydrateMediaUrls();
    scheduleCurrentSlide();
  }
);

watch(currentSlide, () => {
  scheduleCurrentSlide();
});

onMounted(async () => {
  await hydrateMediaUrls();
  scheduleCurrentSlide();
});

onUnmounted(() => {
  clearSlideTimer();
  revokeAllBlobUrls();
});
</script>

<template>
  <main
    @dblclick="toggleFullscreen"
    class="relative w-screen h-screen overflow-hidden select-none text-white flex flex-col font-signage-ui"
    title="Doble clic para pantalla completa"
  >
    <!-- Fondo verde esmeralda con manchas orgánicas GPU 60 FPS -->
    <AnimatedBackground :intensity="signage.settings.bgIntensity" />

    <!-- Animación decorativa de temporada / eventos especiales -->
    <SeasonalEffects
      :theme="signage.settings.seasonalTheme"
      :snow-accumulation="signage.settings.seasonalSnowAccumulation"
    />

    <!-- Contenido principal -->
    <div class="relative z-10 w-full h-full flex flex-col px-[1.8vw] pt-[1.2vh] pb-[0.9vh]">
      <!-- ENCABEZADO -->
      <header class="h-[7.2vh] shrink-0 flex items-center justify-between pb-[0.5vh]">
        <div class="flex items-center gap-[0.8vw]">
          <span
            class="rounded-full bg-[#F776D4] shadow-[0_0_12px_rgba(247,118,212,0.85)]"
            style="width: min(1vw, 1.75vh); height: min(1vw, 1.75vh);"
          />
          <h1
            class="font-signage-ui font-extrabold uppercase tracking-[0.04em] text-white signage-text-shadow leading-none"
            style="font-size: min(2.35vw, 4.15vh);"
          >
            PRECIOS <span class="text-[#F776D4]">Y PROMOS</span>
          </h1>
        </div>

        <KopitosLogo size="sm" />
      </header>

      <!-- CUERPO AUTO-BALANCEADO: 1 columna (46% precios / 54% media) o 2 columnas (62% precios / 38% media) -->
      <section class="flex-1 min-h-0 flex gap-[1.3vw] pt-[0.4vh] pb-[0.7vh]">
        <!-- ZONA DE PRECIOS -->
        <div
          :class="[
            'h-full min-h-0 flex gap-[1.1vw]',
            hasTwoColumns ? 'w-[62%]' : 'w-[46%]',
          ]"
        >
          <!-- COLUMNA A: BOCHAS (arriba destacado) + POTES POR PESO + categorías asignadas automáticamente -->
          <div
            :class="[
              'h-full min-h-0 flex flex-col gap-[0.9vh]',
              hasTwoColumns ? 'w-[51%]' : 'w-full',
            ]"
          >
            <!-- CUCURUCHO / VASITO (BOCHAS) — Protagonista arriba -->
            <div
              v-if="bochasCategory"
              class="min-h-0 rounded-3xl border-2 border-[#F776D4]/90 bg-black/[0.12] px-[1.3vw] py-[0.95vh] flex flex-col"
              :style="{ flex: `${Math.max(bochasVisualWeight, 4)} 1 0%` }"
            >
              <div class="shrink-0 flex items-center justify-between pb-[0.45vh]">
                <span
                  class="font-extrabold uppercase tracking-[0.1em] text-[#F776D4] leading-none"
                  style="font-size: min(1.26vw, 2.22vh);"
                >
                  {{ bochasCategory.title }}
                </span>
                <span class="h-[2px] flex-1 ml-3 bg-[#F776D4]/35 rounded-full" />
              </div>

              <div class="flex-1 min-h-0 flex flex-col justify-between">
                <div
                  v-for="(item, idx) in bochasCategory.items"
                  :key="item.id"
                  class="flex-1 flex items-center justify-between gap-2 py-[0.25vh] min-h-0"
                  :class="idx < bochasCategory.items.length - 1 ? 'border-b border-white/20' : ''"
                >
                  <div class="min-w-0 flex flex-col justify-center">
                    <span
                      class="font-signage-flavor font-extrabold text-white signage-text-shadow leading-none truncate tracking-[0.01em]"
                      :style="{ fontSize: bochasLabelFontSize }"
                    >
                      {{ item.label }}
                    </span>
                    <span
                      v-if="item.subtitle"
                      class="text-white/85 font-semibold leading-tight truncate mt-[0.25vh]"
                      style="font-size: min(1.05vw, 1.85vh);"
                    >
                      {{ item.subtitle }}
                    </span>
                  </div>

                  <div
                    class="font-signage-brand font-bold text-white signage-price-shadow animate-price-glow leading-none tracking-tight tabular-nums text-right shrink-0"
                    :style="{ fontSize: bochasPriceFontSize }"
                  >
                    {{ formatPrice(item.price) }}
                  </div>
                </div>
              </div>
            </div>

            <!-- POTES POR PESO -->
            <div
              v-if="signage.activeWeightPrices.length > 0"
              class="min-h-0 rounded-3xl border-2 border-[#F776D4]/55 bg-black/[0.08] px-[1.3vw] py-[0.9vh] flex flex-col"
              :style="{ flex: `${Math.max(potesVisualWeight, 4)} 1 0%` }"
            >
              <div class="shrink-0 flex items-center justify-between pb-[0.45vh]">
                <span
                  class="font-extrabold uppercase tracking-[0.1em] text-[#F776D4] leading-none"
                  style="font-size: min(1.2vw, 2.1vh);"
                >
                  POTES POR PESO
                </span>
                <span class="h-[2px] flex-1 ml-3 bg-[#F776D4]/25 rounded-full" />
              </div>

              <div class="flex-1 min-h-0 flex flex-col justify-between">
                <div
                  v-for="(item, idx) in signage.activeWeightPrices"
                  :key="item.id"
                  class="flex-1 flex items-center justify-between gap-2 py-[0.25vh] min-h-0"
                  :class="idx < signage.activeWeightPrices.length - 1 ? 'border-b border-white/20' : ''"
                >
                  <div class="flex flex-col justify-center gap-[0.2vh] min-w-0">
                    <div class="flex items-center gap-[0.45vw]">
                      <span
                        class="font-signage-ui font-black uppercase tracking-wide rounded-xl px-[0.75vw] py-[0.2vh] leading-none shrink-0"
                        :class="[
                          item.accent === 'pink-solid' && 'bg-[#F776D4] text-[#05362B] shadow-md',
                          item.accent === 'white-outline' && 'border-2 border-white/90 text-white',
                          item.accent === 'pink-outline' && 'border-2 border-[#F776D4] text-[#F776D4]',
                        ]"
                        :style="{ fontSize: weightLabelFontSize }"
                      >
                        {{ item.label }}
                      </span>

                      <span
                        v-if="item.badge"
                        class="font-extrabold uppercase tracking-wider text-[#F776D4] shrink-0"
                        style="font-size: min(0.95vw, 1.65vh);"
                      >
                        {{ item.badge }}
                      </span>
                    </div>

                    <span
                      class="text-white/90 font-bold signage-text-shadow leading-tight truncate"
                      :style="{ fontSize: hasTwoColumns ? 'min(1.08vw, 1.9vh)' : 'min(1.22vw, 2.15vh)' }"
                    >
                      {{ item.subtitle }}
                    </span>
                  </div>

                  <div
                    class="font-signage-brand font-bold text-white signage-price-shadow animate-price-glow leading-none tracking-tight tabular-nums text-right shrink-0"
                    :style="{ fontSize: weightPriceFontSize }"
                  >
                    {{ formatPrice(item.price) }}
                  </div>
                </div>
              </div>
            </div>

            <!-- CATEGORÍAS EN COLUMNA A -->
            <div
              v-for="cat in layoutColumns.colA"
              :key="cat.id"
              class="rounded-3xl border border-white/25 bg-black/[0.08] px-[1.3vw] py-[0.85vh] flex flex-col min-h-0"
              :style="{ flex: `${categoryVisualWeight(cat)} 1 0%` }"
            >
              <div class="shrink-0 flex items-center justify-between pb-[0.4vh]">
                <span
                  class="font-extrabold uppercase tracking-[0.1em] text-[#F776D4] leading-none"
                  style="font-size: min(1.16vw, 2.02vh);"
                >
                  {{ cat.title }}
                </span>
                <span class="h-[1px] flex-1 ml-3 bg-white/15" />
              </div>

              <div class="flex-1 min-h-0 flex flex-col justify-around">
                <div
                  v-for="(item, idx) in cat.items"
                  :key="item.id"
                  class="flex items-center justify-between gap-2 py-[0.22vh] min-h-0"
                  :class="idx < cat.items.length - 1 ? 'border-b border-white/[0.15]' : ''"
                >
                  <div class="min-w-0 flex flex-col">
                    <span
                      class="font-signage-flavor font-extrabold text-white signage-text-shadow leading-none truncate tracking-[0.015em]"
                      :style="{ fontSize: colAItemFontSize }"
                    >
                      {{ item.label }}
                    </span>
                    <span
                      v-if="item.subtitle"
                      class="text-white/80 font-semibold leading-tight truncate mt-[0.2vh]"
                      style="font-size: min(0.95vw, 1.65vh);"
                    >
                      {{ item.subtitle }}
                    </span>
                  </div>
                  <span
                    class="font-signage-brand font-bold text-white signage-text-shadow leading-none tabular-nums shrink-0"
                    :style="{ fontSize: colAItemFontSize }"
                  >
                    {{ formatPrice(item.price) }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- COLUMNA B: solo aparece automáticamente cuando hay suficientes productos para equilibrar -->
          <div
            v-if="hasTwoColumns"
            class="w-[49%] h-full min-h-0 flex flex-col gap-[0.95vh]"
          >
            <div
              v-for="cat in layoutColumns.colB"
              :key="cat.id"
              class="rounded-2xl border border-white/25 bg-black/[0.08] px-[1.15vw] py-[0.75vh] flex flex-col min-h-0"
              :style="{ flex: `${categoryVisualWeight(cat)} 1 0%` }"
            >
              <div class="shrink-0 flex items-center justify-between pb-[0.35vh]">
                <span
                  class="font-extrabold uppercase tracking-[0.1em] text-[#F776D4] leading-none"
                  style="font-size: min(1.12vw, 1.95vh);"
                >
                  {{ cat.title }}
                </span>
                <span class="h-[1px] flex-1 ml-3 bg-white/15" />
              </div>

              <div class="flex-1 min-h-0 flex flex-col justify-around">
                <div
                  v-for="(item, idx) in cat.items"
                  :key="item.id"
                  class="flex items-center justify-between gap-2 min-h-0 py-[0.15vh]"
                  :class="idx < cat.items.length - 1 ? 'border-b border-white/[0.12]' : ''"
                >
                  <div class="min-w-0 flex flex-col">
                    <span
                      class="font-signage-flavor font-extrabold text-white signage-text-shadow leading-none truncate tracking-[0.015em]"
                      :style="{ fontSize: colBItemFontSize }"
                    >
                      {{ item.label }}
                    </span>
                    <span
                      v-if="item.subtitle"
                      class="text-white/80 font-semibold leading-tight truncate mt-[0.2vh]"
                      style="font-size: min(0.9vw, 1.55vh);"
                    >
                      {{ item.subtitle }}
                    </span>
                  </div>
                  <span
                    class="font-signage-brand font-bold text-white signage-text-shadow leading-none tabular-nums shrink-0"
                    :style="{ fontSize: colBPriceFontSize }"
                  >
                    {{ formatPrice(item.price) }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- BLOQUE DERECHO: ZONA MULTIMEDIA / VIDEOS / FLYERS / PROMOS -->
        <div
          :class="[
            'h-full relative rounded-3xl border-[3px] border-[#F776D4] overflow-hidden shadow-[0_18px_45px_rgba(3,28,22,0.45)] bg-[#05362B] transition-all duration-300',
            hasTwoColumns ? 'w-[38%]' : 'w-[54%]',
          ]"
        >
          <Transition name="slide-fade" mode="out-in">
            <div
              v-if="currentSlide"
              :key="currentSlide.id"
              class="w-full h-full relative"
            >
              <!-- 1. VIDEO PROMOCIONAL -->
              <video
                v-if="currentSlide.type === 'video' && getSlideMediaSrc(currentSlide)"
                :src="getSlideMediaSrc(currentSlide) || undefined"
                autoplay
                muted
                playsinline
                :loop="activeSlides.length === 1"
                @ended="handleVideoEnded"
                @error="handleVideoError"
                class="w-full h-full object-cover"
              />

              <!-- 2. IMAGEN / FLYER PROMOCIONAL -->
              <img
                v-else-if="currentSlide.type === 'image' && getSlideMediaSrc(currentSlide)"
                :src="getSlideMediaSrc(currentSlide) || undefined"
                :alt="currentSlide.title"
                class="w-full h-full object-cover"
              />

              <!-- 3. PLACA DINÁMICA NATIVA KOPITO'S -->
              <NativePromoCard
                v-else
                :slide="currentSlide.nativeSlide"
                :use-featured-promo="currentSlide.useFeaturedPromo"
                :featured-promo="signage.settings.featuredPromo"
              />
            </div>
          </Transition>

          <!-- Indicador discreto de slides -->
          <div
            v-if="activeSlides.length > 1"
            class="absolute bottom-[1.6vh] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/30 backdrop-blur-sm"
          >
            <span
              v-for="(slide, idx) in activeSlides"
              :key="slide.id"
              class="rounded-full transition-all duration-300"
              :class="
                idx === currentIndex % activeSlides.length
                  ? 'w-7 h-2 bg-[#F776D4]'
                  : 'w-2 h-2 bg-white/50'
              "
            />
          </div>
        </div>
      </section>

      <!-- PIE SUTIL -->
      <footer class="h-[2.8vh] shrink-0 flex items-center justify-between text-white/90 signage-text-shadow">
        <span class="font-bold" style="font-size: min(1.02vw, 1.8vh);">
          {{ signage.settings.monitor2PaymentMethods }}
        </span>
        <span class="font-bold text-[#F776D4]" style="font-size: min(1.02vw, 1.8vh);">
          ★ {{ signage.settings.monitor2FooterBrand }}
        </span>
      </footer>
    </div>
  </main>
</template>
