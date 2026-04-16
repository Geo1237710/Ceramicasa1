/**
 * Convierte celdas de Excel (número o texto con coma/punto) a número.
 * Acepta formatos tipo 1.234,56 y 1234,56.
 */
export function parseExcelNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  let s = String(value).trim().replace(/\s/g, '');
  if (s === '') return undefined;
  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (s.includes(',') && !s.includes('.')) {
    const parts = s.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      s = parts[0].replace(/\./g, '') + '.' + parts[1];
    } else {
      s = s.replace(/,/g, '');
    }
  }
  const n = parseFloat(s);
  return Number.isNaN(n) ? undefined : n;
}

export const formatPrice = (price: number, currency: string = 'MXN'): string => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency
  }).format(price);
};

export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

export const getStockStatus = (current: number, min: number) => {
  if (current <= 0) return { text: 'Sin stock', color: 'text-red-600 bg-red-50' };
  if (current <= min) return { text: 'Stock bajo', color: 'text-yellow-600 bg-yellow-50' };
  return { text: 'En stock', color: 'text-green-600 bg-green-50' };
};

export const normalizeSearchText = (text: string): string => {
  if (!text) return '';

  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
};

export const tokenizeSearchTerm = (searchTerm: string): string[] => {
  const normalized = normalizeSearchText(searchTerm.trim());
  return normalized.split(/\s+/).filter(token => token.length > 0);
};

/**
 * Normaliza el término de búsqueda antes de enviarlo al backend:
 * - Recorta espacios al inicio y final
 * - Colapsa múltiples espacios en uno solo
 * - Opcionalmente quita acentos (para coincidir con BD que use unaccent)
 */
export const normalizeSearchTermForQuery = (searchTerm: string): string => {
  if (!searchTerm || typeof searchTerm !== 'string') return '';
  const trimmed = searchTerm.trim();
  const collapsedSpaces = trimmed.replace(/\s+/g, ' ');
  return collapsedSpaces;
};

export const getImageFallbackHTML = (size: 'sm' | 'md' | 'lg' = 'md'): string => {
  const sizes = {
    sm: { icon: 'w-8 h-8', text: 'text-xs' },
    md: { icon: 'w-12 h-12', text: 'text-sm' },
    lg: { icon: 'w-16 h-16', text: 'text-lg' }
  };

  const { icon, text } = sizes[size];

  return `
    <div class="w-full h-full bg-neutral-100 flex items-center justify-center rounded-xl">
      <div class="text-center text-neutral-500">
        <svg class="${icon} mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
        </svg>
        <span class="${text} font-medium">Sin imagen</span>
      </div>
    </div>
  `;
};

export const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>, size: 'sm' | 'md' | 'lg' = 'md') => {
  const parent = e.currentTarget.parentElement;
  if (parent) {
    parent.innerHTML = getImageFallbackHTML(size);
  }
};
