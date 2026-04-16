import React from 'react';
import { MoreVertical, Edit, Trash2, Calendar } from 'lucide-react';
import { labelListaMesConAnio } from '../lib/months';

interface BrandCardProps {
  brand: {
    id: string;
    name: string;
    description?: string;
    logo_url?: string;
    product_count?: number;
    is_active: boolean;
    lista_mes?: number | null;
    lista_anio?: number | null;
  };
  onClick: () => void;
  onEdit?: (brand: any) => void;
  onDelete?: (brandId: string) => void;
  isAdmin?: boolean;
}

const BrandCard: React.FC<BrandCardProps> = ({ brand, onClick, onEdit, onDelete, isAdmin = false }) => {
  const [showMenu, setShowMenu] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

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

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu(false);
    onEdit?.(brand);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowMenu(false);
    onDelete?.(brand.id);
  };

  const mesLista = labelListaMesConAnio(brand.lista_mes, brand.lista_anio);

  return (
    <div
      onClick={onClick}
      className="relative card-premium overflow-hidden cursor-pointer group hover:shadow-copper h-36 sm:h-40 md:h-44 flex items-center"
    >
      {isAdmin && (
        <div className="absolute top-3 right-3 z-10">
          <button
            onClick={handleMenuClick}
            className="p-2 glass-effect hover:bg-white rounded-xl shadow-premium transition-all duration-300 opacity-0 group-hover:opacity-100"
          >
            <MoreVertical className="w-4 h-4 text-neutral-600" />
          </button>

          {showMenu && (
            <div
              ref={menuRef}
              className="absolute right-0 top-10 modal-content z-20 min-w-[160px] slide-up"
            >
              <button
                onClick={handleEdit}
                className="w-full flex items-center space-x-2 px-4 py-3 text-sm text-neutral-700 hover:bg-neutral-50 transition-all duration-300 font-medium"
              >
                <Edit className="w-4 h-4" />
                <span>Editar</span>
              </button>
              <button
                onClick={handleDelete}
                className="w-full flex items-center space-x-2 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-all duration-300 font-medium"
              >
                <Trash2 className="w-4 h-4" />
                <span>Eliminar</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Imagen de la marca */}
      <div className="w-1/3 h-full flex items-center justify-center bg-texture p-4">
        {brand.logo_url ? (
          <img
            src={brand.logo_url}
            alt={brand.name}
            className="max-h-24 max-w-full object-contain"
            onError={(e) => {
              const parent = e.currentTarget.parentElement;
              if (parent) {
                parent.innerHTML = `
                  <div class="text-center text-neutral-400">
                    <span class="text-sm font-medium">Sin logo</span>
                  </div>
                `;
              }
            }}
          />
        ) : (
          <div className="text-center text-neutral-400">
            <span className="text-sm font-medium">Sin logo</span>
          </div>
        )}
      </div>

      {/* Nombre de la marca */}
      <div className="w-2/3 p-4 sm:p-6 flex flex-col justify-center gap-2 min-w-0">
        <h3
          className="text-lg sm:text-xl md:text-2xl font-bold text-neutral-900 tracking-wide group-hover:text-red-600 transition-colors duration-200"
          style={{ fontFamily: 'SF Pro Display, sans-serif' }}
        >
          {brand.name}
        </h3>
        {mesLista && (
          <div
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-amber-50 border border-amber-200/80 text-amber-900 px-2 py-1 text-xs sm:text-sm font-medium max-w-full"
            title="Mes de referencia de la lista del proveedor"
          >
            <Calendar className="w-3.5 h-3.5 flex-shrink-0 text-amber-700" />
            <span className="truncate">Lista: {mesLista}</span>
          </div>
        )}
      </div>

      <div className="absolute inset-0 border-2 border-transparent group-hover:border-red-500 rounded-xl transition-all duration-300" />
    </div>
  );
};

export default BrandCard;