<script setup lang="ts">
import { computed } from 'vue';
import type { BgIntensity } from '@/types/signage';

const props = withDefaults(
  defineProps<{
    intensity?: BgIntensity;
    contained?: boolean;
  }>(),
  {
    intensity: 'medio',
    contained: false,
  }
);

const opacityClass = computed(() => {
  switch (props.intensity) {
    case 'suave':
      return 'opacity-55';
    case 'intenso':
      return 'opacity-100';
    case 'estatico':
      return 'opacity-70 signage-blobs-static';
    case 'medio':
    default:
      return 'opacity-80';
  }
});
</script>

<template>
  <div
    :class="[
      contained ? 'absolute inset-0' : 'fixed inset-0',
      'z-0 pointer-events-none overflow-hidden bg-[#0D6E59]',
    ]"
    aria-hidden="true"
  >
    <!-- Viñeta radial muy sutil para dar profundidad estilo pantalla profesional -->
    <div
      class="absolute inset-0"
      style="background: radial-gradient(ellipse at 50% 45%, rgba(25, 176, 143, 0.16) 0%, rgba(5, 54, 43, 0.42) 100%)"
    />

    <!-- Manchas orgánicas grandes difusas animadas por GPU -->
    <div :class="['absolute inset-0 transition-opacity duration-700', opacityClass]">
      <!-- Tonos más claros -->
      <div
        class="signage-blob signage-blob-a"
        style="
          width: 48vw;
          height: 48vw;
          top: -14vh;
          left: -10vw;
          background: radial-gradient(circle, #19B08F 0%, rgba(25, 176, 143, 0) 70%);
        "
      />
      <div
        class="signage-blob signage-blob-b"
        style="
          width: 44vw;
          height: 44vw;
          bottom: -16vh;
          right: -6vw;
          background: radial-gradient(circle, #14967A 0%, rgba(20, 150, 122, 0) 70%);
        "
      />
      <div
        class="signage-blob signage-blob-c"
        style="
          width: 38vw;
          height: 38vw;
          top: 28vh;
          left: 34vw;
          background: radial-gradient(circle, #108269 0%, rgba(16, 130, 105, 0) 70%);
        "
      />

      <!-- Tonos más oscuros -->
      <div
        class="signage-blob signage-blob-d"
        style="
          width: 50vw;
          height: 50vw;
          top: -12vh;
          right: -12vw;
          background: radial-gradient(circle, #05362B 0%, rgba(5, 54, 43, 0) 72%);
        "
      />
      <div
        class="signage-blob signage-blob-e"
        style="
          width: 46vw;
          height: 46vw;
          bottom: -18vh;
          left: 12vw;
          background: radial-gradient(circle, #074739 0%, rgba(7, 71, 57, 0) 72%);
        "
      />
      <div
        class="signage-blob signage-blob-f"
        style="
          width: 34vw;
          height: 34vw;
          top: 42vh;
          left: -8vw;
          background: radial-gradient(circle, #095847 0%, rgba(9, 88, 71, 0) 70%);
        "
      />
    </div>
  </div>
</template>
