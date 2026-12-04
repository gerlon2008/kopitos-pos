<script setup lang="ts">
import { computed } from 'vue';
import { useSignageStore } from '@/stores/signage';
import type { ColumnNumber } from '@/types/signage';
import AnimatedBackground from '@/components/signage/AnimatedBackground.vue';
import KopitosLogo from '@/components/signage/KopitosLogo.vue';
import SeasonalEffects from '@/components/signage/SeasonalEffects.vue';

const signage = useSignageStore();

const columnsData = computed(() => {
  const includeInactive = signage.settings.outOfStockMode === 'dim';
  return ([1, 2, 3] as ColumnNumber[]).map((colNum) => {
    const config = signage.columns.find((c) => c.column === colNum) || {
      column: colNum,
      title: `COLUMNA ${colNum}`,
      accent: colNum === 2 ? 'white' : 'pink',
    };
    const items = signage.getFlavorsByColumn(colNum, includeInactive);
    return {
      ...config,
      items,
    };
  });
});

// Ajuste dinámico si alguna columna supera los 11 sabores para que nunca haya scroll
const maxItemsInAnyColumn = computed(() => {
  return Math.max(11, ...columnsData.value.map((c) => c.items.length));
});

const flavorFontSize = computed(() => {
  if (maxItemsInAnyColumn.value <= 11) {
    // Letras bien grandes (~52px en 1080p) para lectura instantánea a 2,5 - 3,5m
    return 'min(2.65vw, 4.95vh)';
  }
  if (maxItemsInAnyColumn.value <= 13) {
    return 'min(2.3vw, 4.15vh)';
  }
  return 'min(2.0vw, 3.5vh)';
});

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
    <div class="relative z-10 w-full h-full flex flex-col px-[1.8vw] pt-[1.2vh] pb-[1vh]">
      <!-- ENCABEZADO compacto para maximizar altura de sabores -->
      <header class="h-[9.5vh] shrink-0 flex items-center justify-between border-b border-white/20 pb-[0.8vh]">
        <div class="flex items-center gap-[1.4vw]">
          <KopitosLogo size="monitor" />
          <div class="h-[4.4vh] w-[2.5px] bg-[#F776D4]/80 rounded-full" />
          <h1
            class="font-signage-ui font-extrabold uppercase tracking-[0.04em] text-white signage-text-shadow leading-none"
            style="font-size: min(2.65vw, 4.7vh);"
          >
            NUESTROS SABORES
          </h1>
        </div>

        <!-- Contador de gustos activos -->
        <div
          class="px-[1.35vw] py-[0.65vh] rounded-full bg-[#F776D4] text-[#05362B] font-extrabold uppercase tracking-wider shadow-lg shrink-0"
          style="font-size: min(1.25vw, 2.2vh);"
        >
          {{ signage.activeFlavorsCount }} GUSTOS
        </div>
      </header>

      <!-- GRILLA PRINCIPAL DE 3 COLUMNAS (~87% altura) -->
      <section class="flex-1 min-h-0 grid grid-cols-3 gap-[1.2vw] pt-[1.1vh] pb-[0.8vh]">
        <div
          v-for="col in columnsData"
          :key="col.column"
          class="flex flex-col min-h-0 rounded-2xl border border-white/20 px-[1.2vw] py-[0.8vh] bg-black/[0.06]"
        >
          <!-- Encabezado opcional de columna -->
          <div
            v-if="signage.settings.showColumnHeaders"
            class="shrink-0 pb-[0.6vh] mb-[0.35vh] text-center border-b-2"
            :class="col.accent === 'pink' ? 'border-[#F776D4]/85' : 'border-white/55'"
          >
            <h2
              class="font-signage-ui font-extrabold uppercase tracking-[0.08em] leading-none"
              :class="col.accent === 'pink' ? 'text-[#F776D4]' : 'text-white/95'"
              style="font-size: min(1.28vw, 2.25vh);"
            >
              {{ col.title }}
            </h2>
          </div>

          <!-- Filas de sabores optimizadas para lectura a 2,5 - 3,5m -->
          <ul
            class="flex-1 min-h-0 grid"
            :style="{
              gridTemplateRows: `repeat(${Math.max(col.items.length, 1)}, minmax(0, 1fr))`,
            }"
          >
            <li
              v-for="(flavor, idx) in col.items"
              :key="flavor.id"
              class="flex items-center justify-between gap-2 min-h-0"
              :class="[
                idx < col.items.length - 1 ? 'border-b border-white/[0.14]' : '',
                !flavor.active ? 'opacity-35' : '',
              ]"
            >
              <div class="flex items-center gap-[0.65vw] min-w-0">
                <span
                  v-if="signage.settings.showPinkDots"
                  class="shrink-0 rounded-full"
                  :class="flavor.active ? 'bg-[#F776D4] shadow-[0_0_8px_rgba(247,118,212,0.75)]' : 'bg-white/40'"
                  style="width: min(0.62vw, 1.08vh); height: min(0.62vw, 1.08vh);"
                />
                <span
                  class="font-signage-flavor font-extrabold text-white signage-text-shadow leading-none truncate tracking-[0.01em]"
                  :class="!flavor.active ? 'line-through decoration-white/60' : ''"
                  :style="{ fontSize: flavorFontSize }"
                >
                  {{ flavor.name }}
                </span>
              </div>

              <span
                v-if="!flavor.active"
                class="shrink-0 uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-black/30 text-white/80"
                style="font-size: min(0.8vw, 1.4vh);"
              >
                Sin stock
              </span>
            </li>
          </ul>
        </div>
      </section>

      <!-- PIE SUTIL -->
      <footer class="h-[3vh] shrink-0 flex items-center justify-between text-white/90 signage-text-shadow">
        <span class="font-bold" style="font-size: min(1.08vw, 1.9vh);">
          {{ signage.settings.monitor1Footer }}
        </span>
        <span class="font-bold text-[#F776D4]" style="font-size: min(1.08vw, 1.9vh);">
          ★ {{ signage.settings.monitor2FooterBrand }}
        </span>
      </footer>
    </div>
  </main>
</template>
