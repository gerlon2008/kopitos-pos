<script setup lang="ts">
import { useRouter } from 'vue-router';
import { Monitor, SlidersHorizontal, ShoppingBag, ExternalLink, Tv2, Sparkles } from 'lucide-vue-next';
import { useSignageStore } from '@/stores/signage';
import AnimatedBackground from '@/components/signage/AnimatedBackground.vue';
import KopitosLogo from '@/components/signage/KopitosLogo.vue';

const router = useRouter();
const signage = useSignageStore();

function openMonitorPopup(path: string, windowName: string, leftOffset: number) {
  const features = `popup=yes,width=1280,height=720,left=${leftOffset},top=60,menubar=no,toolbar=no,location=no,status=no`;
  window.open(path, windowName, features);
}

function openBothMonitors() {
  openMonitorPopup('/monitor-1', 'kopitos_monitor_1', 40);
  setTimeout(() => {
    openMonitorPopup('/monitor-2', 'kopitos_monitor_2', 700);
  }, 150);
}
</script>

<template>
  <div class="relative min-h-screen w-full overflow-x-hidden text-white font-signage-ui flex flex-col">
    <AnimatedBackground :intensity="signage.settings.bgIntensity" />

    <div class="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 py-10 flex flex-col justify-center gap-8">
      <!-- Encabezado de marca -->
      <header class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/20 pb-6">
        <div class="flex flex-col gap-2">
          <KopitosLogo size="lg" />
          <p class="text-white/85 text-sm md:text-base signage-text-shadow max-w-xl">
            Sistema de Cartelería Digital Full HD (43&quot; dual) y Punto de Venta — sincronización instantánea en tiempo real.
          </p>
        </div>

        <button
          @click="openBothMonitors"
          class="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-2xl bg-[#F776D4] hover:bg-[#f98edc] text-[#05362B] font-extrabold text-sm shadow-xl active:scale-95 transition-all shrink-0"
        >
          <Tv2 class="w-5 h-5" />
          <span>Lanzar ambos TVs (Popup)</span>
        </button>
      </header>

      <!-- Tarjetas de acceso directo -->
      <section class="grid grid-cols-1 md:grid-cols-2 gap-5">
        <!-- Monitor 1 -->
        <div class="rounded-3xl border border-white/25 bg-[#05362B]/60 backdrop-blur-md p-6 flex flex-col justify-between gap-5 shadow-2xl">
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-2xl bg-[#F776D4]/20 border border-[#F776D4]/50 flex items-center justify-center text-[#F776D4]">
                <Monitor class="w-6 h-6" />
              </div>
              <div>
                <span class="text-xs font-bold uppercase tracking-widest text-[#F776D4]">TV Izquierdo • 43&quot;</span>
                <h2 class="text-2xl font-extrabold text-white">Monitor 1 — Sabores</h2>
              </div>
            </div>
            <span class="px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-white/90">
              {{ signage.activeFlavorsCount }}/{{ signage.carriedFlavorsCount }} en stock
            </span>
          </div>

          <p class="text-sm text-white/80 leading-relaxed">
            Carta completa en 3 columnas optimizada para lectura a 2,5 - 3 metros en 1920×1080 sin barras ni scroll.
          </p>

          <div class="flex flex-wrap gap-2.5">
            <button
              @click="router.push('/monitor-1')"
              class="flex-1 px-4 py-2.5 rounded-xl bg-white text-[#05362B] hover:bg-white/90 font-bold text-sm transition-all active:scale-95"
            >
              Abrir aquí (/monitor-1)
            </button>
            <button
              @click="openMonitorPopup('/monitor-1', 'kopitos_monitor_1', 40)"
              class="px-4 py-2.5 rounded-xl border border-[#F776D4]/70 text-[#F776D4] hover:bg-[#F776D4]/15 font-bold text-sm inline-flex items-center gap-1.5 transition-all"
            >
              <ExternalLink class="w-4 h-4" />
              <span>Popup</span>
            </button>
          </div>
        </div>

        <!-- Monitor 2 -->
        <div class="rounded-3xl border border-white/25 bg-[#05362B]/60 backdrop-blur-md p-6 flex flex-col justify-between gap-5 shadow-2xl">
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-2xl bg-[#F776D4]/20 border border-[#F776D4]/50 flex items-center justify-center text-[#F776D4]">
                <Sparkles class="w-6 h-6" />
              </div>
              <div>
                <span class="text-xs font-bold uppercase tracking-widest text-[#F776D4]">TV Derecho • 43&quot;</span>
                <h2 class="text-2xl font-extrabold text-white">Monitor 2 — Precios y Promos</h2>
              </div>
            </div>
            <span class="px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-white/90">
              {{ signage.activePlaylist.length }} slides
            </span>
          </div>

          <p class="text-sm text-white/80 leading-relaxed">
            Precios gigantes de potes por peso y al paso (42%) junto a reproductor automático de videos, flyers y placas (58%).
          </p>

          <div class="flex flex-wrap gap-2.5">
            <button
              @click="router.push('/monitor-2')"
              class="flex-1 px-4 py-2.5 rounded-xl bg-white text-[#05362B] hover:bg-white/90 font-bold text-sm transition-all active:scale-95"
            >
              Abrir aquí (/monitor-2)
            </button>
            <button
              @click="openMonitorPopup('/monitor-2', 'kopitos_monitor_2', 700)"
              class="px-4 py-2.5 rounded-xl border border-[#F776D4]/70 text-[#F776D4] hover:bg-[#F776D4]/15 font-bold text-sm inline-flex items-center gap-1.5 transition-all"
            >
              <ExternalLink class="w-4 h-4" />
              <span>Popup</span>
            </button>
          </div>
        </div>

        <!-- Panel Admin -->
        <div class="rounded-3xl border-2 border-[#F776D4]/75 bg-[#05362B]/75 backdrop-blur-md p-6 flex flex-col justify-between gap-5 shadow-2xl">
          <div class="flex items-center gap-3.5">
            <div class="w-12 h-12 rounded-2xl bg-[#F776D4] text-[#05362B] flex items-center justify-center shadow-lg">
              <SlidersHorizontal class="w-6 h-6" />
            </div>
            <div>
              <span class="text-xs font-bold uppercase tracking-widest text-[#F776D4]">Configuración en vivo</span>
              <h2 class="text-2xl font-extrabold text-white">Panel de Administración</h2>
            </div>
          </div>

          <p class="text-sm text-white/80 leading-relaxed">
            Editá precios, activá o pausá sabores del día, cargá videos/flyers promocionales y ajustá el fondo animado al instante.
          </p>

          <button
            @click="router.push('/admin')"
            class="w-full px-5 py-3 rounded-xl bg-[#F776D4] hover:bg-[#f98edc] text-[#05362B] font-extrabold text-sm transition-all active:scale-95 shadow-lg"
          >
            Abrir Panel Admin (/admin)
          </button>
        </div>

        <!-- App de Ventas (POS) -->
        <div class="rounded-3xl border border-white/20 bg-slate-950/65 backdrop-blur-md p-6 flex flex-col justify-between gap-5 shadow-2xl">
          <div class="flex items-center gap-3.5">
            <div class="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center">
              <ShoppingBag class="w-6 h-6" />
            </div>
            <div>
              <span class="text-xs font-bold uppercase tracking-widest text-emerald-300">Mostrador • Integrado</span>
              <h2 class="text-2xl font-extrabold text-white">App de Ventas (POS)</h2>
            </div>
          </div>

          <p class="text-sm text-white/75 leading-relaxed">
            Accedé al Punto de Venta táctil de Kopito's. Los precios de cartelería ya tienen estructura lista para vincularse con el POS.
          </p>

          <button
            @click="router.push('/pos')"
            class="w-full px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-all active:scale-95"
          >
            Ir al Punto de Venta (/pos)
          </button>
        </div>
      </section>

      <!-- Tip operativo -->
      <footer class="rounded-2xl bg-black/25 border border-white/15 px-5 py-3.5 text-xs md:text-sm text-white/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span>
          💡 <strong>Tip Windows Dual TV:</strong> Abrí cada monitor en Popup, arrastralo a su televisor de 43&quot; y hacé <strong>doble clic</strong> (o presioná <kbd class="px-1.5 py-0.5 rounded bg-white/15 font-mono">F11</kbd>) para pantalla completa real.
        </span>
        <span class="text-[#F776D4] font-semibold shrink-0">Kopito's Digital Signage v1</span>
      </footer>
    </div>
  </div>
</template>
