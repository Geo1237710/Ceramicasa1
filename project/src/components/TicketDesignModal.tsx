import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Save,
  RotateCcw,
  Receipt,
  GripVertical,
  Image,
  Building2,
  MapPin,
  Phone,
  Calendar,
  Hash,
  User,
  ListOrdered,
  Calculator,
  Percent,
  DollarSign,
  Type,
  MessageSquare,
  Minus,
  Trash2,
  Settings2
} from 'lucide-react';
import type {
  TicketDesignConfig,
  TicketSlot,
  TicketElementType,
  TicketAlignment,
  TicketLogoConfig,
  TicketElementStyle
} from '../lib/ticket-config';
import {
  getTicketDesignConfig,
  saveTicketDesignConfig,
  getDefaultTicketDesignConfig,
  AVAILABLE_ELEMENT_TYPES,
  createSlot
} from '../lib/ticket-config';
import type { TicketBusinessInfo } from '../lib/ticket-config';

interface TicketDesignModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ELEMENT_ICONS: Record<TicketElementType, React.ReactNode> = {
  logo: <Image className="w-4 h-4" />,
  company_name: <Building2 className="w-4 h-4" />,
  address: <MapPin className="w-4 h-4" />,
  phone: <Phone className="w-4 h-4" />,
  date: <Calendar className="w-4 h-4" />,
  ticket_number: <Hash className="w-4 h-4" />,
  client: <User className="w-4 h-4" />,
  product_list: <ListOrdered className="w-4 h-4" />,
  subtotal: <Calculator className="w-4 h-4" />,
  taxes: <Percent className="w-4 h-4" />,
  total: <DollarSign className="w-4 h-4" />,
  custom_field: <Type className="w-4 h-4" />,
  final_message: <MessageSquare className="w-4 h-4" />,
  separator: <Minus className="w-4 h-4" />,
  dashed_line: <Minus className="w-4 h-4" />,
  transaction_header: <Hash className="w-4 h-4" />,
  summary_line: <ListOrdered className="w-4 h-4" />,
  payment_line: <DollarSign className="w-4 h-4" />
};

function getElementLabel(type: TicketElementType): string {
  return AVAILABLE_ELEMENT_TYPES.find((e) => e.type === type)?.label ?? type;
}

