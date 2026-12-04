<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { usePosStore } from '@/stores/pos';
import { Wifi, Tv2 } from 'lucide-vue-next';
import TicketPanel from '@/components/pos/TicketPanel.vue';
import SelectorGustosModal from '@/components/pos/SelectorGustosModal.vue';
import type { CategoriaProducto } from '@/types/pos';

const router = useRouter();
const pos = usePosStore();

const categoriaActiva = ref<CategoriaProducto | 'todas'>('todas');
const mostrarModalPIN = ref(false);
const pinIngresado = ref('');

const categorias: { id: CategoriaProducto | 'todas'; label: string; icono: string }[] = [
  { id: 'todas', label: 'Todos', icono: '⭐' },
  { id: 'helados', label: 'Helados', icono: '🍦' },
  { id: 'promociones', label: 'Promos', icono: '🔥' },
  { id: 'cafeteria', label: 'Café', icono: '☕' },
  { id: 'postres', label: 'Postres', icono: '🍰' },
  { id: 'bebidas', label: 'Bebidas', icono: '🥤' },
];

function cambiarEmpleado(emp: typeof pos.empleados[0]) {
  pos.cajeroActivo = emp;
  mostrarModalPIN.value = false;
  pinIngresado.value = '';
}

function filtrarProductos() {
  if (categoriaActiva.value === 'todas') return pos.productos;
  return pos.productos.filter(p => p.categoria === categoriaActiva.value);
}
</script>

