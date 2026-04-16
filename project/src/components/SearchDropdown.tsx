import React, { useState } from 'react';
import { Search, SlidersHorizontal, X, Eye, Plus, Loader2 } from 'lucide-react';
import type { SearchFilters } from '../lib/products';

interface Product {
  id: string | number;
  nombre: string;
  brand_name?: string;
  imagen_url?: string;
  medida?: string;
  clave?: string;
  precio?: number;
  precio_m2?: number;
  marca_id?: string;
}

interface Brand {
  id: string;
  name: string;
}

const EMPTY_FILTERS: SearchFilters = {
  brandId: null,
  medida: null,
  precioMin: null,
  precioMax: null,
};

const PRICE_RANGES = [
  { label: 'Todos', min: null, max: null },
  { label: 'Hasta $200', min: null, max: 200 },
  { label: '$200 – $500', min: 200, max: 500 },
  { label: 'Más de $500', min: 500, max: null },
] as const;

interface SearchDropdownProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  searchResults: Product[];
  isSearching?: boolean;
  brands?: Brand[];
  medidas?: string[];
  filters?: SearchFilters;
  onFiltersChange?: (filters: SearchFilters) => void;
  onProductSelect?: (product: Product, brandName?: string) => void;
  onBarcodeScan?: (term: string) => void | Promise<void>;
}

