import React from 'react';
import { ChevronDown, LogOut, LogIn, DollarSign, Receipt, Scale } from 'lucide-react';
import { signOut } from '../lib/auth';
import SearchDropdown from './SearchDropdown';
import MassPriceUpdateModal from './MassPriceUpdateModal';
import PriceReviewModal from './PriceReviewModal';
import type { SearchFilters } from '../lib/products';

interface HeaderProps {
  mode?: 'admin' | 'public';
  user?: any;
  onLogout?: () => void;
  onShowLogin?: () => void;
  onOpenTicketConfig?: () => void;
  onProductSelect?: (product: any, brandName?: string) => void;
  onBarcodeScan?: (term: string) => void | Promise<void>;
  globalSearchTerm: string;
  onGlobalSearchChange: (term: string) => void;
  globalSearchResults: any[];
  isSearching?: boolean;
  brands?: Array<{ id: string; name: string }>;
  medidas?: string[];
  searchFilters?: SearchFilters;
  onSearchFiltersChange?: (filters: SearchFilters) => void;
}

const Header: React.FC<HeaderProps> = ({
  mode = 'admin',
  user,
  onLogout,
  onShowLogin,
  onOpenTicketConfig,
  onProductSelect,
  onBarcodeScan,
  globalSearchTerm,
  onGlobalSearchChange,
  globalSearchResults,
  isSearching,
  brands,
  medidas,
  searchFilters,
  onSearchFiltersChange
}) => {
  const [showUserMenu, setShowUserMenu] = React.useState(false);
  const [showPriceUpdateModal, setShowPriceUpdateModal] = React.useState(false);
  const [showPriceReviewModal, setShowPriceReviewModal] = React.useState(false);

  const handleLogout = async () => {
    try {
      await signOut();
      onLogout?.();
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  return (
    <header className="glass-effect border-b border-neutral-200/50 px-4 sm:px-6 md:px-8 py-4 sm:py-6 sticky top-0 z-40">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center space-x-2 sm:space-x-4 flex-shrink-0">
          <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 bg-gradient-to-br from-amber-600 to-amber-700 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-premium">
            <div className="w-3 h-3 sm:w-4 sm:h-4 md:w-6 md:h-6 border-2 border-white rounded-lg"></div>
          </div>
          <div className="hidden sm:block">
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-neutral-900" style={{ fontFamily: 'SF Pro Display, sans-serif' }}>
              Ceramicasa
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 font-medium">
              {mode === 'admin' ? 'Sistema de Gestión' : 'Catálogo Público'}
            </p>
          </div>
        </div>

        <SearchDropdown
          searchTerm={globalSearchTerm}
          onSearchChange={onGlobalSearchChange}
          searchResults={globalSearchResults}
          isSearching={isSearching}
          brands={brands}
          medidas={medidas}
          filters={searchFilters}
          onFiltersChange={onSearchFiltersChange}
          onProductSelect={onProductSelect}
          onBarcodeScan={onBarcodeScan}
        />

        {mode === 'admin' && (
          <div className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPriceReviewModal(true)}
              className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-teal-600 to-teal-700 text-white rounded-xl font-semibold hover:from-teal-700 hover:to-teal-800 transition-all shadow-lg hover:shadow-xl"
              title="Revisión de precios: catálogo vs Excel proveedor"
            >
              <Scale className="w-5 h-5" />
              <span>Revisión precios</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPriceUpdateModal(true)}
              className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 text-white rounded-xl font-semibold hover:from-amber-700 hover:to-amber-800 transition-all shadow-lg hover:shadow-xl"
              title="Actualización Masiva de Precios"
            >
              <DollarSign className="w-5 h-5" />
              <span>Precios Masivos</span>
            </button>
          </div>
        )}

        {mode === 'admin' ? (
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center space-x-2 sm:space-x-4 hover:bg-neutral-50 rounded-lg sm:rounded-xl px-2 sm:px-4 py-2 sm:py-3 transition-all duration-200 group"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-red-600 to-red-700 rounded-lg sm:rounded-xl flex items-center justify-center shadow-premium">
                <span className="text-white font-bold text-xs sm:text-sm">
                  {user?.full_name?.charAt(0)?.toUpperCase() || 'A'}
                </span>
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs sm:text-sm font-semibold text-neutral-900 group-hover:text-red-600 transition-colors">
                  {user?.full_name || 'Administrador'}
                </p>
                <p className="text-xs text-neutral-500 capitalize font-medium hidden md:block">
                  {user?.role || 'admin'}
                </p>
              </div>
              <ChevronDown className="w-4 h-4 text-neutral-500 group-hover:text-red-600 transition-colors" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 top-12 sm:top-16 bg-white rounded-xl shadow-premium-lg border border-neutral-200/50 z-10 min-w-[200px] sm:min-w-[260px]">
                <div className="p-4 sm:p-6 border-b border-neutral-100">
                  <p className="font-semibold text-neutral-900 text-sm sm:text-base">{user?.full_name || 'Administrador'}</p>
                  <p className="text-xs sm:text-sm text-neutral-500 mt-1 truncate">{user?.email || 'admin@ceramicasa.com'}</p>
                  <p className="text-xs text-neutral-400 capitalize mt-2 font-medium">
                    Rol: {user?.role || 'admin'}
                  </p>
                </div>
                {onOpenTicketConfig && (
                  <button
                    type="button"
                    onClick={() => { setShowUserMenu(false); onOpenTicketConfig(); }}
                    className="w-full flex items-center space-x-3 px-4 sm:px-6 py-3 sm:py-4 text-sm text-neutral-700 hover:bg-amber-50 transition-all duration-200 font-medium border-b border-neutral-100"
                  >
                    <Receipt className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
                    <span>Configurar ticket</span>
                  </button>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center space-x-3 px-4 sm:px-6 py-3 sm:py-4 text-sm text-red-600 hover:bg-red-50 transition-all duration-200 rounded-b-xl font-medium"
                >
                  <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div>
            <button
              onClick={onShowLogin}
              className="btn-primary space-x-2 sm:space-x-3"
            >
              <LogIn className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Acceso Administrador</span>
              <span className="sm:hidden">Admin</span>
            </button>
          </div>
        )}
      </div>

      {showUserMenu && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => setShowUserMenu(false)}
        />
      )}

      <MassPriceUpdateModal
        isOpen={showPriceUpdateModal}
        onClose={() => setShowPriceUpdateModal(false)}
      />
      <PriceReviewModal isOpen={showPriceReviewModal} onClose={() => setShowPriceReviewModal(false)} />
    </header>
  );
};

export default Header;