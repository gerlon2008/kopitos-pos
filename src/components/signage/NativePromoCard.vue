<script setup lang="ts">
import { computed } from 'vue';
import type { FeaturedPromo, NativePromoSlide } from '@/types/signage';

const props = defineProps<{
  slide?: NativePromoSlide;
  useFeaturedPromo?: boolean;
  featuredPromo?: FeaturedPromo;
}>();

const resolved = computed<NativePromoSlide>(() => {
  if (props.useFeaturedPromo && props.featuredPromo) {
    return {
      tag: props.featuredPromo.tag || 'PROMO DESTACADA',
      title: props.featuredPromo.title || '2 x 1/4 KG',
      subtitle: props.featuredPromo.subtitle || 'Elegí tus sabores favoritos',
      highlight: props.featuredPromo.priceText || '',
      cta: props.featuredPromo.cta || '¡APROVECHALA!',
      theme: props.slide?.theme || 'emerald',
      icon: props.slide?.icon || 'promo',
    };
  }

  return (
    props.slide || {
      tag: 'NUEVOS SABORES PREMIUM',
      title: "Pistacho • Marroc • Chocolate Kopito's",
      subtitle: 'Cremosidad artesanal hecha todos los días',
      cta: '¡PROBALOS!',
      theme: 'light',
      icon: 'cup',
    }
  );
});

const isLight = computed(() => resolved.value.theme === 'light');
const isPink = computed(() => resolved.value.theme === 'pink');
</script>

