import React from 'react';
import {
  LayoutGrid,
  Scale,
  DollarSign,
  Receipt,
  LogOut,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

interface SidebarProps {
  user: any;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigateHome: () => void;
  onOpenPriceReview: () => void;
  onOpenMassPrice: () => void;
  onOpenTicketConfig: () => void;
  onLogout: () => void;
  currentPath: string;
}

const NAV_ITEMS = [
  { key: 'home', label: 'Catálogo', icon: LayoutGrid, path: '/' },
  { key: 'review', label: 'Revisión Precios', icon: Scale, action: 'priceReview' },
  { key: 'mass', label: 'Precios Masivos', icon: DollarSign, action: 'massPrice' },
  { key: 'ticket', label: 'Config. Ticket', icon: Receipt, action: 'ticketConfig' },
] as const;

const SIDEBAR_KEY = 'sidebar-collapsed';

const Sidebar: React.FC<SidebarProps> = ({
  user,
  collapsed,
  onToggleCollapse,
  onNavigateHome,
  onOpenPriceReview,
  onOpenMassPrice,
  onOpenTicketConfig,
  onLogout,
  currentPath,
}) => {
  const width = collapsed ? 70 : 260;

  const handleNavClick = (item: (typeof NAV_ITEMS)[number]) => {
    if ('path' in item && item.path) {
      onNavigateHome();
    } else if ('action' in item) {
      switch (item.action) {
        case 'priceReview': onOpenPriceReview(); break;
        case 'massPrice': onOpenMassPrice(); break;
        case 'ticketConfig': onOpenTicketConfig(); break;
      }
    }
  };

  const isActive = (item: (typeof NAV_ITEMS)[number]) => {
    if ('path' in item && item.path) return currentPath === item.path;
    return false;
  };

  const email = user?.email || 'admin@ceramicasa.com';
  const initial = (user?.full_name?.charAt(0) || email.charAt(0)).toUpperCase();

  return (
    <aside
      className="glass-panel fixed left-0 top-0 h-screen z-50 flex flex-col"
      style={{
        width,
        transition: 'width 0.3s cubic-bezier(.4,0,.2,1)',
        borderRadius: '0 24px 24px 0',
      }}
    >
      {/* ── Header ─────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 pt-6 pb-4" style={{ minHeight: 72 }}>
        {/* Logo tile */}
        <div
          className="flex-shrink-0 flex items-center justify-center rounded-xl"
          style={{
            width: 38,
            height: 38,
            background: 'linear-gradient(135deg, #0033A0 0%, #a0aec0 100%)',
          }}
        >
          <div className="w-5 h-5 border-2 border-white/80 rounded-md" />
        </div>

        {!collapsed && (
          <div className="overflow-hidden">
            <p
              className="text-[10px] font-semibold tracking-[0.18em] uppercase"
              style={{ color: 'var(--tf-text-secondary)' }}
            >
              Panel
            </p>
            <h2
              className="text-lg font-bold leading-tight truncate"
              style={{ fontFamily: 'Merriweather, serif', color: 'var(--tf-text-primary)' }}
            >
              D'Mar
            </h2>
          </div>
        )}

        <button
          onClick={onToggleCollapse}
          className="ml-auto flex-shrink-0 p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          style={{ color: 'var(--tf-text-secondary)' }}
          title={collapsed ? 'Expandir' : 'Colapsar'}
        >
          {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
        </button>
      </div>

      {/* ── Navigation ─────────────────────────────── */}
      <nav className="flex-1 mt-2 px-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item);
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              onClick={() => handleNavClick(item)}
              className="w-full flex items-center gap-3 rounded-xl transition-all duration-200 group relative"
              style={{
                padding: collapsed ? '10px 0' : '10px 14px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                background: active ? 'rgba(0, 51, 160, 0.18)' : 'transparent',
                color: active ? '#fff' : 'var(--tf-text-secondary)',
              }}
              title={collapsed ? item.label : undefined}
            >
              {active && (
                <span
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] rounded-r-full"
                  style={{ height: 24, background: 'var(--tf-accent)' }}
                />
              )}
              <Icon size={collapsed ? 22 : 18} className="flex-shrink-0" />
              {!collapsed && (
                <span
                  className="text-sm font-medium truncate"
                  style={{ color: active ? '#fff' : undefined }}
                >
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* ── Footer ─────────────────────────────────── */}
      <div
        className="px-3 pb-5 pt-3"
        style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div
          className="flex items-center gap-3 rounded-xl p-2"
          style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
        >
          {/* Avatar */}
          <div
            className="flex-shrink-0 flex items-center justify-center rounded-lg text-sm font-bold"
            style={{
              width: 36,
              height: 36,
              background: 'rgba(255,255,255,0.08)',
              color: 'var(--tf-text-secondary)',
            }}
          >
            {initial}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p
                className="text-xs font-medium truncate"
                style={{ color: 'var(--tf-text-primary)' }}
              >
                {email}
              </p>
              <p
                className="text-[10px] font-medium uppercase tracking-wide"
                style={{ color: 'var(--tf-text-secondary)' }}
              >
                Administrador
              </p>
            </div>
          )}
          <button
            onClick={onLogout}
            className="flex-shrink-0 p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            style={{ color: 'var(--tf-text-secondary)' }}
            title="Cerrar sesión"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export { SIDEBAR_KEY };
export default Sidebar;
