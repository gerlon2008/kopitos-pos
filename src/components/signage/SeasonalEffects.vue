<script setup lang="ts">
import { computed } from 'vue';
import type { SeasonalTheme } from '@/types/signage';

const props = withDefaults(
  defineProps<{
    theme?: SeasonalTheme;
    snowAccumulation?: boolean;
    contained?: boolean;
  }>(),
  {
    theme: 'ninguno',
    snowAccumulation: true,
    contained: false,
  }
);

// Partículas determinísticas (sin parpadeos al re-renderizar)
const snowFlakes = Array.from({ length: 34 }, (_, i) => {
  const left = ((i * 29.7 + 7) % 98) + 1;
  const size = 4 + ((i * 7) % 9); // 4px - 12px
  const duration = 7 + ((i * 11) % 11); // 7s - 17s
  const delay = -((i * 3.1) % 16);
  const opacity = 0.35 + ((i * 13) % 50) / 100; // 0.35 - 0.85
  const blur = size > 9 ? 1.2 : 0;
  return { id: i, left, size, duration, delay, opacity, blur };
});

const garlandLights = Array.from({ length: 22 }, (_, i) => {
  const colors = ['#FFE28A', '#F776D4', '#FFFFFF', '#7FFFD4'];
  return {
    id: i,
    left: (i / 21) * 96 + 2,
    color: colors[i % colors.length],
    delay: (i * 0.37) % 2.8,
  };
});

const hearts = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: ((i * 37.3 + 5) % 94) + 3,
  size: 14 + ((i * 5) % 18),
  duration: 9 + ((i * 7) % 10),
  delay: -((i * 2.4) % 15),
  opacity: 0.22 + ((i * 9) % 35) / 100,
}));

const sparkles = Array.from({ length: 28 }, (_, i) => {
  const colors = ['#FFE28A', '#F776D4', '#FFFFFF', '#5EEAD4'];
  return {
    id: i,
    left: ((i * 31.1 + 4) % 96) + 2,
    size: 5 + ((i * 5) % 9),
    duration: 6 + ((i * 9) % 9),
    delay: -((i * 1.9) % 12),
    color: colors[i % colors.length],
  };
});

const petals = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: ((i * 23.7 + 3) % 96) + 2,
  size: 10 + ((i * 4) % 10),
  duration: 8 + ((i * 7) % 9),
  delay: -((i * 2.1) % 14),
  pink: i % 3 !== 0,
}));

const halloweenEmbers = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: ((i * 41.3 + 6) % 94) + 3,
  size: 6 + ((i * 5) % 10),
  duration: 7 + ((i * 9) % 9),
  delay: -((i * 2.3) % 12),
  isBat: i % 4 === 0,
}));

const isActive = computed(() => props.theme && props.theme !== 'ninguno');
</script>