/** Vista previa de un slot en el ticket (datos de ejemplo) */
function TicketPreviewSlot({
  slot,
  config,
  isSelected,
  onSelect,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  slotIndex
}: {
  slot: TicketSlot;
  config: TicketDesignConfig;
  isSelected: boolean;
  onSelect: () => void;
  onDragStart: (e: React.DragEvent, slotId: string) => void;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (e: React.DragEvent, index: number) => void;
  slotIndex: number;
}) {
  const style = slot.style;
  if (style?.visible === false) return null;

  const alignClass = { left: 'text-left', center: 'text-center', right: 'text-right' }[style?.alignment ?? 'center'];
  const fontSize = style?.fontSize ?? 11;
  const bold = style?.bold ? 'font-bold' : '';

  const renderContent = () => {
    switch (slot.type) {
      case 'logo':
        if (slot.logo?.dataUrl) {
          const wMm = slot.logo.widthMm ?? 55;
          const hMm = slot.logo.heightMm ?? 20;
          return (
            <img
              src={slot.logo.dataUrl}
              alt="Logo"
              style={{ width: `${wMm}mm`, height: `${hMm}mm`, objectFit: 'contain', display: 'block', margin: '0 auto' }}
            />
          );
        }
        return <div className="bg-gray-200 rounded flex items-center justify-center text-gray-500 text-xs" style={{ width: '55mm', height: '20mm' }}>Logo</div>;
      case 'company_name':
        return <span>{config.business.companyName || 'Nombre de la empresa'}</span>;
      case 'address':
        return <span className="whitespace-pre-line text-left block">{config.business.address || 'Dirección'}</span>;
      case 'phone':
        return <span>{config.business.phone || 'Teléfono'}</span>;
      case 'date':
        return <span>{new Date().toLocaleDateString('es-MX', { dateStyle: 'short' })} {new Date().toLocaleTimeString('es-MX', { timeStyle: 'short' })}</span>;
      case 'ticket_number':
        return <span># 0001</span>;
      case 'client':
        return <span>Cliente: —</span>;
      case 'product_list': {
        const pl = slot.productList;
        const showUnidad = pl?.showColumnUnidad !== false;
        return (
          <div className="text-left border-t border-b border-gray-300 py-1 my-1">
            <div className="flex justify-between gap-2 text-xs">
              <span>Producto</span>
              {pl?.showColumnCant && <span>Cant</span>}
              {showUnidad && <span>Unidad</span>}
              <span>Precio</span>
              {pl?.showColumnSubtotal && <span>Subtotal</span>}
            </div>
            <div className="flex justify-between gap-2 text-xs text-gray-600">
              <span>Ejemplo</span>
              {pl?.showColumnCant && <span>2</span>}
              {showUnidad && <span>pza</span>}
              <span>$10.00</span>
              {pl?.showColumnSubtotal && <span>$20.00</span>}
            </div>
          </div>
        );
      }
      case 'subtotal':
        return <span>Subtotal: $0.00</span>;
      case 'taxes':
        return <span>Impuestos: $0.00</span>;
      case 'total':
        return <span>TOTAL: $0.00</span>;
      case 'custom_field':
        return <span>{slot.customLabel || 'Campo'}</span>;
      case 'final_message':
        return <span>{slot.finalMessageText || '¡GRACIAS POR SU COMPRA!'}</span>;
      case 'separator':
        return <div style={{ height: `${(slot.separatorLines ?? 1) * 10}px` }} />;
      case 'dashed_line':
        return <div className="border-t border-dashed border-gray-400 my-1 w-full" />;
      case 'transaction_header':
        return (
          <div className="flex justify-between w-full text-xs">
            <span>T001-01234</span>
            <span>{new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} {new Date().toLocaleDateString('es-MX', { dateStyle: 'short' })}</span>
          </div>
        );
      case 'summary_line':
        return (
          <div className="flex justify-between w-full text-xs">
            <span>3 artículos</span>
            <span className="font-bold">TOTAL: $499.00</span>
          </div>
        );
      case 'payment_line':
        return (
          <div className="flex justify-between w-full text-xs">
            <span>Pago en efectivo:</span>
            <span>$499.00</span>
          </div>
        );
      default:
        return null;
    }
  };

  const isDraggable = slot.type !== 'product_list' || true;
  return (
    <div
      draggable={isDraggable}
      onDragStart={(e) => { e.dataTransfer.setData('text/plain', slot.id); e.dataTransfer.effectAllowed = 'move'; onDragStart(e, slot.id); }}
      onDragEnd={onDragEnd}
      onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; onDragOver(e, slotIndex); }}
      onDrop={(e) => { e.preventDefault(); onDrop(e, slotIndex); }}
      onClick={onSelect}
      className={`
        group cursor-pointer transition-all rounded px-1 py-0.5 -mx-1
        ${isSelected ? 'ring-2 ring-amber-500 bg-amber-50' : 'hover:bg-gray-100'}
      `}
      style={{
        marginTop: `${style?.marginTop ?? 4}px`,
        marginBottom: `${style?.marginBottom ?? 4}px`
      }}
    >
      <div className={`flex items-center gap-1 min-h-[20px] ${alignClass}`} style={{ fontSize: `${fontSize}px` }}>
        {isDraggable && (
          <span className="opacity-0 group-hover:opacity-50 group-drag:opacity-100 flex-shrink-0 cursor-grab active:cursor-grabbing">
            <GripVertical className="w-3 h-3" />
          </span>
        )}
        <span className={bold}>{renderContent()}</span>
      </div>
    </div>
  );
}