<template>
  <div
    :class="[
      'w-full h-full flex flex-col items-center justify-center px-[5%] py-[6%] text-center relative overflow-hidden',
      isLight && 'bg-gradient-to-br from-[#FFF9FD] via-[#FFF4FA] to-[#F6EBF3] text-[#05362B]',
      !isLight && !isPink && 'bg-gradient-to-br from-[#074739] via-[#0D6E59] to-[#05362B] text-white',
      isPink && 'bg-gradient-to-br from-[#2B1226] via-[#4A173F] to-[#1A0D18] text-white',
    ]"
  >
    <!-- Destellos decorativos de fondo -->
    <div
      class="absolute -top-20 -right-20 w-72 h-72 rounded-full blur-3xl pointer-events-none"
      :class="isLight ? 'bg-[#F776D4]/25' : 'bg-[#F776D4]/20'"
    />
    <div
      class="absolute -bottom-24 -left-16 w-80 h-80 rounded-full blur-3xl pointer-events-none"
      :class="isLight ? 'bg-[#19B08F]/20' : 'bg-[#19B08F]/25'"
    />

    <!-- Etiqueta superior rosa -->
    <div
      class="relative z-10 inline-flex items-center gap-2 px-[min(1.6vw,2.6vh)] py-[min(0.55vw,1vh)] rounded-full bg-[#F776D4] text-[#05362B] font-extrabold uppercase tracking-wider shadow-md mb-[min(2.2vw,3.6vh)]"
      style="font-size: min(1.25vw, 2.2vh);"
    >
      <span>✦</span>
      <span>{{ resolved.tag }}</span>
    </div>

    <!-- Ilustración vectorial de pote Kopito's -->
    <div class="relative z-10 mb-[min(2vw,3.2vh)]">
      <svg
        v-if="resolved.icon === 'cup'"
        viewBox="0 0 140 150"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        class="w-[min(10vw,17vh)] h-[min(10.5vw,18vh)] drop-shadow-[0_10px_22px_rgba(5,54,43,0.22)]"
      >
        <!-- Bocha izquierda (menta/pistacho) -->
        <circle cx="48" cy="60" r="24" fill="#A7F3D0" stroke="#074739" stroke-width="5" />
        <!-- Bocha derecha (frutilla/rosa) -->
        <circle cx="92" cy="60" r="24" fill="#F776D4" stroke="#074739" stroke-width="5" />
        <!-- Bocha superior (crema) -->
        <circle cx="70" cy="40" r="24" fill="#FFFDF7" stroke="#074739" stroke-width="5" />
        <path d="M58 32C62 26 70 25 75 28" stroke="#F776D4" stroke-width="4" stroke-linecap="round" />
        <!-- Borde rosa del pote -->
        <rect x="28" y="75" width="84" height="12" rx="6" fill="#F776D4" stroke="#074739" stroke-width="4.5" />
        <!-- Cuerpo esmeralda del pote -->
        <path d="M35 87H105L96 142H44L35 87Z" fill="#0D6E59" stroke="#05362B" stroke-width="5" stroke-linejoin="round" />
        <!-- Corazón rosa en el pote -->
        <path
          d="M70 123C70 123 57 115.6 57 107.6C57 103.5 60.2 100.5 64 100.5C66.6 100.5 68.7 102 70 103.8C71.3 102 73.4 100.5 76 100.5C79.8 100.5 83 103.5 83 107.6C83 115.6 70 123 70 123Z"
          fill="#F776D4"
        />
      </svg>

      <div
        v-else-if="resolved.icon === 'promo'"
        class="w-[min(8.5vw,14vh)] h-[min(8.5vw,14vh)] rounded-3xl bg-[#F776D4]/20 border-2 border-[#F776D4] flex items-center justify-center shadow-lg"
      >
        <svg
          viewBox="0 0 64 60"
          fill="none"
          class="w-[65%] h-[65%]"
        >
          <circle cx="20" cy="40" r="13" stroke="#F776D4" stroke-width="5" fill="#F776D4" fill-opacity="0.22" />
          <circle cx="44" cy="40" r="13" stroke="#F776D4" stroke-width="5" fill="#F776D4" fill-opacity="0.22" />
          <path
            d="M32 30.5C32 30.5 18.5 22.8 18.5 13.8C18.5 9.1 22.1 5.5 26.6 5.5C29.4 5.5 31.3 7.1 32 8.7C32.7 7.1 34.6 5.5 37.4 5.5C41.9 5.5 45.5 9.1 45.5 13.8C45.5 22.8 32 30.5 32 30.5Z"
            stroke="#F776D4"
            stroke-width="5"
            fill="#F776D4"
            fill-opacity="0.3"
          />
        </svg>
      </div>

      <div
        v-else
        class="w-[min(8vw,13vh)] h-[min(8vw,13vh)] rounded-full bg-[#F776D4]/20 border-2 border-[#F776D4] flex items-center justify-center text-[#F776D4] font-black"
        style="font-size: min(3.8vw, 6.4vh);"
      >
        ★
      </div>
    </div>

    <!-- Título principal -->
    <h2
      class="relative z-10 font-signage-brand font-bold leading-tight max-w-[92%]"
      :class="isLight ? 'text-[#05362B]' : 'text-white signage-text-shadow'"
      style="font-size: min(3.2vw, 5.4vh);"
    >
      {{ resolved.title }}
    </h2>

    <!-- Precio / Destacado gigante (para promos) -->
    <div
      v-if="resolved.highlight"
      class="relative z-10 font-signage-brand font-bold mt-[min(1vw,1.6vh)] animate-price-glow"
      :class="isLight ? 'text-[#0D6E59]' : 'text-[#F776D4] signage-price-shadow'"
      style="font-size: min(4.8vw, 8.4vh); line-height: 1.05;"
    >
      {{ resolved.highlight }}
    </div>

    <!-- Subtítulo -->
    <p
      v-if="resolved.subtitle"
      class="relative z-10 mt-[min(1vw,1.8vh)] max-w-[85%] font-medium"
      :class="isLight ? 'text-[#074739]/85' : 'text-white/90 signage-text-shadow'"
      style="font-size: min(1.5vw, 2.6vh);"
    >
      {{ resolved.subtitle }}
    </p>

    <!-- Botón visual CTA -->
    <div
      v-if="resolved.cta"
      class="relative z-10 mt-[min(2.2vw,3.6vh)] px-[min(2.8vw,4.5vh)] py-[min(0.85vw,1.45vh)] rounded-full font-signage-brand font-bold tracking-wide shadow-xl"
      :class="
        isLight
          ? 'bg-[#0D6E59] text-white'
          : 'bg-[#F776D4] text-[#05362B]'
      "
      style="font-size: min(2.1vw, 3.6vh);"
    >
      {{ resolved.cta }}
    </div>
  </div>
</template>