<template>
  <div
    v-if="isActive"
    :class="[
      contained ? 'absolute inset-0' : 'fixed inset-0',
      'z-20 pointer-events-none overflow-hidden select-none',
    ]"
    aria-hidden="true"
  >
    <!-- ================= NAVIDAD: Nieve + Acumulación + Luces ================= -->
    <template v-if="theme === 'navidad'">
      <!-- Guirnalda sutil de luces cálidas y rosa Kopito's arriba -->
      <div class="absolute top-0 left-0 right-0 h-8 overflow-hidden opacity-90">
        <svg viewBox="0 0 1200 32" preserveAspectRatio="none" class="w-full h-full">
          <path
            d="M0 4 Q150 22 300 6 T600 6 T900 6 T1200 6"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            stroke-width="1.5"
          />
        </svg>
        <span
          v-for="bulb in garlandLights"
          :key="bulb.id"
          class="seasonal-twinkle absolute top-1.5 w-2.5 h-2.5 rounded-full"
          :style="{
            left: `${bulb.left}%`,
            backgroundColor: bulb.color,
            boxShadow: `0 0 10px 2px ${bulb.color}`,
            animationDelay: `${bulb.delay}s`,
          }"
        />
      </div>

      <!-- Copos de nieve cayendo a 60 FPS (escala automática para 1080p y 4K) -->
      <span
        v-for="flake in snowFlakes"
        :key="flake.id"
        class="seasonal-snow-fall absolute -top-6 rounded-full bg-white"
        :style="{
          left: `${flake.left}%`,
          width: contained ? `${flake.size}px` : `${(flake.size / 10.8).toFixed(2)}vmin`,
          height: contained ? `${flake.size}px` : `${(flake.size / 10.8).toFixed(2)}vmin`,
          opacity: flake.opacity,
          filter: flake.blur ? `blur(${flake.blur}px)` : undefined,
          boxShadow: '0 0 8px rgba(255,255,255,0.75)',
          animationDuration: `${flake.duration}s`,
          animationDelay: `${flake.delay}s`,
        }"
      />

      <!-- Nieve acumulada progresivamente en la base -->
      <div
        v-if="snowAccumulation"
        class="seasonal-snow-pile absolute bottom-0 left-0 right-0 origin-bottom"
        :class="contained ? 'h-9' : 'h-[4.2vh]'"
      >
        <svg
          viewBox="0 0 1440 90"
          preserveAspectRatio="none"
          class="w-full h-full drop-shadow-[0_-4px_12px_rgba(255,255,255,0.35)]"
        >
          <path
            d="M0 90 L0 46 Q90 20 190 42 T400 34 T640 46 T880 28 T1140 42 T1340 30 Q1395 28 1440 42 L1440 90 Z"
            fill="rgba(255,255,255,0.28)"
          />
          <path
            d="M0 90 L0 58 Q120 32 250 54 T520 46 T780 56 T1060 38 T1300 52 Q1375 44 1440 54 L1440 90 Z"
            fill="rgba(255,255,255,0.52)"
          />
          <path
            d="M0 90 L0 70 Q160 52 330 68 T680 62 T1040 68 T1440 60 L1440 90 Z"
            fill="rgba(255,255,255,0.82)"
          />
        </svg>
      </div>
    </template>

    <!-- ================= AÑO NUEVO / FESTEJOS ================= -->
    <template v-else-if="theme === 'anio_nuevo'">
      <span
        v-for="sp in sparkles"
        :key="sp.id"
        class="seasonal-float-up absolute -bottom-6 rounded-full"
        :style="{
          left: `${sp.left}%`,
          width: `${sp.size}px`,
          height: `${sp.size}px`,
          backgroundColor: sp.color,
          boxShadow: `0 0 12px ${sp.color}`,
          animationDuration: `${sp.duration}s`,
          animationDelay: `${sp.delay}s`,
        }"
      />
      <!-- Brillo dorado sutil en las esquinas superiores -->
      <div
        class="absolute -top-12 -left-12 w-56 h-56 rounded-full blur-3xl opacity-25"
        style="background: radial-gradient(circle, #FFE28A 0%, transparent 70%)"
      />
      <div
        class="absolute -top-12 -right-12 w-56 h-56 rounded-full blur-3xl opacity-25"
        style="background: radial-gradient(circle, #F776D4 0%, transparent 70%)"
      />
    </template>

    <!-- ================= SAN VALENTÍN / ENAMORADOS ================= -->
    <template v-else-if="theme === 'san_valentin'">
      <svg
        v-for="h in hearts"
        :key="h.id"
        viewBox="0 0 24 24"
        class="seasonal-float-up absolute -bottom-8"
        :style="{
          left: `${h.left}%`,
          width: `${h.size}px`,
          height: `${h.size}px`,
          opacity: h.opacity,
          animationDuration: `${h.duration}s`,
          animationDelay: `${h.delay}s`,
          filter: 'drop-shadow(0 0 8px rgba(247,118,212,0.55))',
        }"
      >
        <path
          d="M12 21s-7.5-4.7-9.6-9.1C.8 8.3 3 4.5 6.8 4.5c2.1 0 3.9 1.1 5.2 2.8 1.3-1.7 3.1-2.8 5.2-2.8 3.8 0 6 3.8 4.4 7.4C19.5 16.3 12 21 12 21z"
          fill="#F776D4"
        />
      </svg>
    </template>

    <!-- ================= HALLOWEEN ================= -->
    <template v-else-if="theme === 'halloween'">
      <div
        class="absolute inset-0"
        style="background: radial-gradient(ellipse at center, transparent 58%, rgba(45, 10, 58, 0.36) 100%)"
      />
      <template v-for="em in halloweenEmbers" :key="em.id">
        <span
          v-if="!em.isBat"
          class="seasonal-float-up absolute -bottom-6 rounded-full bg-orange-400"
          :style="{
            left: `${em.left}%`,
            width: `${em.size}px`,
            height: `${em.size}px`,
            opacity: 0.45,
            boxShadow: '0 0 12px rgba(251, 146, 60, 0.8)',
            animationDuration: `${em.duration}s`,
            animationDelay: `${em.delay}s`,
          }"
        />
        <svg
          v-else
          viewBox="0 0 40 20"
          class="seasonal-snow-fall absolute -top-6 opacity-35"
          :style="{
            left: `${em.left}%`,
            width: `${em.size * 2.5}px`,
            height: `${em.size * 1.25}px`,
            animationDuration: `${em.duration + 3}s`,
            animationDelay: `${em.delay}s`,
          }"
        >
          <path
            d="M20 12 C16 6 9 4 2 8 C6 11 8 15 11 16 C14 14 17 15 20 18 C23 15 26 14 29 16 C32 15 34 11 38 8 C31 4 24 6 20 12 Z"
            fill="#1E0829"
          />
        </svg>
      </template>
    </template>

    <!-- ================= PRIMAVERA / VERANO ================= -->
    <template v-else-if="theme === 'primavera'">
      <span
        v-for="p in petals"
        :key="p.id"
        class="seasonal-petal-fall absolute -top-6 rounded-tl-full rounded-br-full"
        :style="{
          left: `${p.left}%`,
          width: `${p.size}px`,
          height: `${p.size * 0.72}px`,
          backgroundColor: p.pink ? '#F776D4' : '#FFF1F9',
          opacity: p.pink ? 0.48 : 0.62,
          boxShadow: '0 0 6px rgba(247, 118, 212, 0.4)',
          animationDuration: `${p.duration}s`,
          animationDelay: `${p.delay}s`,
        }"
      />
    </template>
  </div>
</template>