export default function TicketDesignModal({ isOpen, onClose }: TicketDesignModalProps) {
  const [config, setConfig] = useState<TicketDesignConfig>(() => getTicketDesignConfig());
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [draggingSlotId, setDraggingSlotId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setConfig(getTicketDesignConfig());
      setSelectedSlotId(null);
    }
  }, [isOpen]);

  const updateConfig = useCallback((updater: (c: TicketDesignConfig) => TicketDesignConfig) => {
    setConfig(updater);
  }, []);

  const addSlot = useCallback((type: TicketElementType) => {
    const newSlot = createSlot(type);
    if (type === 'company_name' && !config.business.companyName) {
      updateConfig((c) => ({ ...c, business: { ...c.business, companyName: 'Ceramicasa' } }));
    }
    updateConfig((c) => ({ ...c, slots: [...c.slots, newSlot] }));
    setSelectedSlotId(newSlot.id);
  }, [config.business.companyName, updateConfig]);

  const removeSlot = useCallback((slotId: string) => {
    updateConfig((c) => ({ ...c, slots: c.slots.filter((s) => s.id !== slotId) }));
    if (selectedSlotId === slotId) setSelectedSlotId(null);
  }, [updateConfig, selectedSlotId]);

  const updateSlot = useCallback((slotId: string, partial: Partial<TicketSlot>) => {
    updateConfig((c) => ({
      ...c,
      slots: c.slots.map((s) => (s.id === slotId ? { ...s, ...partial } : s))
    }));
  }, [updateConfig]);

  const moveSlot = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    updateConfig((c) => {
      const s = [...c.slots];
      const [removed] = s.splice(fromIndex, 1);
      let insertIndex = toIndex;
      if (fromIndex < toIndex) insertIndex = toIndex - 1;
      s.splice(insertIndex, 0, removed);
      return { ...c, slots: s };
    });
  }, [updateConfig]);

  const handleDropFromList = useCallback((e: React.DragEvent, atIndex: number) => {
    e.preventDefault();
    setDragOverIndex(null);
    const type = e.dataTransfer.getData('application/element-type') as TicketElementType;
    if (type && AVAILABLE_ELEMENT_TYPES.some((x) => x.type === type)) {
      const newSlot = createSlot(type);
      updateConfig((c) => {
        const slots = [...c.slots];
        slots.splice(atIndex, 0, newSlot);
        return { ...c, slots };
      });
      setSelectedSlotId(newSlot.id);
      return;
    }
    const slotId = e.dataTransfer.getData('text/plain');
    if (slotId) {
      const fromIndex = config.slots.findIndex((s) => s.id === slotId);
      if (fromIndex >= 0) moveSlot(fromIndex, atIndex);
    }
  }, [config.slots, moveSlot, updateConfig]);

  const handleDragStartSlot = useCallback((_e: React.DragEvent, _slotId: string) => {
    setDraggingSlotId(_slotId);
  }, []);

  const handleDragEnd = useCallback(() => {
    setDraggingSlotId(null);
    setDragOverIndex(null);
  }, []);

  const selectedSlot = config.slots.find((s) => s.id === selectedSlotId);

  const handleSave = () => {
    saveTicketDesignConfig(config);
    onClose();
  };

  const handleReset = () => {
    setConfig(getDefaultTicketDesignConfig());
    setSelectedSlotId(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
              <Receipt className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Constructor de ticket</h2>
              <p className="text-sm text-gray-500">Arrastra elementos y configura la vista de impresión</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
              title="Restaurar por defecto"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
            <button type="button" onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Three panels */}
        <div className="flex-1 flex min-h-0">
          {/* Panel izquierdo – Elementos disponibles */}
          <div className="w-56 border-r border-gray-200 flex flex-col flex-shrink-0 bg-gray-50/50">
            <div className="p-3 border-b border-gray-200">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Elementos</h3>
              <p className="text-xs text-gray-400 mt-0.5">Arrastra al ticket para agregar</p>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {AVAILABLE_ELEMENT_TYPES.map(({ type, label }) => (
                <div
                  key={type}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/element-type', type);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-200 shadow-sm cursor-grab active:cursor-grabbing hover:border-amber-300 hover:shadow transition-all text-sm text-gray-700"
                >
                  <span className="text-amber-600">{ELEMENT_ICONS[type]}</span>
                  <span className="truncate">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Panel central – Vista previa del ticket */}
          <div className="flex-1 flex flex-col min-w-0 bg-gray-100/50">
            <div className="p-3 border-b border-gray-200 flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Vista previa</h3>
              <label className="flex items-center gap-2 text-xs text-gray-600">
                <span>Ancho (mm):</span>
                <input
                  type="number"
                  min={58}
                  max={112}
                  value={config.paperWidthMm}
                  onChange={(e) => updateConfig((c) => ({ ...c, paperWidthMm: Number(e.target.value) || 80 }))}
                  className="w-14 px-2 py-1 border border-gray-200 rounded text-gray-900"
                />
              </label>
            </div>
            <div className="flex-1 overflow-auto p-4 flex justify-center">
              <div
                className="bg-white shadow-lg rounded-lg p-3 transition-all"
                style={{ width: `${config.paperWidthMm}mm`, minWidth: '200px', maxWidth: '100%' }}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
                onDrop={(e) => {
                  e.preventDefault();
                  const type = e.dataTransfer.getData('application/element-type') as TicketElementType;
                  if (type) addSlot(type);
                }}
              >
                {config.slots.length === 0 ? (
                  <div
                    className="border-2 border-dashed border-gray-300 rounded-lg py-12 text-center text-gray-400 text-sm"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); const t = e.dataTransfer.getData('application/element-type'); if (t) addSlot(t as TicketElementType); }}
                  >
                    Arrastra aquí los elementos del ticket
                  </div>
                ) : (
                  <div className="font-mono text-black space-y-0">
                    {config.slots.map((slot, index) => (
                      <div
                        key={slot.id}
                        onDragOver={(e) => { e.preventDefault(); setDragOverIndex(index); }}
                        onDragLeave={() => setDragOverIndex(null)}
                        onDrop={(e) => handleDropFromList(e, index)}
                        className={dragOverIndex === index ? 'ring-2 ring-amber-400 ring-inset rounded' : ''}
                      >
                        <TicketPreviewSlot
                          slot={slot}
                          config={config}
                          isSelected={selectedSlotId === slot.id}
                          onSelect={() => setSelectedSlotId(slot.id)}
                          onDragStart={handleDragStartSlot}
                          onDragEnd={handleDragEnd}
                          onDragOver={(_, i) => setDragOverIndex(i)}
                          onDrop={(ev, i) => handleDropFromList(ev, i)}
                          slotIndex={index}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Panel derecho – Configuración del elemento seleccionado */}
          <div className="w-72 border-l border-gray-200 flex flex-col flex-shrink-0 bg-white">
            <div className="p-3 border-b border-gray-200">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                <Settings2 className="w-4 h-4" />
                Configuración
              </h3>
              {selectedSlot ? (
                <p className="text-sm text-gray-700 mt-1">{getElementLabel(selectedSlot.type)}</p>
              ) : (
                <p className="text-xs text-gray-400 mt-1">Selecciona un elemento en la vista previa</p>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {selectedSlot ? (
                <ElementConfigPanel
                  slot={selectedSlot}
                  config={config}
                  business={config.business}
                  onUpdate={(partial) => updateSlot(selectedSlot.id, partial)}
                  onBusinessChange={(partial) => updateConfig((c) => ({ ...c, business: { ...c.business, ...partial } }))}
                  onRemove={() => removeSlot(selectedSlot.id)}
                />
              ) : (
                <div className="text-sm text-gray-400 text-center py-8">
                  Haz clic en un elemento del ticket para editarlo
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-4 border-t border-gray-200 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-3 rounded-xl font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 flex-1 px-4 py-3 rounded-xl font-medium bg-amber-600 text-white hover:bg-amber-700 transition-colors"
          >
            <Save className="w-4 h-4" />
            Guardar diseño
          </button>
        </div>
      </div>
    </div>
  );
}

/** Panel de configuración según el tipo de elemento */
function ElementConfigPanel({
  slot,
  config,
  business,
  onUpdate,
  onBusinessChange,
  onRemove
}: {
  slot: TicketSlot;
  config: TicketDesignConfig;
  business: TicketBusinessInfo;
  onUpdate: (partial: Partial<TicketSlot>) => void;
  onBusinessChange: (partial: Partial<TicketBusinessInfo>) => void;
  onRemove: () => void;
}) {
  const style = slot.style ?? {};
  const setStyle = (partial: Partial<TicketElementStyle>) => onUpdate({ style: { ...style, ...partial } });

  return (
    <div className="space-y-4">
      {/* Visible */}
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={style.visible !== false}
          onChange={(e) => setStyle({ visible: e.target.checked })}
          className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
        />
        <span className="text-sm text-gray-700">Mostrar en ticket</span>
      </label>

      {slot.type === 'logo' && (
        <>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Imagen del logo</label>
            <input
              type="file"
              accept="image/*"
              className="block w-full text-sm text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-amber-50 file:text-amber-700"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const r = new FileReader();
                  r.onload = () => onUpdate({ logo: { ...slot.logo!, dataUrl: r.result as string } });
                  r.readAsDataURL(f);
                }
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Ancho (mm)</label>
              <input
                type="number"
                min={20}
                max={80}
                step={1}
                value={slot.logo?.widthMm ?? 55}
                onChange={(e) => onUpdate({ logo: { ...slot.logo!, widthMm: Number(e.target.value) || 55 } })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Alto (mm)</label>
              <input
                type="number"
                min={8}
                max={40}
                step={1}
                value={slot.logo?.heightMm ?? 20}
                onChange={(e) => onUpdate({ logo: { ...slot.logo!, heightMm: Number(e.target.value) || 20 } })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Alineación</label>
            <select
              value={slot.logo?.alignment ?? 'center'}
              onChange={(e) => onUpdate({ logo: { ...slot.logo!, alignment: e.target.value as TicketAlignment } })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
            >
              <option value="left">Izquierda</option>
              <option value="center">Centro</option>
              <option value="right">Derecha</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Margen arriba (px)</label>
              <input
                type="number"
                min={0}
                max={30}
                step={1}
                value={slot.logo?.marginTop ?? 2}
                onChange={(e) => onUpdate({ logo: { ...slot.logo!, marginTop: Number(e.target.value) || 0 } })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Margen abajo (px)</label>
              <input
                type="number"
                min={0}
                max={30}
                step={1}
                value={slot.logo?.marginBottom ?? 8}
                onChange={(e) => onUpdate({ logo: { ...slot.logo!, marginBottom: Number(e.target.value) || 0 } })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
              />
            </div>
          </div>
        </>
      )}

      {['company_name', 'address', 'phone'].includes(slot.type) && (
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            {slot.type === 'company_name' ? 'Nombre' : slot.type === 'address' ? 'Dirección' : 'Teléfono'}
          </label>
          <input
            type="text"
            value={
              slot.type === 'company_name'
                ? business.companyName
                : slot.type === 'address'
                  ? business.address
                  : business.phone
            }
            onChange={(e) => {
              const key = slot.type === 'company_name' ? 'companyName' : slot.type === 'address' ? 'address' : 'phone';
              onBusinessChange({ [key]: e.target.value });
            }}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
          />
        </div>
      )}

      {slot.type !== 'logo' && slot.type !== 'separator' && (
        <>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Tamaño de texto (px)</label>
            <input
              type="number"
              min={7}
              max={24}
              step={1}
              value={style.fontSize ?? 11}
              onChange={(e) => setStyle({ fontSize: Number(e.target.value) || 11 })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Alineación</label>
            <select
              value={style.alignment ?? 'center'}
              onChange={(e) => setStyle({ alignment: e.target.value as TicketAlignment })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
            >
              <option value="left">Izquierda</option>
              <option value="center">Centro</option>
              <option value="right">Derecha</option>
            </select>
          </div>
          {slot.type !== 'product_list' && (
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={style.bold ?? false}
                onChange={(e) => setStyle({ bold: e.target.checked })}
                className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
              />
              <span className="text-sm text-gray-700">Texto resaltado (negrita)</span>
            </label>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Margen arriba (px)</label>
              <input
                type="number"
                min={0}
                max={30}
                step={1}
                value={style.marginTop ?? 4}
                onChange={(e) => setStyle({ marginTop: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Margen abajo (px)</label>
              <input
                type="number"
                min={0}
                max={30}
                step={1}
                value={style.marginBottom ?? 4}
                onChange={(e) => setStyle({ marginBottom: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
              />
            </div>
          </div>
        </>
      )}

      {slot.type === 'product_list' && slot.productList && (
        <>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Tamaño tabla (px)</label>
            <input
              type="number"
              min={9}
              max={16}
              step={1}
              value={slot.productList.fontSize}
              onChange={(e) => onUpdate({ productList: { ...slot.productList!, fontSize: Number(e.target.value) || 11 } })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
            />
          </div>
          {['Descripción', 'Cantidad', 'Unidad', 'Precio', 'Subtotal'].map((label, i) => {
            const key = ['showColumnDesc', 'showColumnCant', 'showColumnUnidad', 'showColumnPrecio', 'showColumnSubtotal'][i] as keyof typeof slot.productList;
            return (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={slot.productList![key] as boolean}
                  onChange={(e) => onUpdate({ productList: { ...slot.productList!, [key]: e.target.checked } })}
                  className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                <span className="text-sm text-gray-700">{label}</span>
              </label>
            );
          })}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={slot.productList.showBrandInDesc}
              onChange={(e) => onUpdate({ productList: { ...slot.productList!, showBrandInDesc: e.target.checked } })}
              className="rounded border-gray-300 text-amber-600 focus:ring-amber-500"
            />
            <span className="text-sm text-gray-700">Incluir marca en descripción</span>
          </label>
        </>
      )}

      {slot.type === 'final_message' && (
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Mensaje</label>
          <input
            type="text"
            value={slot.finalMessageText ?? ''}
            onChange={(e) => onUpdate({ finalMessageText: e.target.value })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
            placeholder="Gracias por su compra"
          />
        </div>
      )}

      {slot.type === 'custom_field' && (
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Etiqueta del campo</label>
          <input
            type="text"
            value={slot.customLabel ?? ''}
            onChange={(e) => onUpdate({ customLabel: e.target.value })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
            placeholder="Campo personalizado"
          />
        </div>
      )}

      {slot.type === 'separator' && (
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Líneas en blanco</label>
          <input
            type="number"
            min={1}
            max={8}
            step={1}
            value={slot.separatorLines ?? 1}
            onChange={(e) => onUpdate({ separatorLines: Number(e.target.value) || 1 })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
          />
        </div>
      )}

      <button
        type="button"
        onClick={onRemove}
        className="w-full flex items-center justify-center gap-2 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
      >
        <Trash2 className="w-4 h-4" />
        Quitar del ticket
      </button>
    </div>
  );
}
