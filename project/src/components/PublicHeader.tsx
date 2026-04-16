import React from 'react';
import Header from './Header';

interface PublicHeaderProps {
  onShowLogin: () => void;
  onProductSelect?: (product: any, brandName?: string) => void;
  globalSearchTerm: string;
  onGlobalSearchChange: (term: string) => void;
  globalSearchResults: any[];
}

const PublicHeader: React.FC<PublicHeaderProps> = (props) => {
  return <Header mode="public" {...props} />;
};

export default PublicHeader;