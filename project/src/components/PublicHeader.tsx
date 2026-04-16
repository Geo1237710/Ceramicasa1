import React from 'react';
import Header from './Header';
import type { SearchFilters } from '../lib/products';

interface PublicHeaderProps {
  onShowLogin: () => void;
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

const PublicHeader: React.FC<PublicHeaderProps> = (props) => {
  return <Header mode="public" {...props} />;
};

export default PublicHeader;