const SearchDropdown: React.FC<SearchDropdownProps> = ({
  searchTerm,
  onSearchChange,
  searchResults,
  isSearching = false,
  brands = [],
  medidas = [],
  filters = EMPTY_FILTERS,
  onFiltersChange,
  onProductSelect,
  onBarcodeScan
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const [isFocused, setIsFocused] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  const hasText = searchTerm.trim().length >= 2;
  const activeFilterCount = [
    filters.brandId,
    filters.medida,
    (filters.precioMin != null || filters.precioMax != null) ? true : null,
  ].filter(Boolean).length;
  const hasActiveFilters = activeFilterCount > 0;
  const hasResults = searchResults.length > 0;
  const shouldShowDropdown = isFocused && (hasText || hasActiveFilters || showFilters);

  const selectedPriceRange = PRICE_RANGES.find(
    r => r.min === filters.precioMin && r.max === filters.precioMax
  ) || PRICE_RANGES[0];

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
        setShowFilters(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFocused) {
        setIsFocused(false);
        setShowFilters(false);
        searchInputRef.current?.blur();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isFocused]);

  const handleFilterChange = React.useCallback(
    (key: keyof SearchFilters, value: any) => {
      onFiltersChange?.({ ...filters, [key]: value || null });
    },
    [filters, onFiltersChange]
  );

  const handlePriceRangeSelect = React.useCallback(
    (min: number | null, max: number | null) => {
      onFiltersChange?.({ ...filters, precioMin: min, precioMax: max });
    },
    [filters, onFiltersChange]
  );

  const clearFilters = React.useCallback(() => {
    onFiltersChange?.(EMPTY_FILTERS);
  }, [onFiltersChange]);

  const handleProductClick = React.useCallback(
    (product: Product) => {
      setIsFocused(false);
      setShowFilters(false);
      onProductSelect?.(product, product.brand_name);
    },
    [onProductSelect]
  );

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== 'Enter') return;
      const term = searchTerm.trim();
      if (onBarcodeScan && term.length >= 1) {
        e.preventDefault();
        if (isScanning) return;
        setIsScanning(true);
        Promise.resolve(onBarcodeScan(term)).finally(() => setIsScanning(false));
        return;
      }
      if (hasResults) {
        e.preventDefault();
        handleProductClick(searchResults[0]);
      }
    },
    [searchTerm, onBarcodeScan, isScanning, hasResults, searchResults, handleProductClick]
  );

  return (
    <div ref={containerRef} className="flex-1 max-w-6xl mx-2 sm:mx-4 md:mx-8 lg:mx-16 relative">
      {/* Search bar + filter toggle */}
      <div className="flex items-center gap-2">
        <form onSubmit={e => e.preventDefault()} className="relative flex-1">
          <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-neutral-400 w-4 h-4 sm:w-5 sm:h-5" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchTerm}
            onChange={e => onSearchChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onKeyDown={handleKeyDown}
            placeholder="Buscar producto, código o marca..."
            className="w-full pl-10 pr-4 py-2.5 sm:pl-12 sm:pr-4 sm:py-3 md:py-3.5 bg-white border border-neutral-200 rounded-xl focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all placeholder-neutral-400 text-neutral-900 shadow-sm hover:shadow-md text-sm sm:text-base"
            aria-label="Buscar producto"
          />
        </form>

        <button
          type="button"
          onClick={() => { setShowFilters(prev => !prev); setIsFocused(true); }}
          className={`flex items-center gap-1.5 sm:gap-2 px-3 py-2.5 sm:px-4 sm:py-3 md:py-3.5 rounded-xl border font-medium text-sm transition-all whitespace-nowrap ${
            hasActiveFilters || showFilters
              ? 'bg-red-50 border-red-300 text-red-700 shadow-sm'
              : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50 shadow-sm hover:shadow-md'
          }`}
          aria-label={showFilters ? 'Ocultar filtros' : 'Mostrar filtros'}
          aria-expanded={showFilters}
        >
          <SlidersHorizontal className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="hidden sm:inline">Filtros</span>
          {hasActiveFilters && (
            <span className="bg-red-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center leading-none">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Dropdown */}
      {shouldShowDropdown && (
        <div className="absolute top-full mt-2 bg-white rounded-2xl shadow-2xl border border-neutral-200/50 z-50 w-full sm:w-[120%] sm:-ml-[10%] flex flex-col max-h-[80vh]">

          {/* Filter panel */}
          {showFilters && (
            <div className="flex-shrink-0 p-4 sm:p-5 border-b border-neutral-100 bg-neutral-50/80 rounded-t-2xl">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {/* Brand */}
                <div>
                  <label htmlFor="filter-brand" className="block text-sm font-semibold text-neutral-700 mb-1.5">
                    Marca
                  </label>
                  <select
                    id="filter-brand"
                    value={filters.brandId || ''}
                    onChange={e => handleFilterChange('brandId', e.target.value)}
                    className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm sm:text-base bg-white focus:ring-2 focus:ring-red-500/20 focus:border-red-500 cursor-pointer"
                  >
                    <option value="">Todas las marcas</option>
                    {brands.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                {/* Medida */}
                <div>
                  <label htmlFor="filter-medida" className="block text-sm font-semibold text-neutral-700 mb-1.5">
                    Medida
                  </label>
                  <select
                    id="filter-medida"
                    value={filters.medida || ''}
                    onChange={e => handleFilterChange('medida', e.target.value)}
                    className="w-full px-3 py-2.5 border border-neutral-200 rounded-xl text-sm sm:text-base bg-white focus:ring-2 focus:ring-red-500/20 focus:border-red-500 cursor-pointer"
                  >
                    <option value="">Todas las medidas</option>
                    {medidas.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                {/* Price range */}
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="block text-sm font-semibold text-neutral-700 mb-1.5">
                    Precio
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRICE_RANGES.map(range => (
                      <button
                        key={range.label}
                        type="button"
                        onClick={() => handlePriceRangeSelect(range.min, range.max)}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                          selectedPriceRange.label === range.label
                            ? 'bg-red-600 text-white shadow-sm'
                            : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                        }`}
                      >
                        {range.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {hasActiveFilters && (
                <div className="mt-3 pt-3 border-t border-neutral-200/50">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="flex items-center gap-1.5 text-red-600 hover:text-red-700 text-sm font-medium transition-colors"
                  >
                    <X className="w-4 h-4" />
                    Limpiar filtros
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Active filter chips (when filter panel is collapsed) */}
          {!showFilters && hasActiveFilters && (
            <div className="flex-shrink-0 px-4 py-2.5 border-b border-neutral-100 flex flex-wrap gap-2 items-center">
              {filters.brandId && (() => {
                const brand = brands.find(b => b.id === filters.brandId);
                return brand ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-700 rounded-lg text-sm font-medium">
                    {brand.name}
                    <button type="button" onClick={() => handleFilterChange('brandId', null)} className="hover:text-red-900 p-0.5" aria-label={`Quitar filtro ${brand.name}`}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ) : null;
              })()}
              {filters.medida && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium">
                  {filters.medida}
                  <button type="button" onClick={() => handleFilterChange('medida', null)} className="hover:text-blue-900 p-0.5" aria-label={`Quitar filtro ${filters.medida}`}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}
              {(filters.precioMin != null || filters.precioMax != null) && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-50 text-green-700 rounded-lg text-sm font-medium">
                  {selectedPriceRange.label}
                  <button type="button" onClick={() => handlePriceRangeSelect(null, null)} className="hover:text-green-900 p-0.5" aria-label="Quitar filtro de precio">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={clearFilters}
                className="text-neutral-400 hover:text-red-600 text-xs font-medium transition-colors ml-1"
              >
                Limpiar todo
              </button>
            </div>
          )}

          {/* Results */}
          {(hasText || hasActiveFilters) && (
            <div className="flex-1 overflow-y-auto">
              {isSearching ? (
                <div className="px-6 py-8 text-center">
                  <Loader2 className="w-6 h-6 text-red-500 animate-spin mx-auto mb-2" />
                  <p className="text-sm text-neutral-500">Buscando...</p>
                </div>
              ) : hasResults ? (
                <div className="py-1">
                  <div className="px-4 py-2.5 text-xs font-bold text-neutral-500 uppercase tracking-widest border-b border-neutral-100">
                    {searchResults.length} resultado{searchResults.length !== 1 ? 's' : ''} encontrado{searchResults.length !== 1 ? 's' : ''}
                  </div>
                  {searchResults.map(result => (
                    <div
                      key={result.id}
                      className="p-4 sm:p-5 hover:bg-neutral-50 transition-colors border-b border-neutral-100 last:border-b-0 cursor-pointer group"
                      onClick={() => handleProductClick(result)}
                    >
                      {/* Row 1: Image + Name + Brand + Actions */}
                      <div className="flex items-center gap-3 sm:gap-4 mb-3">
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-neutral-100 flex-shrink-0 overflow-hidden">
                          {result.imagen_url ? (
                            <img src={result.imagen_url} alt={result.nombre} className="w-full h-full object-contain p-1 bg-white rounded-xl" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <svg className="w-5 h-5 text-neutral-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-neutral-900 group-hover:text-red-600 transition-colors text-base sm:text-lg leading-tight break-words">
                            {result.nombre}
                          </p>
                          {result.brand_name && (
                            <p className="text-sm text-neutral-500 font-medium mt-0.5">{result.brand_name}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0" onClick={e => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => onProductSelect?.(result, result.brand_name)}
                            className="p-2.5 bg-red-600 text-white hover:bg-red-700 rounded-xl transition-colors shadow-sm"
                            aria-label={`Agregar ${result.nombre}`}
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleProductClick(result)}
                            className="p-2.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                            aria-label={`Ver detalles de ${result.nombre}`}
                          >
                            <Eye className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      {/* Row 2: Data cards grid - full width */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                        <div className="bg-red-50 rounded-xl px-3 py-2.5 text-center">
                          <span className="block text-xs text-red-400 font-semibold uppercase tracking-wide mb-0.5">Precio</span>
                          <span className="block text-lg sm:text-xl font-bold text-red-600 leading-tight">
                            ${result.precio?.toFixed(2) ?? '0.00'}
                          </span>
                        </div>

                        {result.precio_m2 != null ? (
                          <div className="bg-amber-50 rounded-xl px-3 py-2.5 text-center">
                            <span className="block text-xs text-amber-500 font-semibold uppercase tracking-wide mb-0.5">Precio/m²</span>
                            <span className="block text-lg sm:text-xl font-bold text-amber-700 leading-tight">
                              ${result.precio_m2.toFixed(2)}
                            </span>
                          </div>
                        ) : (
                          <div className="bg-neutral-50 rounded-xl px-3 py-2.5 text-center">
                            <span className="block text-xs text-neutral-400 font-semibold uppercase tracking-wide mb-0.5">Precio/m²</span>
                            <span className="block text-base text-neutral-300 leading-tight">—</span>
                          </div>
                        )}

                        <div className="bg-blue-50 rounded-xl px-3 py-2.5 text-center">
                          <span className="block text-xs text-blue-400 font-semibold uppercase tracking-wide mb-0.5">Medida</span>
                          <span className="block text-lg sm:text-xl font-bold text-blue-700 leading-tight">
                            {result.medida || '—'}
                          </span>
                        </div>

                        <div className="bg-neutral-100 rounded-xl px-3 py-2.5 text-center">
                          <span className="block text-xs text-neutral-400 font-semibold uppercase tracking-wide mb-0.5">Clave</span>
                          <span className="block text-sm sm:text-base font-bold text-neutral-700 leading-tight break-all">
                            {result.clave || '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-6 py-8 text-center">
                  <p className="text-neutral-500 text-sm">
                    No se encontraron productos
                    {searchTerm.trim() && ` para "${searchTerm.trim()}"`}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-3 text-red-600 hover:text-red-700 text-sm font-medium transition-colors hover:underline"
                    >
                      Quitar filtros e intentar de nuevo
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchDropdown;
