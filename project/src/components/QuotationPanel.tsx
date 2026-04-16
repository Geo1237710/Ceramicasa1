import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, ShoppingCart, Printer } from 'lucide-react';
import { useQuotation } from '../hooks/useQuotation';
import { printSaleTicket } from '../lib/ticket-print';

interface QuotationPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function QuotationPanel({ isOpen, onClose }: QuotationPanelProps) {
  const { quotation, updateQuantity, removeItem, clearQuotation } = useQuotation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleQuantityEdit = (id: string, currentCantidad: number) => {
    setEditingId(id);
    setEditValue(currentCantidad.toString());
  };

  const handleQuantitySubmit = (id: string) => {
    const newCantidad = parseInt(editValue);
    if (!isNaN(newCantidad) && newCantidad > 0) {
      updateQuantity(id, newCantidad);
    }
    setEditingId(null);
    setEditValue('');
  };

  const handleQuantityCancel = () => {
    setEditingId(null);
    setEditValue('');
  };

  const handleKeyPress = (e: React.KeyboardEvent, id: string) => {
    if (e.key === 'Enter') {
      handleQuantitySubmit(id);
    } else if (e.key === 'Escape') {
      handleQuantityCancel();
    }
  };

  const handleClearQuotation = () => {
    if (showClearConfirm) {
      clearQuotation();
      setShowClearConfirm(false);
    } else {
      setShowClearConfirm(true);
      setTimeout(() => setShowClearConfirm(false), 3000);
    }
  };

  if (!isOpen) return null;

  const quotationItems = quotation.items || [];
  const total = quotationItems.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);

  return (
    <>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
              <ShoppingCart className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Cotización Actual</h2>
              <p className="text-sm text-gray-500">
                {quotationItems.reduce((sum, item) => sum + item.cantidad, 0)} {quotationItems.reduce((sum, item) => sum + item.cantidad, 0) === 1 ? 'producto' : 'productos'} ({quotationItems.length} {quotationItems.length === 1 ? 'tipo' : 'tipos'})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {quotationItems.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No hay productos en la cotización
                </h3>
                <p className="text-gray-500">
                  Busca y selecciona productos para agregarlos automáticamente
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Products List */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="space-y-4">
                  {quotationItems.map((item) => (
                    <div
                      key={item.id}
                      className="bg-gray-50 rounded-xl p-4 flex items-center gap-4"
                    >
                      {/* Product Info */}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 truncate">
                          {item.nombre}
                        </h4>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                          {item.clave && (
                            <span className="bg-white px-2 py-1 rounded-md font-mono">
                              {item.clave}
                            </span>
                          )}
                          <span>{item.brand_name}</span>
                          <span className="font-medium text-gray-900">
                            ${item.precio.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.id, Math.max(1, item.cantidad - 1))}
                          className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
                        >
                          <Minus className="w-4 h-4 text-gray-600" />
                        </button>

                        {editingId === item.id ? (
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => handleKeyPress(e, item.id)}
                            onBlur={() => handleQuantitySubmit(item.id)}
                            className="w-16 h-8 text-center border border-red-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                            min="1"
                            autoFocus
                          />
                        ) : (
                          <button
                            onClick={() => handleQuantityEdit(item.id, item.cantidad)}
                            className="w-16 h-8 text-center bg-white border border-gray-200 rounded-lg hover:border-red-300 transition-colors font-medium"
                          >
                            {item.cantidad}
                          </button>
                        )}

                        <button
                          onClick={() => updateQuantity(item.id, item.cantidad + 1)}
                          className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
                        >
                          <Plus className="w-4 h-4 text-gray-600" />
                        </button>
                      </div>

                      {/* Subtotal */}
                      <div className="text-right min-w-0">
                        <div className="font-bold text-gray-900">
                          ${(item.precio * item.cantidad).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </div>
                        <div className="text-xs text-gray-500">
                          {item.cantidad} × ${item.precio.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </div>
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => removeItem(item.id)}
                        className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="border-t border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="text-2xl font-bold text-gray-900">
                    Total: ${total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </div>
                  <div className="text-sm text-gray-500">
                    {quotationItems.reduce((sum, item) => sum + item.cantidad, 0)} productos totales
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => printSaleTicket(quotation)}
                    className="flex-1 px-4 py-3 rounded-xl font-medium transition-all bg-gray-800 text-white hover:bg-gray-700 flex items-center justify-center gap-2"
                    title="Imprimir ticket en impresora térmica (ej. Epson TM-T20III)"
                  >
                    <Printer className="w-5 h-5" />
                    Imprimir ticket
                  </button>
                  <button
                    onClick={handleClearQuotation}
                    className={`flex-1 px-4 py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 ${
                      showClearConfirm
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {showClearConfirm ? 'Confirmar Limpieza' : 'Limpiar Cotización'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      </div>
    </>
  );
}