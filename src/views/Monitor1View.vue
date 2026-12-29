<script setup lang="ts">
import { computed } from 'vue';
import { useSignageStore } from '@/stores/signage';
import type { ColumnNumber } from '@/types/signage';
import AnimatedBackground from '@/components/signage/AnimatedBackground.vue';
import KopitosLogo from '@/components/signage/KopitosLogo.vue';
import SeasonalEffects from '@/components/signage/SeasonalEffects.vue';

const signage = useSignageStore();

const columnsData = computed(() => {
  const filterMode = signage.settings.outOfStockMode === 'dim' ? 'carried' : 'available';
  return ([1, 2, 3] as ColumnNumber[]).map((colNum) => {
    const config = signage.columns.find((c) => c.column === colNum) || {
      column: colNum,
      title: `COLUMNA ${colNum}`,
      accent: colNum === 2 ? 'white' : 'pink',
    };
    const items = signage.getFlavorsByColumn(colNum, filterMode);
    return {
      ...config,
      items,
    };
  });
});

// Ajuste dinámico según la columna con más sabores para maximizar legibilidad sin scroll
const maxItemsInAnyColumn = computed(() => {
  return Math.max(10, ...columnsData.value.map((c) => c.items.length));
});

const baseFlavorFontSize = computed(() => {
  const count = maxItemsInAnyColumn.value;
  if (count <= 10) return 'min(3.55vw, 6.4vh)';
  if (count <= 11) return 'min(3.3vw, 5.95vh)';
  if (count <= 12) return 'min(3.1vw, 5.55vh)';
  if (count <= 13) return 'min(2.85vw, 5.1vh)';
  if (count <= 15) return 'min(2.5vw, 4.45vh)';
  return 'min(2.2vw, 3.9vh)';
});

// Evita cortes con "..." en nombres muy largos sin achicar el resto de los sabores
function getFlavorFontSize(name: string, isOutOfStock = false): string {
  const len = name.trim().length + (isOutOfStock ? 6 : 0);
  const base = baseFlavorFontSize.value;
  if (len <= 21) return base;
  if (len <= 25) return `calc(${base} * 0.92)`;
  if (len <= 29) return `calc(${base} * 0.85)`;
  if (len <= 33) return `calc(${base} * 0.74)`;
  return `calc(${base} * 0.68)`;
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}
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

    <!-- Contenido principal encima del fondo -->
    <div class="relative z-10 w-full h-full flex flex-col px-[1.2vw] pt-[0.9vh] pb-[0.7vh]">
      <!-- ENCABEZADO compacto para maximizar altura de sabores -->
      <header class="h-[7.6vh] shrink-0 flex items-center justify-between border-b border-white/20 pb-[0.6vh]">
        <div class="flex items-center gap-[1.2vw]">
          <KopitosLogo size="monitor" />
          <div class="h-[4vh] w-[2.5px] bg-[#F776D4]/80 rounded-full" />
          <h1
            class="font-signage-ui font-extrabold uppercase tracking-[0.04em] text-white signage-text-shadow leading-none"
            style="font-size: min(2.45vw, 4.35vh);"
          >
            NUESTROS SABORES
          </h1>
        </div>

        <!-- Contador de gustos activos -->
        <div
          class="px-[1.25vw] py-[0.55vh] rounded-full bg-[#F776D4] text-[#05362B] font-extrabold uppercase tracking-wider shadow-lg shrink-0"
          style="font-size: min(1.2vw, 2.1vh);"
        >
          {{ signage.activeFlavorsCount }} GUSTOS
        </div>
      </header>

      <!-- GRILLA PRINCIPAL DE 3 COLUMNAS (~89% altura) -->
      <section class="flex-1 min-h-0 grid grid-cols-3 gap-[0.9vw] pt-[0.8vh] pb-[0.5vh]">
        <div
          v-for="col in columnsData"
          :key="col.column"
          class="flex flex-col min-h-0 min-w-0 overflow-hidden rounded-2xl border border-white/20 px-[0.9vw] py-[0.6vh] bg-black/[0.06]"
        >
          <!-- Encabezado opcional de columna -->
          <div
            v-if="signage.settings.showColumnHeaders"
            class="shrink-0 pb-[0.45vh] mb-[0.2vh] text-center border-b-2"
            :class="col.accent === 'pink' ? 'border-[#F776D4]/85' : 'border-white/55'"
          >
            <h2
              class="font-signage-ui font-extrabold uppercase tracking-[0.08em] leading-none"
              :class="col.accent === 'pink' ? 'text-[#F776D4]' : 'text-white/95'"
              style="font-size: min(1.22vw, 2.15vh);"
            >
              {{ col.title }}
            </h2>
          </div>

          <!-- Filas de sabores optimizadas para lectura a distancia -->
          <ul
            class="flex-1 min-h-0 min-w-0 grid"
            :style="{
              gridTemplateRows: `repeat(${Math.max(col.items.length, 1)}, minmax(0, 1fr))`,
            }"
          >
            <li
              v-for="(flavor, idx) in col.items"
              :key="flavor.id"
              class="flex items-center justify-between gap-1.5 min-h-0 min-w-0 overflow-hidden"
              :class="idx < col.items.length - 1 ? 'border-b border-white/[0.14]' : ''"
            >
              <div
                class="flex items-center gap-[0.45vw] min-w-0 transition-opacity duration-300"
                :class="!flavor.active ? 'opacity-45' : ''"
              >
                <span
                  v-if="signage.settings.showPinkDots"
                  class="shrink-0 rounded-full"
                  :class="flavor.active ? 'bg-[#F776D4] shadow-[0_0_8px_rgba(247,118,212,0.75)]' : 'bg-white/35'"
                  style="width: min(0.5vw, 0.88vh); height: min(0.5vw, 0.88vh);"
                />
                <span
                  class="font-signage-flavor font-extrabold signage-text-shadow leading-none truncate tracking-[-0.01em]"
                  :class="
                    !flavor.active
                      ? 'text-white/85 line-through decoration-white/75 decoration-[2px]'
                      : 'text-white'
                  "
                  :style="{
                    fontSize: getFlavorFontSize(flavor.name, !flavor.active),
                    wordSpacing: '-0.05em',
                  }"
                >
                  {{ flavor.name }}
                </span>
              </div>

              <span
                v-if="!flavor.active"
                class="shrink-0 uppercase font-bold tracking-wider px-[0.45vw] py-[0.18vh] rounded-md bg-black/25 border border-white/15 text-white/65"
                style="font-size: min(0.7vw, 1.2vh);"
              >
                Sin stock
              </span>
            </li>
          </ul>
        </div>
      </section>

      <!-- PIE SUTIL -->
      <footer class="h-[2.6vh] shrink-0 flex items-center justify-between text-white/90 signage-text-shadow">
        <span class="font-bold" style="font-size: min(1.04vw, 1.82vh);">
          {{ signage.settings.monitor1Footer }}
        </span>
        <span class="font-bold text-[#F776D4]" style="font-size: min(1.04vw, 1.82vh);">
          ★ {{ signage.settings.monitor2FooterBrand }}
        </span>
      </footer>
    </div>
  </main>
</template>
