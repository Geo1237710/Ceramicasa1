/** Tipos de elementos que pueden aparecer en el ticket */
export type TicketElementType =
  | 'logo'
  | 'company_name'
  | 'address'
  | 'phone'
  | 'date'
  | 'ticket_number'
  | 'client'
  | 'product_list'
  | 'subtotal'
  | 'taxes'
  | 'total'
  | 'custom_field'
  | 'final_message'
  | 'separator'
  | 'dashed_line'
  | 'transaction_header'
  | 'summary_line'
  | 'payment_line';

/** Alineación de texto o bloque */
export type TicketAlignment = 'left' | 'center' | 'right';

/** Configuración común de un elemento de texto */
export interface TicketElementStyle {
  fontSize: number;
  alignment: TicketAlignment;
  bold: boolean;
  marginTop: number;
  marginBottom: number;
  visible: boolean;
}

/** Configuración del logo */
export interface TicketLogoConfig {
  dataUrl?: string;
  /** Ancho en mm (ej. 55 para ticket 80mm) */
  widthMm: number;
  /** Alto en mm para impresión precisa */
  heightMm: number;
  alignment: TicketAlignment;
  marginTop: number;
  marginBottom: number;
  visible: boolean;
}

/** Elemento colocado en el ticket (orden y tipo + config) */
export interface TicketSlot {
  id: string;
  type: TicketElementType;
  style: Partial<TicketElementStyle> & { visible?: boolean };
  /** Solo para logo */
  logo?: TicketLogoConfig;
  /** Solo para product_list: columnas a mostrar */
  productList?: {
    showColumnDesc: boolean;
    showColumnCant: boolean;
    showColumnUnidad: boolean;
    showColumnPrecio: boolean;
    showColumnSubtotal: boolean;
    showBrandInDesc: boolean;
    fontSize: number;
  };
  /** Solo para custom_field */
  customLabel?: string;
  /** Solo para final_message */
  finalMessageText?: string;
  /** Solo para separator: número de líneas en blanco */
  separatorLines?: number;
}

/** Datos de negocio (encabezado) */
export interface TicketBusinessInfo {
  companyName: string;
  address: string;
  phone: string;
}

/** Configuración completa del diseño del ticket */
export interface TicketDesignConfig {
  paperWidthMm: number;
  business: TicketBusinessInfo;
  /** Logo global (si no se usa slot tipo logo, se puede tener uno por defecto) */
  logo?: TicketLogoConfig;
  /** Orden y configuración de cada elemento en el ticket */
  slots: TicketSlot[];
}

const STORAGE_KEY = 'ceramicasa_ticket_design';

function defaultLogoConfig(): TicketLogoConfig {
  return {
    widthMm: 55,
    heightMm: 20,
    alignment: 'center',
    marginTop: 2,
    marginBottom: 8,
    visible: true
  };
}

function defaultStyle(): TicketElementStyle {
  return {
    fontSize: 11,
    alignment: 'center',
    bold: false,
    marginTop: 4,
    marginBottom: 4,
    visible: true
  };
}

function defaultProductList() {
  return {
    showColumnDesc: true,
    showColumnCant: true,
    showColumnUnidad: true,
    showColumnPrecio: true,
    showColumnSubtotal: true,
    showBrandInDesc: true,
    fontSize: 11
  };
}

/** Lista de productos estilo POS: solo descripción + precio (como ticket de referencia) */
function defaultProductListReceiptStyle() {
  return {
    showColumnDesc: true,
    showColumnCant: false,
    showColumnUnidad: true,
    showColumnPrecio: true,
    showColumnSubtotal: false,
    showBrandInDesc: true,
    fontSize: 11
  };
}

/** Slots por defecto: estilo ticket POS (logo, empresa, líneas punteadas, transacción, productos, total, pago, gracias) */
export function getDefaultSlots(): TicketSlot[] {
  return [
    { id: 's1', type: 'logo', style: { ...defaultStyle() }, logo: defaultLogoConfig() },
    { id: 's2', type: 'company_name', style: { ...defaultStyle(), fontSize: 14, bold: true, alignment: 'center' } },
    { id: 's3', type: 'address', style: { ...defaultStyle(), fontSize: 9, alignment: 'left' } },
    { id: 's4', type: 'dashed_line', style: defaultStyle() },
    { id: 's5', type: 'transaction_header', style: defaultStyle() },
    { id: 's6', type: 'dashed_line', style: defaultStyle() },
    { id: 's7', type: 'product_list', style: defaultStyle(), productList: defaultProductListReceiptStyle() },
    { id: 's8', type: 'dashed_line', style: defaultStyle() },
    { id: 's9', type: 'summary_line', style: defaultStyle() },
    { id: 's10', type: 'payment_line', style: defaultStyle() },
    { id: 's11', type: 'final_message', style: { ...defaultStyle(), fontSize: 12, bold: true, alignment: 'center' }, finalMessageText: '¡GRACIAS POR SU COMPRA!' }
  ];
}

