<script setup lang="ts">
import { computed } from 'vue';
import { useSignageStore } from '@/stores/signage';

const props = withDefaults(
  defineProps<{
    variant?: 'horizontal' | 'stacked';
    size?: 'sm' | 'md' | 'lg' | 'monitor';
    showHolidayAccent?: boolean;
  }>(),
  {
    variant: 'horizontal',
    size: 'md',
    showHolidayAccent: true,
  }
);

const signage = useSignageStore();

const customLogo = computed(() => signage.settings.customLogo);
const hasCustomLogo = computed(() => Boolean(customLogo.value?.dataUrl));
const holidayTheme = computed(() => {
  if (!props.showHolidayAccent || !signage.settings.showHolidayLogoAccent) {
    return 'ninguno';
  }
  return signage.settings.seasonalTheme || 'ninguno';
});

const customLogoHeightStyle = computed(() => {
  const scale = customLogo.value?.scale || 1;
  switch (props.size) {
    case 'sm':
      return { height: `${(2.2 * scale).toFixed(2)}rem` };
    case 'md':
      return { height: `${(3.1 * scale).toFixed(2)}rem` };
    case 'lg':
      return { height: `${(4.0 * scale).toFixed(2)}rem` };
    case 'monitor':
    default:
      return { height: `calc(min(3.8vw, 6.8vh) * ${scale})` };
  }
});

const maskColor = computed(() => {
  return customLogo.value?.colorMode === 'pink' ? '#F776D4' : '#FFFFFF';
});

const hatSizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'w-6 h-6 -top-3 -left-1.5';
    case 'md':
      return 'w-8 h-8 -top-4 -left-2';
    case 'lg':
      return 'w-11 h-11 -top-5 -left-2.5';
    case 'monitor':
    default:
      return 'w-[min(2.6vw,4.6vh)] h-[min(2.6vw,4.6vh)] -top-[min(1.25vw,2.2vh)] -left-[min(0.6vw,1vh)]';
  }
});
</script>

