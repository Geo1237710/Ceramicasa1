import React, { useState, useMemo } from 'react';
import { X } from 'lucide-react';

interface Product {
  id: string;
  nombre: string;
  clave: string | null;
  medida: string | null;
  precio: number;
}

interface MeasureFilterModalProps {
  products: Product[];
  onConfirm: (selectedProducts: Product[]) => void;
  onClose: () => void;
}

export default function MeasureFilterModal({ products, onConfirm, onClose }: MeasureFilterModalProps) {
  const [selectedMeasures, setSelectedMeasures] = useState<Set<string>>(new Set());

  const availableMeasures = useMemo(() => {
    const measures = new Set<string>();
    products.forEach(product => {
      if (product.medida) {
        measures.add(product.medida);
      }
    });
    return Array.from(measures).sort();
  }, [products]);

  const hasProductsWithoutMeasure = useMemo(() => {
    return products.some(p => !p.medida);
  }, [products]);

  const handleMeasureToggle = (measure: string) => {
    const newSelected = new Set(selectedMeasures);
    if (newSelected.has(measure)) {
      newSelected.delete(measure);
    } else {
      newSelected.add(measure);
    }
    setSelectedMeasures(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedMeasures.size === availableMeasures.length) {
      setSelectedMeasures(new Set());
    } else {
      setSelectedMeasures(new Set(availableMeasures));
    }
  };

  const handleConfirm = () => {
    if (selectedMeasures.size === 0) {
      alert('Selecciona al menos una medida');
      return;
    }

    const filtered = products.filter(p => p.medida && selectedMeasures.has(p.medida));

    if (filtered.length === 0) {
      alert('No hay productos con las medidas seleccionadas');
      return;
    }

    onConfirm(filtered);
  };

  const totalProducts = products.length;
  const productsWithMeasure = products.filter(p => p.medida).length;
  const selectedCount = products.filter(p => p.medida && selectedMeasures.has(p.medida)).length;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900">Filtrar por Medida</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
            <p>Total de productos: <strong>{totalProducts}</strong></p>
            <p>Con medida definida: <strong>{productsWithMeasure}</strong></p>
            {hasProductsWithoutMeasure && (
              <p className="mt-2 text-xs">Nota: {totalProducts - productsWithMeasure} producto(s) no tienen medida definida</p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-gray-700">Medidas disponibles</label>
              {availableMeasures.length > 0 && (
                <button
                  onClick={handleSelectAll}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  {selectedMeasures.size === availableMeasures.length ? 'Desseleccionar todo' : 'Seleccionar todo'}
                </button>
              )}
            </div>

            {availableMeasures.length === 0 ? (
              <p className="text-gray-500 text-sm py-4 text-center">
                No hay medidas definidas en esta marca
              </p>
            ) : (
              <div className="border border-gray-200 rounded-lg divide-y max-h-64 overflow-y-auto">
                {availableMeasures.map(measure => {
                  const count = products.filter(p => p.medida === measure).length;
                  const isSelected = selectedMeasures.has(measure);

                  return (
                    <label
                      key={measure}
                      className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleMeasureToggle(measure)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 cursor-pointer"
                      />
                      <div className="flex-1">
                        <span className="text-gray-900 font-medium">{measure}</span>
                        <span className="text-gray-500 text-sm ml-2">({count})</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {selectedCount > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-800">
              Se generarán etiquetas para <strong>{selectedCount}</strong> producto(s)
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 p-4 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={selectedMeasures.size === 0}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            Generar Etiquetas ({selectedCount})
          </button>
        </div>
      </div>
    </div>
  );
}