const defaultConfig: TicketDesignConfig = {
  paperWidthMm: 80,
  business: {
    companyName: 'Ceramicasa',
    address: '',
    phone: ''
  },
  slots: getDefaultSlots()
};

/** Lista de tipos de elementos disponibles para agregar (panel izquierdo) */
export const AVAILABLE_ELEMENT_TYPES: { type: TicketElementType; label: string }[] = [
  { type: 'logo', label: 'Logo de la empresa' },
  { type: 'company_name', label: 'Nombre de la empresa' },
  { type: 'address', label: 'Dirección / RFC' },
  { type: 'phone', label: 'Teléfono' },
  { type: 'date', label: 'Fecha' },
  { type: 'ticket_number', label: 'Número de ticket' },
  { type: 'client', label: 'Cliente' },
  { type: 'dashed_line', label: 'Línea punteada' },
  { type: 'transaction_header', label: 'Nº ticket + Fecha (una línea)' },
  { type: 'product_list', label: 'Lista de productos' },
  { type: 'subtotal', label: 'Subtotal' },
  { type: 'taxes', label: 'Impuestos' },
  { type: 'total', label: 'Total' },
  { type: 'summary_line', label: 'X artículos + TOTAL' },
  { type: 'payment_line', label: 'Pago en efectivo' },
  { type: 'custom_field', label: 'Campo personalizado' },
  { type: 'final_message', label: 'Mensaje final' },
  { type: 'separator', label: 'Separador / espacio' }
];

export function getTicketDesignConfig(): TicketDesignConfig {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<TicketDesignConfig> & { storeName?: string };
      // Migrar formato antiguo (storeName en raíz) a business
      const business = parsed.business
        ? { ...defaultConfig.business, ...parsed.business }
        : { ...defaultConfig.business, companyName: parsed.storeName ?? defaultConfig.business.companyName };
      const merged: TicketDesignConfig = {
        paperWidthMm: parsed.paperWidthMm ?? defaultConfig.paperWidthMm,
        business,
        logo: parsed.logo ?? defaultConfig.logo,
        slots: Array.isArray(parsed.slots) && parsed.slots.length > 0
          ? parsed.slots.map((s: Partial<TicketSlot>) => ({
              ...s,
              style: { ...defaultStyle(), ...s.style },
              logo: s.type === 'logo' ? { ...defaultLogoConfig(), ...s.logo } : undefined,
              productList: s.type === 'product_list' ? { ...defaultProductList(), ...s.productList } : undefined,
              separatorLines: s.type === 'separator' ? (s.separatorLines ?? 1) : undefined,
              finalMessageText: s.type === 'final_message' ? (s.finalMessageText ?? 'Gracias por su compra') : undefined
            })) as TicketSlot[]
          : defaultConfig.slots
      };
      return merged;
    }
  } catch (e) {
    console.warn('Error loading ticket config:', e);
  }
  return { ...defaultConfig, slots: getDefaultSlots() };
}

export function saveTicketDesignConfig(config: TicketDesignConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('Error saving ticket config:', e);
  }
}

export function getDefaultTicketDesignConfig(): TicketDesignConfig {
  return {
    ...defaultConfig,
    slots: getDefaultSlots()
  };
}

/** Crea un nuevo slot para agregar al ticket */
export function createSlot(type: TicketElementType): TicketSlot {
  const id = `slot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const base: TicketSlot = { id, type, style: { ...defaultStyle() } };
  if (type === 'logo') base.logo = defaultLogoConfig();
  if (type === 'product_list') base.productList = defaultProductList();
  if (type === 'separator') base.separatorLines = 1;
  if (type === 'final_message') base.finalMessageText = '¡GRACIAS POR SU COMPRA!';
  if (type === 'company_name') base.style = { ...defaultStyle(), fontSize: 14, bold: true, alignment: 'center' };
  if (type === 'total') base.style = { ...defaultStyle(), alignment: 'right', fontSize: 13, bold: true };
  if (type === 'subtotal' || type === 'taxes') base.style = { ...defaultStyle(), alignment: 'right' };
  if (type === 'address') base.style = { ...defaultStyle(), fontSize: 9, alignment: 'left' };
  return base;
}