<template>
  <div
    :class="[
      'relative inline-flex items-center select-none shrink-0',
      variant === 'stacked' ? 'flex-col gap-1.5 text-center' : 'flex-row gap-3',
    ]"
  >
    <!-- ===== ACCESORIO FESTIVO AUTOMÁTICO SOBRE EL LOGO ===== -->
    <!-- Navidad: Gorrito de Papá Noel vectorial -->
    <svg
      v-if="holidayTheme === 'navidad'"
      viewBox="0 0 64 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      :class="[
        'absolute z-20 pointer-events-none -rotate-[16deg] drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]',
        hatSizeClass,
      ]"
      aria-hidden="true"
    >
      <!-- Cuerpo rojo del gorro -->
      <path
        d="M11 40 C14 19 30 6 48 11 C41 18 44 26 51 28 C46 31 44 37 45 41 Z"
        fill="#E53935"
        stroke="#B71C1C"
        stroke-width="2"
        stroke-linejoin="round"
      />
      <!-- Brillo sutil rojo -->
      <path
        d="M19 34 C22 21 31 13 40 13"
        stroke="#FF8A80"
        stroke-width="2.5"
        stroke-linecap="round"
        opacity="0.65"
      />
      <!-- Pompón blanco -->
      <circle cx="53" cy="28" r="7.5" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5" />
      <!-- Banda mullida blanca -->
      <rect x="6" y="36" width="43" height="12" rx="6" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5" />
    </svg>

    <!-- Halloween: Sombrerito de bruja -->
    <svg
      v-else-if="holidayTheme === 'halloween'"
      viewBox="0 0 64 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      :class="[
        'absolute z-20 pointer-events-none -rotate-[14deg] drop-shadow-[0_3px_6px_rgba(0,0,0,0.5)]',
        hatSizeClass,
      ]"
      aria-hidden="true"
    >
      <path d="M16 40 L31 6 L47 40 Z" fill="#2E1065" stroke="#581C87" stroke-width="2" stroke-linejoin="round" />
      <rect x="20" y="33" width="23" height="6" rx="2" fill="#F97316" />
      <rect x="28.5" y="33" width="6" height="6" rx="1" fill="#FACC15" />
      <ellipse cx="32" cy="41" rx="26" ry="6.5" fill="#1E0836" stroke="#581C87" stroke-width="2" />
    </svg>

    <!-- Año Nuevo: Coronita dorada festiva -->
    <svg
      v-else-if="holidayTheme === 'anio_nuevo'"
      viewBox="0 0 64 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      :class="[
        'absolute z-20 pointer-events-none -rotate-[12deg] drop-shadow-[0_2px_8px_rgba(255,226,138,0.6)]',
        hatSizeClass,
      ]"
      aria-hidden="true"
    >
      <path
        d="M8 38 L13 14 L25 25 L32 9 L39 25 L51 14 L56 38 Z"
        fill="#FACC15"
        stroke="#FEF08A"
        stroke-width="2"
        stroke-linejoin="round"
      />
      <circle cx="13" cy="12" r="3" fill="#FFFBEB" />
      <circle cx="32" cy="7" r="3.5" fill="#F776D4" />
      <circle cx="51" cy="12" r="3" fill="#FFFBEB" />
    </svg>

    <!-- San Valentín: Corazoncito doble -->
    <svg
      v-else-if="holidayTheme === 'san_valentin'"
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      :class="[
        'absolute z-20 pointer-events-none -rotate-[12deg] drop-shadow-[0_2px_8px_rgba(247,118,212,0.7)]',
        hatSizeClass,
      ]"
      aria-hidden="true"
    >
      <path
        d="M22 39 C22 39 7 30 7 19 C7 13.5 11 10 15.8 10 C18.8 10 21 11.7 22 13.8 C23 11.7 25.2 10 28.2 10 C33 10 37 13.5 37 19 C37 30 22 39 22 39 Z"
        fill="#F776D4"
        stroke="#FFFFFF"
        stroke-width="2.5"
      />
    </svg>

    <!-- Primavera: Florcita -->
    <svg
      v-else-if="holidayTheme === 'primavera'"
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      :class="[
        'absolute z-20 pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]',
        hatSizeClass,
      ]"
      aria-hidden="true"
    >
      <circle cx="24" cy="13" r="7.5" fill="#F9A8D4" />
      <circle cx="34.5" cy="20.5" r="7.5" fill="#F776D4" />
      <circle cx="30.5" cy="33" r="7.5" fill="#FBCFE8" />
      <circle cx="17.5" cy="33" r="7.5" fill="#F776D4" />
      <circle cx="13.5" cy="20.5" r="7.5" fill="#F9A8D4" />
      <circle cx="24" cy="24" r="6" fill="#FDE047" />
    </svg>

    <!-- ===== LOGO PERSONALIZADO SUBIDO POR EL USUARIO (SVG o PNG) ===== -->
    <div
      v-if="hasCustomLogo && customLogo.dataUrl"
      class="relative inline-block shrink-0"
      :style="customLogoHeightStyle"
    >
      <!-- Modo original: respeta colores exactos del SVG/PNG -->
      <img
        v-if="customLogo.colorMode === 'original'"
        :src="customLogo.dataUrl"
        alt="Logo Kopito's Helados"
        class="h-full w-auto max-w-[32vw] object-contain block drop-shadow-[0_2px_6px_rgba(3,28,22,0.55)]"
      />

      <!-- Modo teñido (Blanco #FFFFFF o Rosa #F776D4): mantiene relación de aspecto exacta -->
      <template v-else>
        <img
          :src="customLogo.dataUrl"
          alt="Logo Kopito's Helados"
          class="h-full w-auto max-w-[32vw] object-contain block opacity-0 pointer-events-none"
        />
        <div
          class="absolute inset-0 drop-shadow-[0_2px_6px_rgba(3,28,22,0.55)]"
          :style="{
            backgroundColor: maskColor,
            maskImage: `url(${customLogo.dataUrl})`,
            WebkitMaskImage: `url(${customLogo.dataUrl})`,
            maskSize: 'contain',
            WebkitMaskSize: 'contain',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
            maskPosition: 'center',
            WebkitMaskPosition: 'center',
          }"
        />
      </template>
    </div>

    <!-- ===== LOGO VECTORIAL POR DEFECTO (si aún no se subió archivo propio) ===== -->
    <template v-else>
      <svg
        viewBox="0 0 64 60"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        :class="[
          'shrink-0 drop-shadow-[0_2px_10px_rgba(247,118,212,0.45)]',
          size === 'sm' && 'w-8 h-8',
          size === 'md' && 'w-11 h-11',
          size === 'lg' && 'w-14 h-14',
          size === 'monitor' && 'w-[min(3.5vw,6.2vh)] h-[min(3.3vw,5.8vh)]',
        ]"
        aria-label="Isotipo Kopito's"
      >
        <circle cx="20" cy="40" r="13.5" stroke="#F776D4" stroke-width="5.2" fill="#F776D4" fill-opacity="0.16" />
        <circle cx="44" cy="40" r="13.5" stroke="#F776D4" stroke-width="5.2" fill="#F776D4" fill-opacity="0.16" />
        <path
          d="M32 30.5C32 30.5 18.5 22.8 18.5 13.8C18.5 9.1 22.1 5.5 26.6 5.5C29.4 5.5 31.3 7.1 32 8.7C32.7 7.1 34.6 5.5 37.4 5.5C41.9 5.5 45.5 9.1 45.5 13.8C45.5 22.8 32 30.5 32 30.5Z"
          stroke="#F776D4"
          stroke-width="5"
          stroke-linejoin="round"
          fill="#F776D4"
          fill-opacity="0.24"
        />
        <circle cx="25.5" cy="12.5" r="1.8" fill="#FFFFFF" fill-opacity="0.85" />
      </svg>

      <div
        :class="[
          'font-signage-brand leading-none tracking-tight flex items-baseline gap-1.5',
          variant === 'stacked' && 'flex-col items-center gap-0.5',
        ]"
      >
        <span
          :class="[
            'font-bold text-white signage-text-shadow',
            size === 'sm' && 'text-xl',
            size === 'md' && 'text-2xl',
            size === 'lg' && 'text-4xl',
            size === 'monitor' && 'text-[min(2.6vw,4.5vh)]',
          ]"
        >
          kopito's
        </span>
        <span
          :class="[
            'font-medium text-[#F776D4] tracking-wide',
            size === 'sm' && 'text-xs',
            size === 'md' && 'text-sm',
            size === 'lg' && 'text-lg',
            size === 'monitor' && 'text-[min(1.15vw,2vh)]',
          ]"
        >
          helados
        </span>
      </div>
    </template>
  </div>
</template>
