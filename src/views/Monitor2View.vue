<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useSignageStore } from '@/stores/signage';
import { getMediaBlob } from '@/services/mediaDb';
import AnimatedBackground from '@/components/signage/AnimatedBackground.vue';
import KopitosLogo from '@/components/signage/KopitosLogo.vue';
import NativePromoCard from '@/components/signage/NativePromoCard.vue';
import SeasonalEffects from '@/components/signage/SeasonalEffects.vue';

const signage = useSignageStore();

const currentIndex = ref(0);
const blobUrls = ref<Record<string, string>>({});
let slideTimer: ReturnType<typeof setTimeout> | null = null;

const activeSlides = computed(() => signage.activePlaylist);

// Escala inteligente para que las letras se vean enormes y nunca haya scroll aunque se agreguen muchos precios
const weightCount = computed(() => Math.max(1, signage.activeWeightPrices.length));
const stepCount = computed(() => Math.max(1, signage.activeStepPrices.length));

const weightPriceFontSize = computed(() => {
  if (weightCount.value <= 3 && stepCount.value <= 4) return 'min(4.85vw, 8.6vh)';
  if (weightCount.value <= 4 && stepCount.value <= 6) return 'min(4.1vw, 7.1vh)';
  return 'min(3.5vw, 5.9vh)';
});

const weightLabelFontSize = computed(() => {
  if (weightCount.value <= 3 && stepCount.value <= 4) return 'min(2.35vw, 4.15vh)';
  if (weightCount.value <= 4 && stepCount.value <= 6) return 'min(2.0vw, 3.5vh)';
  return 'min(1.75vw, 3.0vh)';
});

const weightSubFontSize = computed(() => {
  if (weightCount.value <= 3 && stepCount.value <= 4) return 'min(1.42vw, 2.5vh)';
  return 'min(1.22vw, 2.1vh)';
});

const stepLabelFontSize = computed(() => {
  if (stepCount.value <= 4) return 'min(1.85vw, 3.25vh)';
  if (stepCount.value <= 6) return 'min(1.58vw, 2.75vh)';
  return 'min(1.38vw, 2.35vh)';
});

const stepPriceFontSize = computed(() => {
  if (stepCount.value <= 4) return 'min(2.15vw, 3.75vh)';
  if (stepCount.value <= 6) return 'min(1.82vw, 3.15vh)';
  return 'min(1.58vw, 2.65vh)';
});

const currentSlide = computed(() => {
  if (activeSlides.value.length === 0) return null;
  const safeIndex = currentIndex.value % activeSlides.value.length;
  return activeSlides.value[safeIndex];
});

function formatPrice(val: number): string {
  return '$' + Math.round(val || 0).toLocaleString('es-AR');
}

function revokeAllBlobUrls() {
  Object.values(blobUrls.value).forEach((url) => {
    URL.revokeObjectURL(url);
  });
  blobUrls.value = {};
}

