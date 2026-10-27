export type TenantConfig = {
  id: string; // Ej: 'heladeria-kopitos' o 'local-centro'
  nombreComercial: string;
  cuit?: string;
  direccion?: string;
  telefono?: string;
  jornadaCorteHora: number; // Por defecto 7 (07:00 AM)
  features: {
    pos: boolean;
    stockLatas: boolean;
    afip: boolean;
    delivery: boolean;
    checklists: boolean;
    energy: boolean;
    weather: boolean;
  };
  firebaseConfig?: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
  };
};

export type NivelLata = '1/1' | '3/4' | '1/2' | '1/4' | 'vacia';

export type BocaConservadora = {
  id: string; // ej: 'boca-01'
  numero: number;
  encendida: boolean;
  gustoId?: string;
  gustoNombre?: string;
  nivel: NivelLata;
  color?: string; // Color distintivo para la UI táctil
};

export type CategoriaProducto = 'helados' | 'cafeteria' | 'bebidas' | 'postres' | 'promociones';

export type Producto = {
  id: string;
  nombre: string;
  precio: number;
  categoria: CategoriaProducto;
  permiteGustos: boolean;
  maxGustos?: number; // Ej: 1 kg -> 4 gustos, 1/2 kg -> 3 gustos, 1/4 kg -> 3 gustos
  colorBadge?: string;
  esPromo?: boolean;
};

export type ItemCarrito = {
  uid: string; // Identificador único en la comanda
  productoId: string;
  nombre: string;
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
  gustosSeleccionados?: string[]; // Nombres de los gustos
};

export type MetodoPago = 'Efectivo' | 'Mercado Pago' | 'Tarjeta Débito' | 'Tarjeta Crédito' | 'Cuenta Corriente';

export type TipoCliente = 'consumidor_final' | 'empleado' | 'familiar';

export type Empleado = {
  id: string;
  nombre: string;
  avatar: string;
  pin: string; // PIN táctil de 4 dígitos
  rol: 'cajero' | 'supervisor' | 'dueno' | 'cadete';
  cupoMensualRestante?: number;
};

export type VentaPOS = {
  id: string;
  codigoTicket: string;
  numeroTicket: number;
  fecha: Date;
  usuarioId: string;
  usuarioNombre: string;
  clienteTipo: TipoCliente;
  clienteDescuentoPorc?: number;
  subtotal: number;
  descuento: number;
  totalFinal: number;
  items: ItemCarrito[];
  pagos: {
    medio: MetodoPago;
    monto: number;
  }[];
  esFiscal: boolean;
  estado: 'activa' | 'anulada';
  motivoAnulacion?: string;
};
