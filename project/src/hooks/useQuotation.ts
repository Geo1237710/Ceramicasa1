import { useState, useEffect } from 'react';
import { quotationManager, type Quotation } from '../lib/quotation';

export const useQuotation = () => {
  const [quotation, setQuotation] = useState<Quotation>(quotationManager.getQuotation());

  useEffect(() => {
    const unsubscribe = quotationManager.subscribe(setQuotation);
    return unsubscribe;
  }, []);

  const addProduct = (product: any, brandName?: string) => {
    quotationManager.addProduct(product, brandName);
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    quotationManager.updateQuantity(itemId, quantity);
  };

  const removeItem = (itemId: string) => {
    quotationManager.removeItem(itemId);
  };

  const clearQuotation = () => {
    quotationManager.clearQuotation();
  };

  const getItemCount = () => {
    return quotationManager.getItemCount();
  };

  return {
    quotation,
    addProduct,
    updateQuantity,
    removeItem,
    clearQuotation,
    getItemCount
  };
};