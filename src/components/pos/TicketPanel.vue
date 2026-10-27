<script setup lang="ts">
import { ref, computed } from 'vue';
import { usePosStore } from '@/stores/pos';
import { 
  Plus, 
  Minus, 
  Trash2, 
  CheckCircle2, 
  CreditCard, 
  Banknote, 
  QrCode, 
  Receipt
} from 'lucide-vue-next';
import type { MetodoPago } from '@/types/pos';

const pos = usePosStore();

// Modal de cobro rápido con vuelto
const mostrarModalCobro = ref(false);
const billeteRecibido = ref<number | null>(null);
const billetesSugeridos = computed(() => {
  const total = pos.totalFinal;
  if (total <= 0) return [];
  const base = [1000, 2000, 5000, 10000, 20000];
  const mayores = base.filter(b => b >= total);
  return [total, ...mayores].slice(0, 4);
});

const vueltoCalculado = computed(() => {
  if (!billeteRecibido.value) return 0;
  return Math.max(0, billeteRecibido.value - pos.totalFinal);
});

const metodosPago: MetodoPago[] = ['Efectivo', 'Mercado Pago', 'Tarjeta Débito', 'Tarjeta Crédito', 'Cuenta Corriente'];

function seleccionarMedioPago(medio: MetodoPago) {
  pos.metodoPagoSeleccionado = medio;
}

function iniciarCobro() {
  if (pos.carrito.length === 0) return;
  billeteRecibido.value = pos.totalFinal;
  mostrarModalCobro.value = true;
}

function finalizarCobro() {
  pos.registrarVenta();
  mostrarModalCobro.value = false;
  billeteRecibido.value = null;
}
</script>

