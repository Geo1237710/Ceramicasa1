export interface QuotationItem {
  id: string;
  productId: string;
  nombre: string;
  clave: string | null;
  precio: number;
  cantidad: number;
  subtotal: number;
  brandName?: string;
  unidad: string;
  imagen_url?: string | null;
}

export interface Quotation {
  items: QuotationItem[];
  total: number;
  createdAt: Date;
  updatedAt: Date;
}

class QuotationManager {
  private static instance: QuotationManager;
  private quotation: Quotation;
  private listeners: Array<(quotation: Quotation) => void> = [];

  private constructor() {
    this.quotation = this.loadFromStorage() || {
      items: [],
      total: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  static getInstance(): QuotationManager {
    if (!QuotationManager.instance) {
      QuotationManager.instance = new QuotationManager();
    }
    return QuotationManager.instance;
  }

  private loadFromStorage(): Quotation | null {
    try {
      const stored = localStorage.getItem('ceramicasa_quotation');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          ...parsed,
          createdAt: new Date(parsed.createdAt),
          updatedAt: new Date(parsed.updatedAt)
        };
      }
    } catch (error) {
      console.error('Error loading quotation from storage:', error);
    }
    return null;
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem('ceramicasa_quotation', JSON.stringify(this.quotation));
    } catch (error) {
      console.error('Error saving quotation to storage:', error);
    }
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.quotation));
  }

  private calculateTotal(): number {
    return this.quotation.items.reduce((total, item) => total + item.subtotal, 0);
  }

  private updateQuotation(): void {
    this.quotation.total = this.calculateTotal();
    this.quotation.updatedAt = new Date();
    this.saveToStorage();
    this.notifyListeners();
  }

  addProduct(product: any, brandName?: string): void {
    console.log('Adding product to quotation:', product);
    
    // Check if product already exists
    const existingIndex = this.quotation.items.findIndex(item => item.productId === product.id);
    
    let wasUpdated = false;
    let newQuantity = 1;
    
    if (existingIndex >= 0) {
      // Increase quantity if already exists
      this.quotation.items[existingIndex].cantidad += 1;
      this.quotation.items[existingIndex].subtotal = 
        this.quotation.items[existingIndex].cantidad * this.quotation.items[existingIndex].precio;
      wasUpdated = true;
      newQuantity = this.quotation.items[existingIndex].cantidad;
    } else {
      // Add new item
      const newItem: QuotationItem = {
        id: `quote-${Date.now()}-${Math.random().toString(36).substring(2)}`,
        productId: product.id,
        nombre: product.nombre,
        clave: product.clave,
        precio: product.precio,
        cantidad: 1,
        subtotal: product.precio,
        brandName: brandName || product.brand_name,
        unidad: product.unidad,
        imagen_url: product.imagen_url
      };
      this.quotation.items.push(newItem);
    }

    this.updateQuotation();
    
    // Emit custom event for visual feedback
    window.dispatchEvent(new CustomEvent('productAddedToQuotation', {
      detail: {
        product: product,
        wasUpdated: wasUpdated,
        newQuantity: newQuantity,
        brandName: brandName || product.brand_name
      }
    }));
  }

  updateQuantity(itemId: string, quantity: number): void {
    const item = this.quotation.items.find(item => item.id === itemId);
    if (item && quantity > 0) {
      item.cantidad = quantity;
      item.subtotal = item.cantidad * item.precio;
      this.updateQuotation();
    }
  }

  removeItem(itemId: string): void {
    this.quotation.items = this.quotation.items.filter(item => item.id !== itemId);
    this.updateQuotation();
  }

  clearQuotation(): void {
    this.quotation = {
      items: [],
      total: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.updateQuotation();
  }

  getQuotation(): Quotation {
    return { ...this.quotation };
  }

  getItemCount(): number {
    return this.quotation.items.length;
  }

  subscribe(listener: (quotation: Quotation) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }
}

export const quotationManager = QuotationManager.getInstance();