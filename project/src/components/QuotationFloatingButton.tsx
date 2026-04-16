import React, { useState, useEffect } from 'react';
import { ShoppingCart, Calculator } from 'lucide-react';
import { quotationManager, type Quotation } from '../lib/quotation';

interface QuotationFloatingButtonProps {
  onClick: () => void;
}

const QuotationFloatingButton: React.FC<QuotationFloatingButtonProps> = ({ onClick }) => {
  const [quotation, setQuotation] = useState<Quotation>(quotationManager.getQuotation());
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    const unsubscribe = quotationManager.subscribe((newQuotation) => {
      const previousCount = quotation.items.reduce((sum, item) => sum + item.cantidad, 0);
      const newCount = newQuotation.items.reduce((sum, item) => sum + item.cantidad, 0);
      
      setQuotation(newQuotation);
      
      // Trigger animation when quantity increases
      if (newCount > previousCount) {
        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), 600);
      }
    });
    return unsubscribe;
  }, [quotation.items]);

  const itemCount = quotation.items.length;
  const totalQuantity = quotation.items.reduce((sum, item) => sum + item.cantidad, 0);
  const totalAmount = quotation.total;

  if (itemCount === 0) return null;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  return (
    <button
      onClick={onClick}
      className={`fixed bottom-6 right-6 bg-red-600 hover:bg-red-700 text-white rounded-2xl shadow-premium-lg hover:shadow-red transition-all duration-300 z-40 group ${
        isAnimating ? 'quotation-pulse scale-110' : 'hover:scale-105'
      }`}
    >
      <div className="flex items-center space-x-4 px-6 py-4">
        <div className="relative">
          <Calculator className="w-6 h-6" />
          {/* Item count badge */}
          <div className={`absolute -top-2 -right-2 w-5 h-5 bg-white text-red-600 rounded-full flex items-center justify-center text-xs font-bold shadow-md transition-all duration-300 ${
            isAnimating ? 'scale-125 bg-green-100 text-green-600' : ''
          }`}>
            {totalQuantity}
          </div>
        </div>
        
        <div className="hidden sm:block text-left">
          <p className="text-sm font-semibold">Cotización</p>
          <p className="text-xs opacity-90">{formatPrice(totalAmount)}</p>
        </div>
      </div>

      {/* Pulse animation for new items */}
      {isAnimating && (
        <div className="absolute inset-0 bg-red-600 rounded-2xl animate-ping opacity-75"></div>
      )}
    </button>
  );
};

export default QuotationFloatingButton;