import React from 'react';
import { Search, Eye, Plus } from 'lucide-react';

interface Product {
  id: string | number;
  nombre: string;
  brand_name?: string;
  imagen_url?: string;
  medida?: string;
  clave?: string;
  precio?: number;
  precio_m2?: number;
}

interface SearchDropdownProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  searchResults: Product[];
  onProductSelect?: (product: Product, brandName?: string) => void;
  /** Al pulsar Enter con texto en el buscador (p. ej. lector de código de barras), se llama con el término para búsqueda inmediata. */
  onBarcodeScan?: (term: string) => void | Promise<void>;
}

const SearchDropdown: React.FC<SearchDropdownProps> = ({
  searchTerm,
  onSearchChange,
  searchResults,
  onProductSelect,
  onBarcodeScan
}) => {
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const hasMinLength = searchTerm.trim().length >= 2;
  const hasResults = searchResults.length > 0;
  const hasScanTerm = searchTerm.trim().length >= 1;

  const [isFocused, setIsFocused] = React.useState(false);
  const [isScanning, setIsScanning] = React.useState(false);

  const shouldShowDropdown = hasMinLength && isFocused;

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node)
      ) {
        setIsFocused(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSearchChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onSearchChange(e.target.value);
    },
    [onSearchChange]
  );

  const handleProductClick = React.useCallback(
    (product: Product) => {
      setIsFocused(false);
      onProductSelect?.(product, product.brand_name);
    },
    [onProductSelect]
  );

  const handleSearchFocus = React.useCallback(() => {
    setIsFocused(true);
  }, []);

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== 'Enter') return;
      const term = searchTerm.trim();
      if (onBarcodeScan && hasScanTerm) {
        e.preventDefault();
        if (isScanning) return;
        setIsScanning(true);
        Promise.resolve(onBarcodeScan(term)).finally(() => setIsScanning(false));
        return;
      }
      // Sin onBarcodeScan: comportamiento habitual (form submit selecciona primer resultado)
    },
    [searchTerm, onBarcodeScan, hasScanTerm, isScanning]
  );

  const handleSearchSubmit = React.useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (onBarcodeScan && hasScanTerm) return; // Ya manejado en onKeyDown
      if (hasResults) {
        handleProductClick(searchResults[0]);
      }
    },
    [hasResults, searchResults, handleProductClick, onBarcodeScan, hasScanTerm]
  );

  return (
    <div className="flex-1 max-w-6xl mx-2 sm:mx-4 md:mx-8 lg:mx-16 relative">
      <form onSubmit={handleSearchSubmit} className="relative">
        <Search className="absolute left-3 sm:left-4 md:left-6 top-1/2 transform -translate-y-1/2 text-neutral-400 w-4 h-4 sm:w-5 sm:h-5" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchTerm}
          onChange={handleSearchChange}
          onFocus={handleSearchFocus}
          onKeyDown={handleKeyDown}
          placeholder="Buscar o escanear código de barras..."
          className="w-full pl-10 pr-4 py-2 sm:pl-12 sm:pr-6 sm:py-3 md:pl-14 md:pr-14 md:py-4 bg-white border border-neutral-200 rounded-lg sm:rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all duration-200 placeholder-neutral-400 text-neutral-900 shadow-sm hover:shadow-md text-sm sm:text-base"
        />
      </form>

      {shouldShowDropdown && hasResults && (
        <div
          ref={dropdownRef}
          className="
            absolute top-full mt-2 bg-white rounded-xl shadow-premium-lg 
            border border-neutral-200/50 z-50 max-h-[500px] overflow-y-auto
            w-[140%] -ml-[20%] max-w-6xl
          "
        >
          <div className="py-2">
            <div className="px-4 py-3 text-xs font-bold text-neutral-500 uppercase tracking-widest border-b border-neutral-100">
              {searchResults.length} resultado{searchResults.length !== 1 ? 's' : ''} encontrado{searchResults.length !== 1 ? 's' : ''}
            </div>

            {searchResults.map((result) => (
              <button
                key={result.id}
                onClick={() => handleProductClick(result)}
                className="w-full flex items-start space-x-4 p-4 hover:bg-neutral-50 transition-all duration-200 border-b border-neutral-100 last:border-b-0 group focus:outline-none focus:bg-neutral-50"
              >
                <div className="w-12 h-12 rounded-lg bg-neutral-100 flex-shrink-0">
                  {result.imagen_url ? (
                    <img
                      src={result.imagen_url}
                      alt={result.nombre}
                      className="w-full h-full object-contain rounded-lg p-1 bg-white"
                    />
                  ) : (
                    <div className="w-full h-full bg-neutral-100 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                      </svg>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-col gap-3">
                    <p className="font-semibold text-neutral-900 group-hover:text-red-600 transition-colors text-base break-words whitespace-normal text-left">
                      {result.nombre}
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-base">

                      <div className="bg-neutral-50 p-4 rounded-lg text-center">
                        <span className="block text-sm text-neutral-500 text-center mb-1">
                          Precio
                        </span>
                        <span className="font-bold text-red-600 text-lg text-center block">
                          ${result.precio?.toFixed(2) || '0.00'}
                        </span>
                      </div>

                      {result.precio_m2 && (
                        <div className="bg-neutral-50 p-4 rounded-lg text-center">
                          <span className="block text-sm text-neutral-500 text-center mb-1">
                            Precio/m²
                          </span>
                          <span className="font-bold text-red-600 text-lg text-center block">
                            ${result.precio_m2.toFixed(2)}
                          </span>
                        </div>
                      )}

                      {result.medida && (
                        <div className="bg-neutral-50 p-4 rounded-lg text-center">
                          <span className="block text-sm text-neutral-500 text-center mb-1">
                            Medida
                          </span>
                          <span className="font-semibold text-lg text-center block">
                            {result.medida}
                          </span>
                        </div>
                      )}

                      {result.clave && (
                        <div className="bg-neutral-50 p-4 rounded-lg text-center">
                          <span className="block text-sm text-neutral-500 text-center mb-1">
                            Clave
                          </span>
                          <span className="font-semibold text-lg break-words text-center block">
                            {result.clave}
                          </span>
                        </div>
                      )}

                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 flex-shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onProductSelect?.(result, result.brand_name);
                    }}
                    className="p-2 bg-red-600 text-white hover:bg-red-700 rounded-lg transition-colors shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleProductClick(result);
                    }}
                    className="p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    <Eye className="w-5 h-5" />
                  </button>
                </div>

              </button>
            ))}
          </div>
        </div>
      )}

      {shouldShowDropdown && !hasResults && hasMinLength && (
        <div
          ref={dropdownRef}
          className="
            absolute top-full mt-2 bg-white rounded-xl shadow-premium-lg 
            border border-neutral-200/50 z-50
            w-[140%] -ml-[20%] max-w-6xl
          "
        >
          <div className="px-6 py-8 text-center text-neutral-500 text-sm">
            No se encontraron productos para "{searchTerm}"
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchDropdown;
