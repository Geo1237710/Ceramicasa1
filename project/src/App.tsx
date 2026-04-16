import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { X, LogIn } from 'lucide-react';
import LoginForm from './LoginForm';
import StaffLoginForm from './components/StaffLoginForm';
import PublicHeader from './components/PublicHeader';
import AdminLayout from './components/AdminLayout';
import BrandCatalog from './pages/BrandCatalog';
import BrandProducts from './pages/BrandProducts';
import VirtualLabel from './pages/VirtualLabel';
import ProductTechnicalSheet from './components/ProductTechnicalSheet';
import QuotationPanel from './components/QuotationPanel';
import QuotationFloatingButton from './components/QuotationFloatingButton';
import NotificationToast from './components/NotificationToast';
import TicketDesignModal from './components/TicketDesignModal';
import { useQuotation } from './hooks/useQuotation';
import { useNotification } from './hooks/useNotification';
import { getCurrentUser } from './lib/auth';
import { searchProductsGlobal, searchProductByBarcode, searchProductsFiltered, getDistinctMedidas } from './lib/products';
import type { SearchFilters } from './lib/products';
import { getBrands } from './lib/brands';

function App() {
  const [user, setUser] = useState<any>(null);
  const [isStaffAuthenticated, setIsStaffAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [selectedProductBrand, setSelectedProductBrand] = useState<string>('');
  const [isTechnicalSheetOpen, setIsTechnicalSheetOpen] = useState(false);
  const [isQuotationPanelOpen, setIsQuotationPanelOpen] = useState(false);
  const [isTicketDesignOpen, setIsTicketDesignOpen] = useState(false);
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [globalSearchResults, setGlobalSearchResults] = useState<any[]>([]);
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({ brandId: null, medida: null, precioMin: null, precioMax: null });
  const [allBrands, setAllBrands] = useState<Array<{ id: string; name: string }>>([]);
  const [allMedidas, setAllMedidas] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const { quotation, addProduct } = useQuotation();
  const { notification, showNotification, hideNotification } = useNotification();

  // Verificar autenticación del personal y sesión administrativa
  React.useEffect(() => {
    const checkAuthentication = async () => {
      try {
        // Verificar autenticación del personal
        const staffAuth = localStorage.getItem('staffAuthenticated');
        setIsStaffAuthenticated(staffAuth === 'true');

        // Verificar sesión administrativa de Supabase
        const currentUser = await getCurrentUser();
        setUser(currentUser);
      } catch (error) {
        console.log('No hay sesión activa');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuthentication();
  }, []);

  // Load brands and medidas for search filters
  React.useEffect(() => {
    getBrands(false)
      .then(brands => setAllBrands(brands.map(b => ({ id: b.id, name: b.name }))))
      .catch(() => {});
    getDistinctMedidas()
      .then(setAllMedidas)
      .catch(() => {});
  }, []);

  // Unified search: reacts to both text and filter changes
  React.useEffect(() => {
    const hasText = globalSearchTerm.trim().length >= 2;
    const hasFilters = !!(searchFilters.brandId || searchFilters.medida || searchFilters.precioMin != null || searchFilters.precioMax != null);

    if (!hasText && !hasFilters) {
      setGlobalSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timeoutId = setTimeout(async () => {
      try {
        const results = await searchProductsFiltered(globalSearchTerm, searchFilters, 50);
        setGlobalSearchResults(results);
      } catch (error) {
        console.error('Error in search:', error);
        setGlobalSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [globalSearchTerm, searchFilters]);

  // Listen for product added to quotation events
  React.useEffect(() => {
    const handleProductAdded = (event: CustomEvent) => {
      const { product, wasUpdated, newQuantity, brandName } = event.detail;

      if (wasUpdated) {
        showNotification(
          `${product.nombre} actualizado a ${newQuantity} ${newQuantity === 1 ? 'pieza' : 'piezas'} en cotización`,
          'info'
        );
      } else {
        showNotification(
          `${product.nombre} agregado a cotización`,
          'success'
        );
      }
    };

    window.addEventListener('productAddedToQuotation', handleProductAdded as EventListener);

    return () => {
      window.removeEventListener('productAddedToQuotation', handleProductAdded as EventListener);
    };
  }, [showNotification]);

  const handleStaffLoginSuccess = () => {
    setIsStaffAuthenticated(true);
  };

  const handleLoginSuccess = (loggedInUser: any) => {
    setUser(loggedInUser);
    setShowLoginModal(false);
  };

  const handleLogout = () => {
    setUser(null);
    setShowLoginModal(false);
  };

  const handleShowLogin = () => {
    setShowLoginModal(true);
  };

  const handleProductSelect = (product: any, brandName?: string) => {
    console.log('Product selected:', product);
    
    // Add product to quotation automatically
    addProduct(product, brandName);
    
    // Show technical sheet
    setSelectedProduct(product);
    setSelectedProductBrand(brandName || '');
    setIsTechnicalSheetOpen(true);
  };

  const handleCloseTechnicalSheet = () => {
    setIsTechnicalSheetOpen(false);
    setSelectedProduct(null);
    setSelectedProductBrand('');
  };
  
  const handleOpenQuotation = () => {
    setIsQuotationPanelOpen(true);
  };
  
  const handleCloseQuotation = () => {
    setIsQuotationPanelOpen(false);
  };

  const handleGlobalSearchChange = (term: string) => {
    setGlobalSearchTerm(term);
  };

  const handleSearchFiltersChange = (filters: SearchFilters) => {
    setSearchFilters(filters);
  };

  const handleBarcodeScan = React.useCallback(
    async (term: string) => {
      if (!term.trim()) return;
      try {
        let product: (typeof globalSearchResults)[0] | null = await searchProductByBarcode(term, false);
        if (!product && term.trim().length >= 2) {
          const results = await searchProductsGlobal(term, 5, false);
          product = results.length > 0 ? results[0] : null;
        }
        if (product) {
          handleProductSelect(product, product.brand_name);
          setGlobalSearchTerm('');
          setGlobalSearchResults([]);
        }
      } catch (e) {
        console.error('Barcode scan search error:', e);
      }
    },
    [handleProductSelect]
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* Public route for virtual labels (no authentication required) */}
        <Route path="/etiqueta/:productId" element={<VirtualLabel />} />

        {/* Protected routes (require staff authentication) */}
        <Route path="/*" element={
          !isStaffAuthenticated ? (
            <StaffLoginForm onLoginSuccess={handleStaffLoginSuccess} />
          ) : user ? (
            /* ── Admin mode: dark glassmorphism layout ── */
            <AdminLayout
              user={user}
              onLogout={handleLogout}
              onOpenTicketConfig={() => setIsTicketDesignOpen(true)}
              onProductSelect={handleProductSelect}
              onBarcodeScan={handleBarcodeScan}
              globalSearchTerm={globalSearchTerm}
              onGlobalSearchChange={handleGlobalSearchChange}
              globalSearchResults={globalSearchResults}
              isSearching={isSearching}
              brands={allBrands}
              medidas={allMedidas}
              searchFilters={searchFilters}
              onSearchFiltersChange={handleSearchFiltersChange}
            >
              <Routes>
                <Route path="/" element={<BrandCatalog isAdmin />} />
                <Route path="/brand/:brandId" element={<BrandProducts isAdmin />} />
              </Routes>

              {/* Shared overlays (inherit dark theme via .theme-formal ancestor) */}
              <ProductTechnicalSheet
                isOpen={isTechnicalSheetOpen}
                onClose={handleCloseTechnicalSheet}
                product={selectedProduct}
                brandName={selectedProductBrand}
                isAdmin
                onEdit={(product) => {
                  console.log('Edit product from technical sheet:', product);
                }}
              />
              <QuotationFloatingButton onClick={handleOpenQuotation} />
              <QuotationPanel isOpen={isQuotationPanelOpen} onClose={handleCloseQuotation} />
              <TicketDesignModal isOpen={isTicketDesignOpen} onClose={() => setIsTicketDesignOpen(false)} />
              <NotificationToast
                message={notification.message}
                type={notification.type}
                isVisible={notification.isVisible}
                onClose={hideNotification}
              />
            </AdminLayout>
          ) : (
            /* ── Public mode: light theme (unchanged) ── */
            <div className="min-h-screen bg-gradient-premium">
              <PublicHeader
                onShowLogin={handleShowLogin}
                onProductSelect={handleProductSelect}
                onBarcodeScan={handleBarcodeScan}
                globalSearchTerm={globalSearchTerm}
                onGlobalSearchChange={handleGlobalSearchChange}
                globalSearchResults={globalSearchResults}
                isSearching={isSearching}
                brands={allBrands}
                medidas={allMedidas}
                searchFilters={searchFilters}
                onSearchFiltersChange={handleSearchFiltersChange}
              />

              <Routes>
                <Route path="/" element={<BrandCatalog isAdmin={false} />} />
                <Route path="/brand/:brandId" element={<BrandProducts isAdmin={false} />} />
              </Routes>

              {showLoginModal && (
                <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 sm:p-6 md:p-8">
                  <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl w-full max-w-sm sm:max-w-md mx-4 overflow-hidden relative">
                    <button
                      onClick={() => setShowLoginModal(false)}
                      className="absolute top-3 right-3 sm:top-4 sm:right-4 text-neutral-400 hover:text-neutral-600 transition-colors z-20 p-2 rounded-lg sm:rounded-xl hover:bg-neutral-100"
                    >
                      <X className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                    <LoginForm onLoginSuccess={handleLoginSuccess} />
                  </div>
                </div>
              )}

              <ProductTechnicalSheet
                isOpen={isTechnicalSheetOpen}
                onClose={handleCloseTechnicalSheet}
                product={selectedProduct}
                brandName={selectedProductBrand}
                isAdmin={false}
              />
              <QuotationFloatingButton onClick={handleOpenQuotation} />
              <QuotationPanel isOpen={isQuotationPanelOpen} onClose={handleCloseQuotation} />
              <NotificationToast
                message={notification.message}
                type={notification.type}
                isVisible={notification.isVisible}
                onClose={hideNotification}
              />
            </div>
          )
        } />
      </Routes>
    </Router>
  );
}

export default App;