async function hydrateMediaUrls() {
  const neededKeys = new Set<string>();
  for (const item of activeSlides.value) {
    if ((item.type === 'video' || item.type === 'image') && item.mediaBlobKey) {
      neededKeys.add(item.mediaBlobKey);
    }
  }

  // Revocar URLs que ya no se necesitan
  for (const key of Object.keys(blobUrls.value)) {
    if (!neededKeys.has(key)) {
      URL.revokeObjectURL(blobUrls.value[key]);
      delete blobUrls.value[key];
    }
  }

  // Cargar las faltantes desde IndexedDB
  for (const key of neededKeys) {
    if (!blobUrls.value[key]) {
      try {
        const blob = await getMediaBlob(key);
        if (blob) {
          blobUrls.value[key] = URL.createObjectURL(blob);
        }
      } catch (err) {
        console.warn('Error cargando archivo multimedia desde IndexedDB:', key, err);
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

  // Si hay un solo video, deja que haga loop nativo
  if (slide.type === 'video') {
    // Si el blob de video no existe aún, avanza después de 4s para no congelar la pantalla
    if (slide.mediaBlobKey && !blobUrls.value[slide.mediaBlobKey]) {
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
    <div class="relative z-10 w-full h-full flex flex-col px-[2vw] pt-[1.3vh] pb-[1vh]">
      <!-- ENCABEZADO -->
      <header class="h-[7.5vh] shrink-0 flex items-center justify-between pb-[0.6vh]">
        <div class="flex items-center gap-[0.9vw]">
          <span
            class="rounded-full bg-[#F776D4] shadow-[0_0_12px_rgba(247,118,212,0.85)]"
            style="width: min(1.05vw, 1.85vh); height: min(1.05vw, 1.85vh);"
          />
          <h1
            class="font-signage-ui font-extrabold uppercase tracking-[0.04em] text-white signage-text-shadow leading-none"
            style="font-size: min(2.45vw, 4.35vh);"
          >
            PRECIOS <span class="text-[#F776D4]">Y PROMOS</span>
          </h1>
        </div>

        <KopitosLogo size="sm" />
      </header>

      <!-- CUERPO DIVIDIDO EN 2 BLOQUES: 46% PRECIOS | 54% MULTIMEDIA -->
      <section class="flex-1 min-h-0 flex gap-[1.6vw] pt-[0.5vh] pb-[0.8vh]">
        <!-- BLOQUE IZQUIERDO (46% ANCHO): PRECIOS GRANDES Y LEGIBLES -->
        <div class="w-[46%] h-full flex flex-col gap-[1.3vh] min-h-0">
          <!-- POTES POR PESO -->
          <div class="flex-1 min-h-0 rounded-3xl border-2 border-[#F776D4]/80 bg-black/[0.08] px-[1.5vw] py-[1.3vh] flex flex-col">
            <div class="shrink-0 flex items-center justify-between pb-[0.8vh]">
              <span
                class="font-extrabold uppercase tracking-[0.1em] text-[#F776D4]"
                style="font-size: min(1.3vw, 2.3vh);"
              >
                POTES POR PESO
              </span>
              <span class="h-[2px] flex-1 ml-4 bg-[#F776D4]/30 rounded-full" />
            </div>

            <div class="flex-1 min-h-0 flex flex-col justify-between">
              <div
                v-for="(item, idx) in signage.activeWeightPrices"
                :key="item.id"
                class="flex-1 flex items-center justify-between gap-3 py-[0.5vh] min-h-0"
                :class="idx < signage.activeWeightPrices.length - 1 ? 'border-b border-white/20' : ''"
              >
                <!-- Etiqueta y cantidad de sabores -->
                <div class="flex flex-col justify-center gap-[0.5vh] min-w-0">
                  <div class="flex items-center gap-[0.65vw] flex-wrap">
                    <span
                      class="font-signage-ui font-black uppercase tracking-wide rounded-2xl px-[1vw] py-[0.45vh] leading-none"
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
                      class="font-extrabold uppercase tracking-wider text-[#F776D4]"
                      style="font-size: min(1.1vw, 1.95vh);"
                    >
                      {{ item.badge }}
                    </span>
                  </div>

                  <span
                    class="text-white/95 font-bold signage-text-shadow leading-tight"
                    :style="{ fontSize: weightSubFontSize }"
                  >
                    {{ item.subtitle }}
                  </span>
                </div>

                <!-- Precio gigante -->
                <div
                  class="font-signage-brand font-bold text-white signage-price-shadow animate-price-glow leading-none tracking-tight tabular-nums text-right shrink-0"
                  :style="{ fontSize: weightPriceFontSize }"
                >
                  {{ formatPrice(item.price) }}
                </div>
              </div>
            </div>
          </div>

          <!-- BLOQUE INFERIOR: AL PASO / MÁS PRODUCTOS -->
          <div class="shrink-0 max-h-[46%] rounded-3xl border border-white/25 bg-black/[0.08] px-[1.5vw] py-[1.2vh] flex flex-col overflow-hidden">
            <div class="shrink-0 flex items-center justify-between pb-[0.6vh]">
              <span
                class="font-extrabold uppercase tracking-[0.1em] text-[#F776D4]"
                style="font-size: min(1.22vw, 2.15vh);"
              >
                AL PASO Y ESPECIALES
              </span>
              <span class="h-[1px] flex-1 ml-4 bg-white/15" />
            </div>

            <div class="flex-1 min-h-0 flex flex-col justify-between">
              <div
                v-for="(step, idx) in signage.activeStepPrices"
                :key="step.id"
                class="flex items-center justify-between py-[0.48vh] gap-3"
                :class="idx < signage.activeStepPrices.length - 1 ? 'border-b border-white/[0.15]' : ''"
              >
                <span
                  class="font-signage-ui font-extrabold text-white signage-text-shadow leading-tight truncate"
                  :style="{ fontSize: stepLabelFontSize }"
                >
                  {{ step.label }}
                </span>
                <span
                  class="font-signage-brand font-bold text-white signage-text-shadow leading-none tabular-nums shrink-0"
                  :style="{ fontSize: stepPriceFontSize }"
                >
                  {{ formatPrice(step.price) }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- BLOQUE DERECHO (54% ANCHO): ZONA MULTIMEDIA / VIDEOS / PROMOS -->
        <div class="w-[54%] h-full relative rounded-3xl border-[3px] border-[#F776D4] overflow-hidden shadow-[0_18px_45px_rgba(3,28,22,0.45)] bg-[#05362B]">
          <Transition name="slide-fade" mode="out-in">
            <div
              v-if="currentSlide"
              :key="currentSlide.id"
              class="w-full h-full relative"
            >
              <!-- 1. VIDEO PROMOCIONAL -->
              <video
                v-if="currentSlide.type === 'video' && currentSlide.mediaBlobKey && blobUrls[currentSlide.mediaBlobKey]"
                :src="blobUrls[currentSlide.mediaBlobKey]"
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
                v-else-if="currentSlide.type === 'image' && currentSlide.mediaBlobKey && blobUrls[currentSlide.mediaBlobKey]"
                :src="blobUrls[currentSlide.mediaBlobKey]"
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

          <!-- Indicador discreto de progreso / slides si hay más de 1 -->
          <div
            v-if="activeSlides.length > 1"
            class="absolute bottom-[1.8vh] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/30 backdrop-blur-sm"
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
      <footer class="h-[3.2vh] shrink-0 flex items-center justify-between text-white/85 signage-text-shadow">
        <span class="font-semibold" style="font-size: min(0.95vw, 1.68vh);">
          {{ signage.settings.monitor2PaymentMethods }}
        </span>
        <span class="font-semibold text-[#F776D4]" style="font-size: min(0.95vw, 1.68vh);">
          ★ {{ signage.settings.monitor2FooterBrand }}
        </span>
      </footer>
    </div>
  </main>
</template>
