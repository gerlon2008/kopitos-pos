import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { 
  Producto, 
  ItemCarrito, 
  BocaConservadora, 
  Empleado, 
  TenantConfig, 
  TipoCliente, 
  MetodoPago, 
  VentaPOS 
} from '@/types/pos';

export const usePosStore = defineStore('pos', () => {
  // Tenant actual
  const tenant = ref<TenantConfig>({
    id: 'heladeria-kopitos',
    nombreComercial: 'Heladería Kopitos',
    jornadaCorteHora: 7,
    features: {
      pos: true,
      stockLatas: true,
      afip: true,
      delivery: true,
      checklists: true,
      energy: true,
      weather: true,
    }
  });

  // Empleados disponibles para PIN rápido en tablet
  const empleados = ref<Empleado[]>([
    { id: 'emp-1', nombre: 'Germán (Dueño)', avatar: '👨‍💼', pin: '1234', rol: 'dueno' },
    { id: 'emp-2', nombre: 'Sofía', avatar: '👩‍🦰', pin: '1111', rol: 'cajero', cupoMensualRestante: 15000 },
    { id: 'emp-3', nombre: 'Lucas', avatar: '👦', pin: '2222', rol: 'cajero', cupoMensualRestante: 12000 },
    { id: 'emp-4', nombre: 'Mateo (Cadete)', avatar: '🛵', pin: '3333', rol: 'cadete' },
  ]);

  const cajeroActivo = ref<Empleado | null>(empleados.value[0]);

  // Conservadoras y Latas (Bocas)
  const bocasConservadora = ref<BocaConservadora[]>([
    { id: 'boca-01', numero: 1, encendida: true, gustoId: 'g-1', gustoNombre: 'Dulce de Leche Granizado', nivel: '1/1', color: '#b45309' },
    { id: 'boca-02', numero: 2, encendida: true, gustoId: 'g-2', gustoNombre: 'Dulce de Leche Especial', nivel: '3/4', color: '#92400e' },
    { id: 'boca-03', numero: 3, encendida: true, gustoId: 'g-3', gustoNombre: 'Chocolate Suizo', nivel: '1/2', color: '#451a03' },
    { id: 'boca-04', numero: 4, encendida: true, gustoId: 'g-4', gustoNombre: 'Chocolate Amargo', nivel: '1/4', color: '#291206' },
    { id: 'boca-05', numero: 5, encendida: true, gustoId: 'g-5', gustoNombre: 'Frutilla a la Crema', nivel: '1/1', color: '#e11d48' },
    { id: 'boca-06', numero: 6, encendida: true, gustoId: 'g-6', gustoNombre: 'Banana Split', nivel: '3/4', color: '#facc15' },
    { id: 'boca-07', numero: 7, encendida: true, gustoId: 'g-7', gustoNombre: 'Tramontana', nivel: '1/2', color: '#6366f1' },
    { id: 'boca-08', numero: 8, encendida: true, gustoId: 'g-8', gustoNombre: 'Menta Granizada', nivel: '1/1', color: '#10b981' },
    { id: 'boca-09', numero: 9, encendida: true, gustoId: 'g-9', gustoNombre: 'Vainilla Real', nivel: 'vacia', color: '#fef08a' },
    { id: 'boca-11', numero: 11, encendida: false, nivel: 'vacia' },
    { id: 'boca-12', numero: 12, encendida: false, nivel: 'vacia' },
  ]);

  // Catálogo de Productos para mostrador
  const productos = ref<Producto[]>([
    // Helados por peso
    { id: 'p-1', nombre: '1 KG Helado', precio: 14000, categoria: 'helados', permiteGustos: true, maxGustos: 4, colorBadge: 'bg-rose-500' },
    { id: 'p-2', nombre: '1/2 KG Helado', precio: 8000, categoria: 'helados', permiteGustos: true, maxGustos: 3, colorBadge: 'bg-pink-500' },
    { id: 'p-3', nombre: '1/4 KG Helado', precio: 4500, categoria: 'helados', permiteGustos: true, maxGustos: 3, colorBadge: 'bg-amber-500' },
    { id: 'p-4', nombre: 'Cucurucho Doble', precio: 3200, categoria: 'helados', permiteGustos: true, maxGustos: 2, colorBadge: 'bg-orange-500' },
    { id: 'p-5', nombre: 'Vaso Chico (1 bocha)', precio: 2200, categoria: 'helados', permiteGustos: true, maxGustos: 1, colorBadge: 'bg-emerald-500' },
    // Promociones vigentes
    { id: 'promo-1', nombre: '🔥 2x1 en Kilos (Miércoles)', precio: 14000, categoria: 'promociones', permiteGustos: true, maxGustos: 4, esPromo: true, colorBadge: 'bg-red-600' },
    // Cafetería y Postres
    { id: 'p-6', nombre: 'Café Espresso', precio: 1800, categoria: 'cafeteria', permiteGustos: false, colorBadge: 'bg-stone-500' },
    { id: 'p-7', nombre: 'Capuccino Especial', precio: 2500, categoria: 'cafeteria', permiteGustos: false, colorBadge: 'bg-stone-600' },
    { id: 'p-8', nombre: 'Alfajor Helado Artesanal', precio: 2800, categoria: 'postres', permiteGustos: false, colorBadge: 'bg-purple-500' },
    { id: 'p-9', nombre: 'Agua Mineral 500ml', precio: 1500, categoria: 'bebidas', permiteGustos: false, colorBadge: 'bg-cyan-500' },
  ]);

  // Carrito / Ticket actual
  const carrito = ref<ItemCarrito[]>([]);
  const tipoCliente = ref<TipoCliente>('consumidor_final');
  const descuentoManualPorc = ref<number>(0);
  const esFiscal = ref<boolean>(false); // Switch: Factura Fiscal AFIP vs Ticket Control
  const metodoPagoSeleccionado = ref<MetodoPago>('Efectivo');
  
  // Historial local de ventas de la sesión
  const ventasHistorial = ref<VentaPOS[]>([]);

  // Modal para selección táctil de gustos
  const productoParaGustos = ref<Producto | null>(null);
  const gustosSeleccionadosTemp = ref<string[]>([]);

  // Cálculos reactivos
  const gustosDisponibles = computed(() => {
    return bocasConservadora.value.filter(b => b.encendida && b.gustoNombre && b.nivel !== 'vacia');
  });

  const subtotalCarrito = computed(() => {
    return carrito.value.reduce((acc, item) => acc + item.subtotal, 0);
  });

  const porcentajeDescuento = computed(() => {
    if (tipoCliente.value === 'familiar') return 50; // Descuento familiar por defecto (configurable)
    if (tipoCliente.value === 'empleado') return 100; // Descuento de cupo empleado
    return descuentoManualPorc.value;
  });

  const montoDescuento = computed(() => {
    return Math.round((subtotalCarrito.value * porcentajeDescuento.value) / 100);
  });

  const totalFinal = computed(() => {
    return Math.max(0, subtotalCarrito.value - montoDescuento.value);
  });

  // Acciones
  function agregarProducto(prod: Producto) {
    if (prod.permiteGustos) {
      productoParaGustos.value = prod;
      gustosSeleccionadosTemp.value = [];
    } else {
      insertarItem(prod, []);
    }
  }

  function confirmarGustos() {
    if (!productoParaGustos.value) return;
    insertarItem(productoParaGustos.value, [...gustosSeleccionadosTemp.value]);
    productoParaGustos.value = null;
    gustosSeleccionadosTemp.value = [];
  }

  function cancelarGustos() {
    productoParaGustos.value = null;
    gustosSeleccionadosTemp.value = [];
  }

  function insertarItem(prod: Producto, gustos: string[]) {
    const itemExistente = carrito.value.find(
      i => i.productoId === prod.id && JSON.stringify(i.gustosSeleccionados) === JSON.stringify(gustos)
    );

    if (itemExistente) {
      itemExistente.cantidad++;
      itemExistente.subtotal = itemExistente.cantidad * itemExistente.precioUnitario;
    } else {
      carrito.value.push({
        uid: `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        productoId: prod.id,
        nombre: prod.nombre,
        precioUnitario: prod.precio,
        cantidad: 1,
        subtotal: prod.precio,
        gustosSeleccionados: gustos.length > 0 ? gustos : undefined
      });
    }
  }

  function modificarCantidad(uid: string, delta: number) {
    const item = carrito.value.find(i => i.uid === uid);
    if (!item) return;

    item.cantidad += delta;
    if (item.cantidad <= 0) {
      carrito.value = carrito.value.filter(i => i.uid !== uid);
    } else {
      item.subtotal = item.cantidad * item.precioUnitario;
    }
  }

  function limpiarCarrito() {
    carrito.value = [];
    tipoCliente.value = 'consumidor_final';
    descuentoManualPorc.value = 0;
  }

  function registrarVenta(): VentaPOS {
    const numero = ventasHistorial.value.length + 1;
    const nuevaVenta: VentaPOS = {
      id: `v-${Date.now()}`,
      codigoTicket: `TK-${String(numero).padStart(4, '0')}`,
      numeroTicket: numero,
      fecha: new Date(),
      usuarioId: cajeroActivo.value?.id || 'anon',
      usuarioNombre: cajeroActivo.value?.nombre || 'Cajero',
      clienteTipo: tipoCliente.value,
      clienteDescuentoPorc: porcentajeDescuento.value,
      subtotal: subtotalCarrito.value,
      descuento: montoDescuento.value,
      totalFinal: totalFinal.value,
      items: [...carrito.value],
      pagos: [{ medio: metodoPagoSeleccionado.value, monto: totalFinal.value }],
      esFiscal: esFiscal.value,
      estado: 'activa'
    };

    ventasHistorial.value.unshift(nuevaVenta);
    limpiarCarrito();
    return nuevaVenta;
  }

  function actualizarNivelLata(bocaId: string, nuevoNivel: BocaConservadora['nivel']) {
    const boca = bocasConservadora.value.find(b => b.id === bocaId);
    if (boca) {
      boca.nivel = nuevoNivel;
    }
  }

  return {
    tenant,
    empleados,
    cajeroActivo,
    bocasConservadora,
    productos,
    carrito,
    tipoCliente,
    descuentoManualPorc,
    esFiscal,
    metodoPagoSeleccionado,
    ventasHistorial,
    productoParaGustos,
    gustosSeleccionadosTemp,
    gustosDisponibles,
    subtotalCarrito,
    porcentajeDescuento,
    montoDescuento,
    totalFinal,
    agregarProducto,
    confirmarGustos,
    cancelarGustos,
    modificarCantidad,
    limpiarCarrito,
    registrarVenta,
    actualizarNivelLata
  };
});