<template>
  <div class="h-screen w-screen flex flex-col bg-slate-950 overflow-hidden select-none">
    <!-- BARRA SUPERIOR (HEADER TÁCTIL) -->
    <header class="h-16 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between z-10">
      <!-- Info de la Heladería y Jornada -->
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-600 to-rose-400 flex items-center justify-center font-black text-xl shadow-md shadow-rose-950">
          K
        </div>
        <div>
          <div class="font-extrabold text-base leading-none text-white tracking-tight">
            {{ pos.tenant.nombreComercial }}
          </div>
          <div class="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
            <span class="flex items-center gap-1 text-emerald-400 font-semibold">
              <Wifi class="w-3 h-3" /> Offline Nativo Activo
            </span>
            <span>•</span>
            <span>Corte: 07:00 AM</span>
          </div>
        </div>
      </div>

      <!-- Selector Rápido de Vendedor / PIN y Cartelería -->
      <div class="flex items-center gap-3">
        <button
          @click="router.push('/admin')"
          class="flex items-center gap-2 bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-700/70 text-emerald-200 px-3.5 py-2 rounded-xl text-xs font-bold active:scale-95 transition-all"
          title="Ir al Panel de Cartelería Digital"
        >
          <Tv2 class="w-4 h-4 text-[#F776D4]" />
          <span class="hidden sm:inline">Cartelería TV</span>
        </button>

        <button 
          @click="mostrarModalPIN = true"
          class="flex items-center gap-2.5 bg-slate-800 hover:bg-slate-750 border border-slate-700/80 px-3.5 py-2 rounded-xl active:scale-95 transition-all"
        >
          <span class="text-xl">{{ pos.cajeroActivo?.avatar || '👤' }}</span>
          <div class="text-left">
            <div class="text-xs font-bold text-slate-200">{{ pos.cajeroActivo?.nombre || 'Sin Cajero' }}</div>
            <div class="text-[10px] text-slate-400 uppercase font-mono">{{ pos.cajeroActivo?.rol || 'Mostrador' }}</div>
          </div>
        </button>
      </div>
    </header>

    <!-- CUERPO PRINCIPAL DEL POS (2 COLUMNAS: CATÁLOGO + COMANDA) -->
    <div class="flex-1 flex overflow-hidden">
      <!-- COLUMNA IZQUIERDA: PRODUCTOS Y CATEGORÍAS -->
      <section class="flex-1 flex flex-col overflow-hidden p-4 gap-4">
        <!-- BARRA DE CATEGORÍAS TÁCTILES GIGANTES -->
        <div class="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button 
            v-for="cat in categorias"
            :key="cat.id"
            @click="categoriaActiva = cat.id"
            :class="[
              'px-5 py-3 rounded-2xl font-bold text-sm flex items-center gap-2.5 border transition-all active:scale-95 shrink-0 shadow-sm',
              categoriaActiva === cat.id 
                ? 'bg-rose-600 border-rose-500 text-white shadow-rose-950/50' 
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850'
            ]"
          >
            <span class="text-lg">{{ cat.icono }}</span>
            <span>{{ cat.label }}</span>
          </button>
        </div>

        <!-- GRILLA DE PRODUCTOS ("Zero Keyboard") -->
        <div class="flex-1 overflow-y-auto no-scrollbar">
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 pb-6">
            <button 
              v-for="prod in filtrarProductos()"
              :key="prod.id"
              @click="pos.agregarProducto(prod)"
              class="bg-slate-900 hover:bg-slate-850 active:scale-[0.97] border border-slate-800 hover:border-slate-700 rounded-3xl p-4 flex flex-col justify-between text-left h-36 transition-all group relative overflow-hidden shadow-lg"
            >
              <!-- Detalle superior de producto -->
              <div class="flex justify-between items-start w-full">
                <span 
                  v-if="prod.permiteGustos" 
                  class="text-[10px] font-bold uppercase tracking-wider bg-rose-950/80 text-rose-300 border border-rose-800/60 px-2 py-0.5 rounded-md"
                >
                  Hasta {{ prod.maxGustos }} gustos
                </span>
                <span 
                  v-else-if="prod.esPromo" 
                  class="text-[10px] font-bold uppercase tracking-wider bg-amber-950/80 text-amber-300 border border-amber-800/60 px-2 py-0.5 rounded-md"
                >
                  Promo Activa
                </span>
                <span v-else class="text-[10px] text-slate-500 font-mono">
                  Directo
                </span>
              </div>

              <!-- Nombre del Producto -->
              <div class="font-extrabold text-base text-slate-100 group-hover:text-rose-300 transition-colors line-clamp-2">
                {{ prod.nombre }}
              </div>

              <!-- Precio Táctil Gigante -->
              <div class="font-mono font-black text-xl text-rose-400">
                ${{ prod.precio.toLocaleString('es-AR') }}
              </div>
            </button>
          </div>
        </div>
      </section>

      <!-- COLUMNA DERECHA: PANEL LATERAL DE COMANDA / TICKET -->
      <aside class="w-96 xl:w-[420px] h-full">
        <TicketPanel />
      </aside>
    </div>

    <!-- MODAL DE SELECCIÓN DE GUSTOS -->
    <SelectorGustosModal />

    <!-- MODAL CAMBIO RÁPIDO DE CAJERO POR AVATAR -->
    <div 
      v-if="mostrarModalPIN"
      class="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
    >
      <div class="bg-slate-900 border border-slate-800 w-full max-w-md rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
        <div class="flex justify-between items-center border-b border-slate-800 pb-3">
          <h3 class="text-xl font-bold text-white">Seleccionar Vendedor</h3>
          <button @click="mostrarModalPIN = false" class="text-slate-400 hover:text-white p-2">✕</button>
        </div>

        <div class="grid grid-cols-2 gap-3 py-2">
          <button 
            v-for="emp in pos.empleados"
            :key="emp.id"
            @click="cambiarEmpleado(emp)"
            :class="[
              'p-4 rounded-2xl border flex flex-col items-center gap-2 transition-all active:scale-95',
              pos.cajeroActivo?.id === emp.id 
                ? 'bg-rose-950/60 border-rose-500 text-white' 
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
            ]"
          >
            <span class="text-4xl">{{ emp.avatar }}</span>
            <span class="font-bold text-sm">{{ emp.nombre }}</span>
            <span class="text-[10px] uppercase font-mono text-slate-400">{{ emp.rol }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
