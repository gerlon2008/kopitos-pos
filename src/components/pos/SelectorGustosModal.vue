<script setup lang="ts">
import { usePosStore } from '@/stores/pos';
import { Check, X, IceCream } from 'lucide-vue-next';

const pos = usePosStore();

function estaSeleccionado(gustoNombre?: string) {
  if (!gustoNombre) return false;
  return pos.gustosSeleccionadosTemp.includes(gustoNombre);
}

function toggleGusto(gustoNombre?: string) {
  if (!gustoNombre) return;
  const index = pos.gustosSeleccionadosTemp.indexOf(gustoNombre);
  if (index >= 0) {
    pos.gustosSeleccionadosTemp.splice(index, 1);
  } else {
    const max = pos.productoParaGustos?.maxGustos || 4;
    if (pos.gustosSeleccionadosTemp.length < max) {
      pos.gustosSeleccionadosTemp.push(gustoNombre);
    }
  }
}
</script>

<template>
  <div 
    v-if="pos.productoParaGustos"
    class="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
  >
    <div class="bg-slate-900 border border-slate-800 w-full max-w-4xl rounded-3xl p-6 shadow-2xl flex flex-col max-h-[92vh]">
      <!-- Header del Modal -->
      <div class="flex justify-between items-center border-b border-slate-800 pb-4">
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs bg-rose-600/30 text-rose-300 border border-rose-500/30 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
              Elegir Sabores
            </span>
            <span class="text-xs text-slate-400">
              Hasta {{ pos.productoParaGustos.maxGustos }} gustos
            </span>
          </div>
          <h2 class="text-2xl font-black text-white mt-1">{{ pos.productoParaGustos.nombre }}</h2>
        </div>

        <button 
          @click="pos.cancelarGustos()"
          class="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 active:scale-95 transition-transform"
        >
          <X class="w-6 h-6" />
        </button>
      </div>

      <!-- Barra de gustos seleccionados -->
      <div class="py-3 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/40 px-3 my-2 rounded-xl">
        <div class="flex items-center gap-2">
          <IceCream class="w-5 h-5 text-rose-500" />
          <span class="text-sm font-semibold text-slate-300">Seleccionados:</span>
          <span class="text-sm font-bold text-rose-400 font-mono">
            {{ pos.gustosSeleccionadosTemp.length }} / {{ pos.productoParaGustos.maxGustos || 4 }}
          </span>
        </div>

        <div class="flex gap-1.5 flex-wrap">
          <span 
            v-for="(g, idx) in pos.gustosSeleccionadosTemp" 
            :key="idx"
            class="text-xs bg-rose-600 text-white font-medium px-3 py-1 rounded-lg flex items-center gap-1 shadow-sm"
          >
            {{ g }}
          </span>
        </div>
      </div>

      <!-- Grilla Táctil de Latas / Gustos Disponibles -->
      <div class="flex-1 overflow-y-auto py-3 no-scrollbar">
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          <button 
            v-for="boca in pos.gustosDisponibles"
            :key="boca.id"
            @click="toggleGusto(boca.gustoNombre)"
            :class="[
              'p-4 rounded-2xl border text-left flex flex-col justify-between h-28 relative transition-all active:scale-[0.97]',
              estaSeleccionado(boca.gustoNombre)
                ? 'bg-rose-950/70 border-rose-500 ring-2 ring-rose-500/80 shadow-lg'
                : 'bg-slate-800/70 hover:bg-slate-800 border-slate-700/60'
            ]"
          >
            <!-- Badge de boca y nivel -->
            <div class="flex justify-between items-center w-full">
              <span class="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-900/80 text-slate-400 border border-slate-700/50">
                Pozo #{{ boca.numero }}
              </span>
              <span 
                :class="[
                  'text-[10px] font-bold px-2 py-0.5 rounded-md uppercase font-mono',
                  boca.nivel === '1/1' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60' :
                  boca.nivel === '3/4' ? 'bg-sky-950 text-sky-400 border border-sky-800/60' :
                  boca.nivel === '1/2' ? 'bg-amber-950 text-amber-400 border border-amber-800/60' :
                  'bg-rose-950 text-rose-400 border border-rose-800/60'
                ]"
              >
                {{ boca.nivel }}
              </span>
            </div>

            <!-- Nombre del Sabor -->
            <div class="font-bold text-sm text-slate-100 leading-tight line-clamp-2">
              {{ boca.gustoNombre }}
            </div>

            <!-- Checkmark flotante -->
            <div 
              v-if="estaSeleccionado(boca.gustoNombre)"
              class="absolute top-2 right-2 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow"
            >
              <Check class="w-4 h-4 stroke-[3]" />
            </div>
          </button>
        </div>
      </div>

      <!-- Footer con botón de confirmación gigante -->
      <div class="pt-4 border-t border-slate-800 flex justify-between gap-4">
        <button 
          @click="pos.cancelarGustos()"
          class="py-4 px-6 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold active:scale-95 transition-all"
        >
          Cancelar
        </button>

        <button 
          @click="pos.confirmarGustos()"
          class="flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-extrabold text-lg shadow-xl shadow-rose-950 flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
        >
          <Check class="w-6 h-6" />
          <span>AGREGAR AL TICKET</span>
        </button>
      </div>
    </div>
  </div>
</template>