<template>
  <div class="h-full flex flex-col bg-slate-900 border-l border-slate-800 text-slate-100 shadow-2xl">
    <!-- Header del Ticket -->
    <div class="p-4 border-b border-slate-800 bg-slate-900/90 flex justify-between items-center">
      <div class="flex items-center gap-2">
        <Receipt class="w-6 h-6 text-rose-500" />
        <h2 class="text-xl font-bold tracking-tight">Comanda Actual</h2>
        <span class="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-mono">
          {{ pos.carrito.length }} items
        </span>
      </div>

      <button 
        v-if="pos.carrito.length > 0"
        @click="pos.limpiarCarrito()"
        class="text-xs text-rose-400 hover:text-rose-300 active:scale-95 transition-transform flex items-center gap-1 bg-rose-500/10 px-2.5 py-1.5 rounded-lg border border-rose-500/20"
      >
        <Trash2 class="w-3.5 h-3.5" />
        Vaciar
      </button>
    </div>

    <!-- Lista de Items (Táctil y Scroll fluido) -->
    <div class="flex-1 overflow-y-auto p-3 space-y-2.5 no-scrollbar">
      <div 
        v-if="pos.carrito.length === 0" 
        class="h-full flex flex-col items-center justify-center text-slate-500 p-6 text-center"
      >
        <div class="w-16 h-16 rounded-2xl bg-slate-800/60 flex items-center justify-center mb-3 text-slate-600">
          🍦
        </div>
        <p class="font-medium text-slate-400">El ticket está vacío</p>
        <p class="text-xs text-slate-500 mt-1 max-w-[200px]">Toca cualquier producto a la izquierda para comenzar a cargar la comanda.</p>
      </div>

      <div 
        v-for="item in pos.carrito" 
        :key="item.uid"
        class="bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 rounded-xl p-3 transition-colors flex flex-col gap-2"
      >
        <div class="flex justify-between items-start">
          <div>
            <div class="font-bold text-base text-slate-100">{{ item.nombre }}</div>
            <div class="text-xs text-slate-400 font-mono">${{ item.precioUnitario.toLocaleString('es-AR') }} c/u</div>
          </div>
          <div class="text-base font-bold text-rose-400 font-mono">
            ${{ item.subtotal.toLocaleString('es-AR') }}
          </div>
        </div>

        <!-- Gustos detallados si aplica -->
        <div v-if="item.gustosSeleccionados && item.gustosSeleccionados.length > 0" class="flex flex-wrap gap-1 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
          <span 
            v-for="(gusto, idx) in item.gustosSeleccionados" 
            :key="idx"
            class="text-[11px] bg-rose-950/70 border border-rose-800/60 text-rose-200 px-2 py-0.5 rounded-md font-medium"
          >
            • {{ gusto }}
          </span>
        </div>

        <!-- Controles táctiles gigantes + y - -->
        <div class="flex items-center justify-between pt-1 border-t border-slate-700/40">
          <span class="text-xs text-slate-400">Cantidad:</span>
          <div class="flex items-center gap-3">
            <button 
              @click="pos.modificarCantidad(item.uid, -1)"
              class="w-9 h-9 rounded-lg bg-slate-700 active:bg-slate-600 flex items-center justify-center text-slate-200 active:scale-95 transition-transform"
            >
              <Minus class="w-4 h-4" />
            </button>
            <span class="font-bold text-base font-mono w-6 text-center text-white">{{ item.cantidad }}</span>
            <button 
              @click="pos.modificarCantidad(item.uid, 1)"
              class="w-9 h-9 rounded-lg bg-rose-600 active:bg-rose-500 flex items-center justify-center text-white active:scale-95 transition-transform"
            >
              <Plus class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Panel de Opciones Rápidas (Tipo Cliente + Fiscal) -->
    <div class="p-3 bg-slate-950/60 border-t border-slate-800 space-y-2.5">
      <!-- Selector de Tipo de Cliente -->
      <div class="grid grid-cols-3 gap-1.5">
        <button 
          @click="pos.tipoCliente = 'consumidor_final'"
          :class="[
            'py-2 px-1 text-xs font-semibold rounded-lg border transition-all text-center truncate',
            pos.tipoCliente === 'consumidor_final' 
              ? 'bg-rose-600 text-white border-rose-500 shadow-md' 
              : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
          ]"
        >
          Consumidor Final
        </button>

        <button 
          @click="pos.tipoCliente = 'empleado'"
          :class="[
            'py-2 px-1 text-xs font-semibold rounded-lg border transition-all text-center truncate',
            pos.tipoCliente === 'empleado' 
              ? 'bg-amber-600 text-white border-amber-500 shadow-md' 
              : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
          ]"
        >
          Empleado (Cupo)
        </button>

        <button 
          @click="pos.tipoCliente = 'familiar'"
          :class="[
            'py-2 px-1 text-xs font-semibold rounded-lg border transition-all text-center truncate',
            pos.tipoCliente === 'familiar' 
              ? 'bg-purple-600 text-white border-purple-500 shadow-md' 
              : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
          ]"
        >
          Familiar (-50%)
        </button>
      </div>

      <!-- Switch Fiscal AFIP vs Ticket Control -->
      <div class="flex items-center justify-between bg-slate-900 p-2.5 rounded-xl border border-slate-800">
        <div class="flex items-center gap-2">
          <div :class="['w-2.5 h-2.5 rounded-full', pos.esFiscal ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600']"></div>
          <div>
            <div class="text-xs font-bold leading-none text-slate-200">
              {{ pos.esFiscal ? 'Factura Fiscal (AFIP)' : 'Ticket Control Interno' }}
            </div>
            <div class="text-[10px] text-slate-500 mt-0.5">
              {{ pos.esFiscal ? 'Se generará CAE electrónico' : 'No fiscalizar en el momento' }}
            </div>
          </div>
        </div>

        <button 
          @click="pos.esFiscal = !pos.esFiscal"
          :class="[
            'text-xs px-3 py-1.5 rounded-lg font-bold border transition-all active:scale-95',
            pos.esFiscal 
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' 
              : 'bg-slate-800 text-slate-400 border-slate-700'
          ]"
        >
          {{ pos.esFiscal ? 'FISCAL ACTIVO' : 'NO FISCAL' }}
        </button>
      </div>
    </div>

    <!-- Totales y Botón Gigante de Cobro -->
    <div class="p-4 bg-slate-950 border-t border-slate-800 space-y-3">
      <div class="space-y-1.5 font-mono text-sm">
        <div class="flex justify-between text-slate-400">
          <span>Subtotal:</span>
          <span>${{ pos.subtotalCarrito.toLocaleString('es-AR') }}</span>
        </div>

        <div v-if="pos.montoDescuento > 0" class="flex justify-between text-emerald-400">
          <span>Descuento ({{ pos.porcentajeDescuento }}%):</span>
          <span>-${{ pos.montoDescuento.toLocaleString('es-AR') }}</span>
        </div>

        <div class="flex justify-between items-baseline pt-2 border-t border-slate-800">
          <span class="text-base font-sans font-bold text-slate-200">Total a Cobrar:</span>
          <span class="text-3xl font-black text-rose-400">${{ pos.totalFinal.toLocaleString('es-AR') }}</span>
        </div>
      </div>

      <!-- Botón Gigante Táctil de Cobro -->
      <button 
        @click="iniciarCobro()"
        :disabled="pos.carrito.length === 0"
        class="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none text-white font-extrabold text-xl shadow-lg shadow-rose-950 flex items-center justify-center gap-3 transition-all"
      >
        <Banknote class="w-6 h-6" />
        <span>COBRAR</span>
      </button>
    </div>

    <!-- MODAL TÁCTIL DE COBRO Y VUELTO ("Zero Keyboard") -->
    <div 
      v-if="mostrarModalCobro" 
      class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
    >
      <div class="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-6 shadow-2xl flex flex-col gap-5">
        <div class="flex justify-between items-center border-b border-slate-800 pb-3">
          <div>
            <h3 class="text-xl font-black text-white">Finalizar Venta</h3>
            <p class="text-xs text-slate-400">Selecciona el método de pago y calcula el vuelto</p>
          </div>
          <button 
            @click="mostrarModalCobro = false"
            class="text-slate-400 hover:text-white p-2 rounded-xl bg-slate-800"
          >
            ✕
          </button>
        </div>

        <!-- Métodos de Pago Táctiles -->
        <div class="space-y-1.5">
          <label class="text-xs font-semibold text-slate-400">Medio de Pago:</label>
          <div class="grid grid-cols-2 gap-2">
            <button 
              v-for="medio in metodosPago"
              :key="medio"
              @click="seleccionarMedioPago(medio)"
              :class="[
                'py-3 px-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95',
                pos.metodoPagoSeleccionado === medio 
                  ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-950' 
                  : 'bg-slate-800/80 text-slate-300 border-slate-700/80 hover:bg-slate-800'
              ]"
            >
              <Banknote v-if="medio === 'Efectivo'" class="w-4 h-4" />
              <QrCode v-else-if="medio === 'Mercado Pago'" class="w-4 h-4 text-sky-400" />
              <CreditCard v-else class="w-4 h-4 text-emerald-400" />
              <span>{{ medio }}</span>
            </button>
          </div>
        </div>

        <!-- Calculadora de vuelto rápida para Efectivo -->
        <div v-if="pos.metodoPagoSeleccionado === 'Efectivo'" class="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
          <div class="flex justify-between text-sm">
            <span class="text-slate-400">Total a pagar:</span>
            <span class="font-bold text-white font-mono">${{ pos.totalFinal.toLocaleString('es-AR') }}</span>
          </div>

          <!-- Billetes sugeridos táctiles (Botones directos) -->
          <div class="space-y-1">
            <span class="text-xs text-slate-500">Paga con billete:</span>
            <div class="grid grid-cols-4 gap-2">
              <button 
                v-for="b in billetesSugeridos" 
                :key="b"
                @click="billeteRecibido = b"
                :class="[
                  'py-2.5 rounded-xl border font-mono font-bold text-xs transition-all active:scale-95',
                  billeteRecibido === b 
                    ? 'bg-emerald-600 text-white border-emerald-500' 
                    : 'bg-slate-800 text-slate-200 border-slate-700'
                ]"
              >
                ${{ b.toLocaleString('es-AR') }}
              </button>
            </div>
          </div>

          <div class="flex justify-between items-baseline pt-2 border-t border-slate-800">
            <span class="text-sm font-bold text-slate-300">Vuelto a entregar:</span>
            <span class="text-2xl font-black font-mono text-emerald-400">
              ${{ vueltoCalculado.toLocaleString('es-AR') }}
            </span>
          </div>
        </div>

        <!-- Botón Confirmar e Imprimir -->
        <button 
          @click="finalizarCobro()"
          class="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-extrabold text-lg shadow-xl shadow-emerald-950 flex items-center justify-center gap-2"
        >
          <CheckCircle2 class="w-6 h-6" />
          <span>CONFIRMAR COBRO E IMPRIMIR</span>
        </button>
      </div>
    </div>
  </div>
</template>
