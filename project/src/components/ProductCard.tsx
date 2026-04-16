import React, { useState } from 'react';
import { MoreVertical, Edit, Trash2, Upload, Eye, MoreHorizontal, Plus, QrCode } from 'lucide-react';
import { Product } from '../lib/supabase';
import { useQuotation } from '../hooks/useQuotation';
import { handleImageError } from '../lib/utils';
import ProductLabelModal from './ProductLabelModal';

interface ProductCardProps {
  product: Product & { showDetails?: boolean };
  isSelected?: boolean;
  onSelect?: (id: string) => void;
  onEdit?: (product: any) => void;
  onDelete?: (id: string) => void;
  onViewDetails?: (product: any) => void;
  isAdmin?: boolean;
  brandName?: string;
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isSelected = false,
  onSelect,
  onEdit,
  onDelete,
  onViewDetails,
  isAdmin = false,
  brandName
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [showLabelModal, setShowLabelModal] = useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const { addProduct } = useQuotation();

  // Cerrar menú al hacer clic fuera
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  const handleMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu(!showMenu);
  };

  const handleViewDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    onViewDetails?.(product);
    setShowMenu(false);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit?.(product);
    setShowMenu(false);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(product.id);
    }
    setShowMenu(false);
  };

  const handleSelect = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onSelect) {
      onSelect(product.id);
    }
  };
  
  const handleAddToQuotation = (e: React.MouseEvent) => {
    e.stopPropagation();
    addProduct(product, brandName);
    setShowMenu(false);
  };

  const handleGenerateLabel = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowLabelModal(true);
    setShowMenu(false);
  };

  return (
    <>
      <div className="card-premium hover-lift hover:shadow-copper relative group">
        {/* Header with checkbox and menu */}
        <div className="flex items-center justify-between p-3 sm:p-4 pb-2 sm:pb-3">
          {isAdmin ? (
            <input
              type="checkbox"
              checked={isSelected}
              onChange={handleSelect}
              className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 border-neutral-300 rounded focus:ring-red-500/20"
            />
          ) : (
            <div className="w-4 h-4 sm:w-5 sm:h-5"></div>
          )}
          <div className="relative">
            <button
              onClick={handleMenuClick}
              className="text-neutral-400 hover:text-neutral-600 p-1 sm:p-2 rounded-lg hover:bg-neutral-100 transition-all duration-200"
            >
              <MoreHorizontal className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Dropdown Menu */}
            {showMenu && (
              <div
                ref={menuRef}
                className="absolute right-0 top-8 sm:top-10 bg-white rounded-lg sm:rounded-xl shadow-premium-lg border border-neutral-200/50 z-50 min-w-[160px] sm:min-w-[180px] slide-up"
              >
                <button
                  onClick={handleViewDetails}
                  className="w-full flex items-center space-x-2 sm:space-x-3 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-neutral-700 hover:bg-neutral-50 first:rounded-t-lg sm:first:rounded-t-xl transition-all duration-200 font-medium"
                >
                  <Eye className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Ver detalles</span>
                </button>
                <button
                  onClick={handleAddToQuotation}
                  className="w-full flex items-center space-x-2 sm:space-x-3 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-red-600 hover:bg-red-50 transition-all duration-200 font-medium"
                >
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Agregar a cotización</span>
                </button>
                {isAdmin && (
                  <button
                    onClick={handleGenerateLabel}
                    className="w-full flex items-center space-x-2 sm:space-x-3 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-neutral-700 hover:bg-neutral-50 transition-all duration-200 font-medium"
                  >
                    <QrCode className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Generar Etiqueta QR</span>
                  </button>
                )}
                {isAdmin && onEdit && (
                  <button
                    onClick={handleEdit}
                    className="w-full flex items-center space-x-2 sm:space-x-3 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-neutral-700 hover:bg-neutral-50 transition-all duration-200 font-medium"
                  >
                    <Edit className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Editar producto</span>
                  </button>
                )}
                {isAdmin && onDelete && (
                  <button
                    onClick={handleDelete}
                    className="w-full flex items-center space-x-2 sm:space-x-3 px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-red-600 hover:bg-red-50 last:rounded-b-lg sm:last:rounded-b-xl transition-all duration-200 font-medium"
                  >
                    <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Eliminar producto</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Main Content: Image + Info in horizontal layout */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 p-3 sm:p-4 pt-0">
          {/* Product Image - Left Side */}
          <div className="w-full sm:w-40 md:w-44 lg:w-48 flex-shrink-0">
            <div
              className="product-image-container aspect-square cursor-pointer"
              onClick={handleViewDetails}
            >
              {product.imagen_url ? (
                <img
                  src={product.imagen_url}
                  alt={product.nombre}
                  className="product-image"
                  onError={(e) => handleImageError(e, 'md')}
                />
              ) : (
                <div className="w-full h-full bg-neutral-100 flex items-center justify-center rounded-lg sm:rounded-xl">
                  <div className="text-center text-neutral-500">
                    <Upload className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-1 sm:mb-2" />
                    <span className="text-xs font-medium">Sin imagen</span>
                  </div>
                </div>
              )}

              {/* Hover overlay */}
              <div className="product-overlay flex items-center justify-center rounded-lg sm:rounded-xl">
                <div className="bg-white/95 text-neutral-900 px-2 py-1 sm:px-3 sm:py-2 rounded-lg text-xs font-semibold flex items-center space-x-1 shadow-premium">
                  <Eye className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span>Ver detalles</span>
                </div>
              </div>

              {product.showDetails && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg sm:rounded-xl">
                  <span className="bg-white text-neutral-900 px-2 py-1 sm:px-3 sm:py-2 rounded-lg text-xs font-semibold shadow-premium">
                    Ver detalles
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Product Info - Right Side */}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-neutral-900 mb-2 text-sm sm:text-base md:text-lg leading-tight line-clamp-2" style={{ fontFamily: 'SF Pro Display, sans-serif' }}>{product.nombre}</h3>

            <div className="mb-3">
              <p className="text-lg sm:text-xl md:text-2xl font-bold text-red-600" style={{ fontFamily: 'SF Pro Display, sans-serif' }}>${(product.precio ?? 0).toFixed(2)}</p>
              {product.clave && (
                <div className="flex items-center mt-1">
                  <span className="text-neutral-500 font-medium text-xs sm:text-sm mr-1">Clave:</span>
                  <span className="text-sm sm:text-base font-semibold text-neutral-900 font-mono">{product.clave}</span>
                </div>
              )}
            </div>

            <div className="space-y-1 sm:space-y-1.5 text-xs">
              {product.departamento && (
                <div className="flex justify-between">
                  <span className="text-neutral-500 font-medium">Departamento:</span>
                  <span className="text-neutral-900 font-semibold truncate ml-2">{product.departamento}</span>
                </div>
              )}

              {product.medida && (
                <div className="flex justify-between">
                  <span className="text-neutral-500 font-medium">Medida:</span>
                  <span className="text-neutral-900 font-semibold truncate ml-2">{product.medida}</span>
                </div>
              )}

              {product.precio_m2 && (
                <div className="flex justify-between">
                  <span className="text-neutral-500 font-medium">Precio/m²:</span>
                  <span className="text-red-600 font-bold truncate ml-2">${product.precio_m2}</span>
                </div>
              )}

              {product.rendimiento_m2 && (
                <div className="flex justify-between">
                  <span className="text-neutral-500 font-medium">M² por caja:</span>
                  <span className="text-neutral-900 font-semibold truncate ml-2">{product.rendimiento_m2} m²</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Click outside to close menu */}
        {showMenu && (
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowMenu(false)}
          />
        )}
      </div>

      {/* Product Label Modal */}
      {showLabelModal && (
        <ProductLabelModal
          product={{
            id: product.id,
            name: product.nombre,
            key: product.clave || '',
            price: product.precio || 0,
            measure: product.medida || '',
            image_url: product.imagen_url || null,
            brand: brandName ? { name: brandName } : undefined,
          }}
          onClose={() => setShowLabelModal(false)}
        />
      )}
    </>
  );
};

export default ProductCard;