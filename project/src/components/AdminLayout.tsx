import React, { useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Sidebar, { SIDEBAR_KEY } from './Sidebar';
import SearchDropdown from './SearchDropdown';
import MassPriceUpdateModal from './MassPriceUpdateModal';
import PriceReviewModal from './PriceReviewModal';
import { signOut } from '../lib/auth';
import type { SearchFilters } from '../lib/products';

interface AdminLayoutProps {
  user: any;
  onLogout: () => void;
  onOpenTicketConfig: () => void;
  globalSearchTerm: string;
  onGlobalSearchChange: (term: string) => void;
  globalSearchResults: any[];
  isSearching?: boolean;
  brands?: Array<{ id: string; name: string }>;
  medidas?: string[];
  searchFilters?: SearchFilters;
  onSearchFiltersChange?: (filters: SearchFilters) => void;
  onProductSelect?: (product: any, brandName?: string) => void;
  onBarcodeScan?: (term: string) => void | Promise<void>;
  children: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({
  user,
  onLogout,
  onOpenTicketConfig,
  globalSearchTerm,
  onGlobalSearchChange,
  globalSearchResults,
  isSearching,
  brands,
  medidas,
  searchFilters,
  onSearchFiltersChange,
  onProductSelect,
  onBarcodeScan,
  children,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(SIDEBAR_KEY) === 'true'; }
    catch { return false; }
  });

  const [showMassPrice, setShowMassPrice] = useState(false);
  const [showPriceReview, setShowPriceReview] = useState(false);

  const sidebarWidth = collapsed ? 70 : 260;

  const toggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem(SIDEBAR_KEY, String(next)); } catch { /* noop */ }
      return next;
    });
  }, []);

  const handleLogout = useCallback(async () => {
    try { await signOut(); } catch { /* noop */ }
    onLogout();
  }, [onLogout]);

  return (
    <div className="theme-formal">
      <div className="layout-shell">
        {/* ── Sidebar ──────────────────────────────── */}
        <Sidebar
          user={user}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          onNavigateHome={() => navigate('/')}
          onOpenPriceReview={() => setShowPriceReview(true)}
          onOpenMassPrice={() => setShowMassPrice(true)}
          onOpenTicketConfig={onOpenTicketConfig}
          onLogout={handleLogout}
          currentPath={location.pathname}
        />

        {/* ── Content area ─────────────────────────── */}
        <div
          style={{
            marginLeft: sidebarWidth,
            transition: 'margin-left 0.3s cubic-bezier(.4,0,.2,1)',
            minHeight: '100vh',
          }}
        >
          {/* Sticky top bar */}
          <div
            className="glass-panel-flat sticky top-0 z-40 flex items-center px-4 sm:px-6"
            style={{
              height: 68,
              borderRadius: '0 0 16px 16px',
              margin: '0 12px',
            }}
          >
            <div className="flex-1">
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
            </div>
          </div>

          {/* Main content */}
          <main className="p-4 sm:p-6 md:p-8">
            {children}
          </main>

          {/* Footer */}
          <footer
            className="glass-panel-flat mx-4 sm:mx-6 mb-6 px-6 py-4 text-center"
          >
            <p
              className="text-xs font-medium"
              style={{ color: 'var(--tf-text-secondary)' }}
            >
              Ceramicasa &middot; Panel Administrativo &middot; D'Mar
            </p>
          </footer>
        </div>

        {/* ── Modals ───────────────────────────────── */}
        <MassPriceUpdateModal
          isOpen={showMassPrice}
          onClose={() => setShowMassPrice(false)}
        />
        <PriceReviewModal
          isOpen={showPriceReview}
          onClose={() => setShowPriceReview(false)}
        />
      </div>
    </div>
  );
};

export default AdminLayout;
