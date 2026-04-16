import React, { useState } from 'react';
import { useParams, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Filter, Upload, Plus, MoreHorizontal, Settings, ChevronLeft, ChevronRight, Search, X, Image, FileText } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import AddProductModal from '../components/AddProductModal';
import MassImportModal from '../components/MassImportModal';
import MassImageUpdateModal from '../components/MassImageUpdateModal';
import FormatEditorModal from '../components/FormatEditorModal';
import ProductTechnicalSheet from '../components/ProductTechnicalSheet';
import MeasureFilterModal from '../components/MeasureFilterModal';
import { getProductsByBrand, deleteProduct } from '../lib/products';
import { createProduct } from '../lib/products';
import { getBrandById } from '../lib/brands';
import { labelListaMesConAnio } from '../lib/months';
import { generateAllLabelsWord } from '../lib/generate-labels';

interface BrandProductsProps {
  isAdmin: boolean;
  globalSearchTerm: string;
  globalSearchResults: any[];
}

const BrandProducts: React.FC<BrandProductsProps> = ({ isAdmin, globalSearchTerm, globalSearchResults }) => {
  const { brandId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [isMassImportModalOpen, setIsMassImportModalOpen] = useState(false);
  const [isMassImageUpdateModalOpen, setIsMassImageUpdateModalOpen] = useState(false);
  const [isFormatEditorOpen, setIsFormatEditorOpen] = useState(false);
  const [isTechnicalSheetOpen, setIsTechnicalSheetOpen] = useState(false);
  const [isMeasureFilterOpen, setIsMeasureFilterOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [selectedProductForDetails, setSelectedProductForDetails] = useState<any>(null);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [brand, setBrand] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [highlightedProductId, setHighlightedProductId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const productsPerPage = 6; // Exactamente 6 productos por página

  // Filtrar productos basado en búsqueda global
  const displayProducts = React.useMemo(() => {
    if (!globalSearchTerm.trim()) {
      return products;
    }
    
    // Si hay búsqueda global, filtrar productos de esta marca que coincidan
    const brandProducts = globalSearchResults.filter(product => product.marca_id === brandId);
    console.log('Filtered products for this brand:', brandProducts.length);
    return brandProducts;
  }, [globalSearchTerm, globalSearchResults, products, brandId]);
  // Calcular productos para la página actual
  const totalPages = Math.ceil(displayProducts.length / productsPerPage);
  const startIndex = (currentPage - 1) * productsPerPage;
  const endIndex = startIndex + productsPerPage;
  const currentProducts = globalSearchTerm.trim() ? displayProducts : displayProducts.slice(startIndex, endIndex);

  // Función para destacar un producto
  const highlightProduct = (productId: string) => {
    setHighlightedProductId(productId);
    
    // Scroll al producto después de un pequeño delay
    setTimeout(() => {
      const productElement = document.querySelector(`[data-product-id="${productId}"]`);
      if (productElement) {
        productElement.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center'
        });
      }
    }, 300);
    
    // Limpiar highlight después de 5 segundos
    setTimeout(() => {
      setHighlightedProductId(null);
    }, 5000);
  };

  // Cargar productos al montar el componente
  React.useEffect(() => {
    const loadData = async () => {
      if (!brandId) return;
      
      try {
        setIsLoading(true);
        console.log('Loading products for brand:', brandId);
        
        // Cargar productos y marca en paralelo
        const [fetchedProducts, fetchedBrand] = await Promise.all([
          getProductsByBrand(brandId, !isAdmin),
          getBrandById(brandId, !isAdmin)
        ]);
        
        console.log('Products loaded:', fetchedProducts);
        console.log('Brand loaded:', fetchedBrand);
        
        setProducts(fetchedProducts);
        setBrand(fetchedBrand);

        // Check for highlight parameter
        const highlightId = searchParams.get('highlight');
        if (highlightId) {
          console.log('Will highlight product:', highlightId);
          setTimeout(() => {
            highlightProduct(highlightId);
          }, 500);
        }
      } catch (error) {
        console.error('Error loading data:', error);
        setProducts([]);
        setBrand(null);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [brandId, searchParams, location]);

  const brandName = brand?.name || 'Marca';
  const mesListaLabel = labelListaMesConAnio(brand?.lista_mes, brand?.lista_anio);

  const handleBack = () => {
    navigate('/');
  };

  const handleAddProduct = () => {
    if (!isAdmin) return;
    setEditingProduct(null);
    setIsAddProductModalOpen(true);
  };

  const handleEditProduct = (product: any) => {
    console.log('Edit product clicked:', product);
    setEditingProduct(product);
    setIsAddProductModalOpen(true);
  };

  const handleDeleteProduct = (productId: string) => {
    console.log('Delete product clicked:', productId);
    
    if (window.confirm('¿Estás seguro de que deseas eliminar este producto?')) {
      const performDelete = async () => {
        try {
          await deleteProduct(productId);
          console.log('Producto eliminado:', productId);
          
          // Actualizar lista local
          setProducts(prev => prev.filter(p => p.id !== productId));
          
          // Limpiar selección si el producto estaba seleccionado
          setSelectedProducts(prev => prev.filter(id => id !== productId));
          
          alert('Producto eliminado exitosamente');
        } catch (error) {
          console.error('Error al eliminar producto:', error);
          alert(`Error al eliminar producto: ${error instanceof Error ? error.message : 'Error desconocido'}`);
        }
      };
      
      performDelete();
    }
  };

  const handleImportExcel = () => {
    if (!isAdmin) return;
    setIsMassImportModalOpen(true);
  };

  const handleMassImageUpdate = () => {
    if (!isAdmin) return;
    setIsMassImageUpdateModalOpen(true);
  };

  const handleManageFormats = () => {
    if (!isAdmin) return;
    setIsFormatEditorOpen(true);
  };

  const handleGenerateAllLabels = async () => {
    if (!isAdmin) return;

    if (products.length === 0) {
      alert('No hay productos para generar etiquetas');
      return;
    }

    setIsMeasureFilterOpen(true);
  };

  const handleMeasureFilterConfirm = async (selectedProducts: any[]) => {
    try {
      console.log('Generando etiquetas para', selectedProducts.length, 'productos...');
      await generateAllLabelsWord(selectedProducts, brandName);
      alert(`Etiquetas generadas exitosamente. Se ha descargado el archivo Word con ${selectedProducts.length} etiqueta(s).`);
      setIsMeasureFilterOpen(false);
    } catch (error) {
      console.error('Error generating labels:', error);
      alert(`Error al generar etiquetas: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  };

  const handleProductSelect = (productId: string) => {
    console.log('Product selected:', productId);
    setSelectedProducts(prev => 
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSelectAll = () => {
    console.log('Select all clicked');
    if (selectedProducts.length === currentProducts.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(currentProducts.map(p => p.id));
    }
  };

  const handleSaveProduct = (productData: any) => {
    console.log('Save product:', productData);

    setIsAddProductModalOpen(false);
    setEditingProduct(null);

    // Recargar productos para asegurar que se muestren los cambios
    const reloadProducts = async () => {
      if (brandId) {
        try {
          const fetchedProducts = await getProductsByBrand(brandId, !isAdmin);
          console.log('Products reloaded after save:', fetchedProducts.length);
          setProducts(fetchedProducts);
        } catch (error) {
          console.error('Error reloading products:', error);
        }
      }
    };

    // Recargar después de un delay para asegurar que la DB y storage se actualizaron
    setTimeout(reloadProducts, 1000);
  };

  const handleImportData = (importData: any) => {
    console.log('Import data:', importData);
    
    // Procesar cada producto importado
    const processImportedProducts = async () => {
      try {
        console.log('Procesando productos importados:', importData.length);
        
        for (const productData of importData) {
          try {
            console.log('Creando producto:', productData);
            const savedProduct = await createProduct({
              ...productData,
              marca_id: brandId
            });
            console.log('Producto creado exitosamente:', savedProduct);
            
            // Agregar a la lista local
            setProducts(prev => [savedProduct, ...prev]);
          } catch (error) {
            console.error('Error creando producto:', productData.nombre, error);
          }
        }
        
        alert(`Importación completada. ${importData.length} productos procesados.`);
      } catch (error) {
        console.error('Error en importación masiva:', error);
        alert('Error durante la importación: ' + (error instanceof Error ? error.message : 'Error desconocido'));
      }
    };
    
    processImportedProducts();
  };

  const handleViewProductDetails = (product: any) => {
    console.log('View product details:', product);
    setSelectedProductForDetails(product);
    setIsTechnicalSheetOpen(true);
  };

  // Función para destacar un producto específico (útil para admin)
  const handleHighlightProduct = (productId: string) => {
    highlightProduct(productId);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll suave al inicio de la lista de productos
    const productsSection = document.querySelector('[data-products-grid]');
    if (productsSection) {
      productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      handlePageChange(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      handlePageChange(currentPage + 1);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-premium">
      <div className="px-4 sm:px-6 md:px-8 py-8 sm:py-12 md:py-16">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 lg:gap-8 mb-12 sm:mb-16">
        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6 lg:space-x-8 w-full lg:w-auto">
          <button
            onClick={handleBack}
            className="btn-ghost space-x-2 sm:space-x-3"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="text-sm sm:text-base">Página anterior</span>
          </button>
          <div className="flex flex-col sm:flex-row items-start sm:items-center flex-wrap gap-2 sm:gap-3 lg:gap-4">
            <h1 className="section-title text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-neutral-900">{brandName}</h1>
            {mesListaLabel && (
              <span
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-900 px-3 py-1.5 text-xs sm:text-sm font-medium"
                title="Mes de referencia de la lista del proveedor"
              >
                Lista: {mesListaLabel}
              </span>
            )}
            {!isAdmin && (
              <span className="badge-premium text-xs sm:text-sm md:text-base px-3 py-2 sm:px-4 sm:py-2 md:px-6 md:py-3">
                Vista Pública
              </span>
            )}
          </div>
        </div>

        <div className="w-full lg:w-auto">
          {isAdmin && (
            <>
              {/* Vista móvil: Menú desplegable + Agregar producto */}
              <div className="flex lg:hidden gap-3 w-full">
                <div className="relative flex-1">
                  <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="btn-secondary space-x-2 justify-center w-full"
                  >
                    <MoreHorizontal className="w-5 h-5" />
                    <span className="text-sm">Más opciones</span>
                  </button>

                  {isMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsMenuOpen(false)}
                      />
                      <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
                        <button
                          onClick={() => {
                            handleManageFormats();
                            setIsMenuOpen(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 text-gray-700"
                        >
                          <Settings className="w-5 h-5" />
                          <span>Gestionar Formatos</span>
                        </button>
                        <button
                          onClick={() => {
                            handleImportExcel();
                            setIsMenuOpen(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 text-gray-700"
                        >
                          <Upload className="w-5 h-5" />
                          <span>Importar Excel</span>
                        </button>
                        <button
                          onClick={() => {
                            handleMassImageUpdate();
                            setIsMenuOpen(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 text-gray-700"
                        >
                          <Image className="w-5 h-5" />
                          <span>Actualizar Imágenes</span>
                        </button>
                        <button
                          onClick={() => {
                            handleGenerateAllLabels();
                            setIsMenuOpen(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3 text-gray-700"
                        >
                          <FileText className="w-5 h-5" />
                          <span>Generar Etiquetas Word</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>

                <button
                  onClick={handleAddProduct}
                  className="btn-admin space-x-2 hover-lift justify-center flex-1"
                >
                  <Plus className="w-5 h-5" />
                  <span className="text-sm">Agregar</span>
                </button>
              </div>

              {/* Vista tablet y escritorio: Todos los botones visibles */}
              <div className="hidden lg:flex flex-wrap items-center gap-3 xl:gap-4">
                <button
                  onClick={handleManageFormats}
                  className="btn-secondary space-x-2 justify-center whitespace-nowrap"
                >
                  <Settings className="w-4 h-4 xl:w-5 xl:h-5" />
                  <span className="text-sm xl:text-base">Gestionar Formatos</span>
                </button>

                <button
                  onClick={handleImportExcel}
                  className="btn-secondary space-x-2 justify-center whitespace-nowrap"
                >
                  <Upload className="w-4 h-4 xl:w-5 xl:h-5" />
                  <span className="text-sm xl:text-base">Importar Excel</span>
                </button>

                <button
                  onClick={handleMassImageUpdate}
                  className="btn-secondary space-x-2 justify-center whitespace-nowrap"
                >
                  <Image className="w-4 h-4 xl:w-5 xl:h-5" />
                  <span className="text-sm xl:text-base">Actualizar Imágenes</span>
                </button>

                <button
                  onClick={handleGenerateAllLabels}
                  className="btn-secondary space-x-2 justify-center whitespace-nowrap"
                >
                  <FileText className="w-4 h-4 xl:w-5 xl:h-5" />
                  <span className="text-sm xl:text-base">Etiquetas Word</span>
                </button>

                <button
                  onClick={handleAddProduct}
                  className="btn-admin space-x-2 hover-lift justify-center whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 xl:w-5 xl:h-5" />
                  <span className="text-sm xl:text-base">Agregar producto</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Products Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6 mb-8 sm:mb-12">
        {isLoading ? (
          <div className="flex items-center space-x-2 sm:space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 sm:h-8 sm:w-8 border-b-2 border-amber-600"></div>
            <span className="text-lg sm:text-xl md:text-2xl font-semibold text-neutral-900">Cargando productos...</span>
          </div>
        ) : (
          <h2 className="text-xl sm:text-2xl md:text-3xl font-semibold text-neutral-900" style={{ fontFamily: 'Playfair Display, serif' }}>
            {globalSearchTerm ? `Resultados para "${globalSearchTerm}" (${displayProducts.length})` : `Productos (${products.length})`}
            {!globalSearchTerm && totalPages > 1 && ` - Página ${currentPage} de ${totalPages}`}
          </h2>
        )}
        {isAdmin && (
          <label className="flex items-center space-x-2 sm:space-x-4 text-xs sm:text-sm text-neutral-600 font-medium">
            <input
              type="checkbox"
              checked={selectedProducts.length === currentProducts.length && currentProducts.length > 0}
              onChange={handleSelectAll}
              className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 border-neutral-300 rounded focus:ring-red-500/20"
              disabled={isLoading || currentProducts.length === 0}
            />
            <span>Seleccionar todos ({currentProducts.length})</span>
          </label>
        )}
      </div>

      {/* Products Grid */}
      <div data-products-grid>
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8 lg:gap-10">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card-premium p-4 sm:p-6 md:p-8 shimmer">
              <div className="aspect-square bg-neutral-200 rounded-xl sm:rounded-2xl mb-4 sm:mb-6 md:mb-8"></div>
              <div className="h-5 sm:h-6 bg-neutral-200 rounded-xl mb-3 sm:mb-4"></div>
              <div className="h-8 sm:h-10 bg-neutral-200 rounded-xl mb-3 sm:mb-4"></div>
              <div className="h-4 sm:h-5 bg-neutral-200 rounded-lg"></div>
            </div>
          ))}
        </div>
      ) : displayProducts.length === 0 ? (
        <div className="text-center py-16 sm:py-24 md:py-32 px-4">
          <div className="w-24 h-24 sm:w-32 sm:h-32 md:w-40 md:h-40 mx-auto bg-gradient-to-br from-neutral-100 to-neutral-200 rounded-2xl sm:rounded-3xl flex items-center justify-center mb-8 sm:mb-12 shadow-premium">
            {globalSearchTerm ? (
              <Search className="w-8 h-8 sm:w-12 sm:h-12 md:w-16 md:h-16 text-neutral-400" />
            ) : (
              <Plus className="w-8 h-8 sm:w-12 sm:h-12 md:w-16 md:h-16 text-neutral-400" />
            )}
          </div>
          <h3 className="text-xl sm:text-2xl md:text-3xl font-semibold text-neutral-900 mb-4 sm:mb-6" style={{ fontFamily: 'Playfair Display, serif' }}>
            {globalSearchTerm ? `No se encontraron productos para "${globalSearchTerm}"` : (isAdmin ? 'No hay productos' : 'Sin productos disponibles')}
          </h3>
          <p className="text-neutral-500 mb-8 sm:mb-12 text-base sm:text-lg md:text-xl max-w-md mx-auto leading-relaxed">
            {globalSearchTerm 
              ? `No hay productos que coincidan con "${globalSearchTerm}". Intenta con otros términos de búsqueda.`
              : (isAdmin ? 'Comienza agregando tu primer producto a esta marca.' : 'Esta marca no tiene productos disponibles en este momento.')
            }
          </p>
          {isAdmin && !globalSearchTerm && (
            <button
              onClick={handleAddProduct}
              className="btn-primary space-x-2 sm:space-x-4 hover-lift"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-sm sm:text-base md:text-lg">Agregar primer producto</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8 lg:gap-10">
          {currentProducts.map(product => (
            <div
              key={product.id}
              data-product-id={product.id}
              className={`transition-all duration-500 ${
                highlightedProductId === product.id 
                  ? 'ring-4 ring-blue-400 ring-opacity-60 shadow-blue-200 shadow-2xl scale-105 relative z-10' 
                  : ''
              }`}
            >
              <ProductCard
                product={product}
                isSelected={isAdmin ? selectedProducts.includes(product.id) : false}
                onSelect={isAdmin ? handleProductSelect : undefined}
                onEdit={isAdmin ? handleEditProduct : undefined}
                onDelete={isAdmin ? handleDeleteProduct : undefined}
                onViewDetails={handleViewProductDetails}
                isAdmin={isAdmin}
                brandName={brand?.name}
              />
              
              {/* Indicador visual adicional para producto destacado */}
              {highlightedProductId === product.id && (
                <div className="absolute -top-2 -right-2 sm:-top-3 sm:-right-3 w-5 h-5 sm:w-6 sm:h-6 bg-blue-500 rounded-full flex items-center justify-center shadow-lg animate-pulse z-20">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      </div>

      {/* Pagination - Solo cuando no hay filtro activo */}
      {!isLoading && displayProducts.length > productsPerPage && !globalSearchTerm && (
        <div className="flex items-center justify-center mt-12 sm:mt-16 space-x-2 sm:space-x-4 px-4">
          {/* Botón Anterior */}
          <button
            onClick={handlePrevPage}
            disabled={currentPage === 1}
            className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-white border border-neutral-200 rounded-lg sm:rounded-xl hover:bg-neutral-50 hover:border-neutral-300 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
          </button>
          
          {/* Números de página - Máximo 5 */}
          <div className="flex items-center space-x-1 sm:space-x-2">
            {(() => {
              const maxVisiblePages = window.innerWidth < 640 ? 3 : 5;
              let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
              let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
              
              // Ajustar startPage si endPage está en el límite
              if (endPage - startPage + 1 < maxVisiblePages) {
                startPage = Math.max(1, endPage - maxVisiblePages + 1);
              }
              
              const pages = [];
              for (let i = startPage; i <= endPage; i++) {
                pages.push(i);
              }
              
              return pages;
            })().map(page => (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl font-semibold transition-all duration-200 text-sm sm:text-base ${
                  currentPage === page
                    ? 'bg-red-600 text-white shadow-premium'
                    : 'bg-white text-neutral-700 border border-neutral-200 hover:bg-neutral-50 hover:border-neutral-300 shadow-sm hover:shadow-md'
                }`}
              >
                {page}
              </button>
            ))}
          </div>
          
          {/* Botón Siguiente */}
          <button
            onClick={handleNextPage}
            disabled={currentPage === totalPages}
            className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-white border border-neutral-200 rounded-lg sm:rounded-xl hover:bg-neutral-50 hover:border-neutral-300 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" />
          </button>
        </div>
      )}

      {/* Modals */}
      {isAdmin && (
        <>
          <AddProductModal
            isOpen={isAddProductModalOpen}
            onClose={() => setIsAddProductModalOpen(false)}
            onSave={handleSaveProduct}
            editingProduct={editingProduct}
          />

          <MassImportModal
            isOpen={isMassImportModalOpen}
            onClose={() => setIsMassImportModalOpen(false)}
            onImportComplete={() => {
              setIsMassImportModalOpen(false);
              const reloadProducts = async () => {
                if (brandId) {
                  try {
                    const fetchedProducts = await getProductsByBrand(brandId);
                    setProducts(fetchedProducts);
                    setCurrentPage(1);
                  } catch (error) {
                    console.error('Error reloading products:', error);
                  }
                }
              };
              reloadProducts();
            }}
          />

          <MassImageUpdateModal
            isOpen={isMassImageUpdateModalOpen}
            onClose={() => setIsMassImageUpdateModalOpen(false)}
            brandId={brandId || ''}
            onSuccess={() => {
              const reloadProducts = async () => {
                if (brandId) {
                  try {
                    const fetchedProducts = await getProductsByBrand(brandId, !isAdmin);
                    setProducts(fetchedProducts);
                  } catch (error) {
                    console.error('Error reloading products:', error);
                  }
                }
              };
              setTimeout(reloadProducts, 1000);
            }}
          />

          <FormatEditorModal
            isOpen={isFormatEditorOpen}
            onClose={() => setIsFormatEditorOpen(false)}
            brandId={brandId || ''}
            onSave={() => {
              setIsFormatEditorOpen(false);
              // Aquí podrías recargar los formatos si es necesario
            }}
          />

          {isMeasureFilterOpen && (
            <MeasureFilterModal
              products={products}
              onConfirm={handleMeasureFilterConfirm}
              onClose={() => setIsMeasureFilterOpen(false)}
            />
          )}
        </>
      )}

      <ProductTechnicalSheet
        isOpen={isTechnicalSheetOpen}
        onClose={() => {
          setIsTechnicalSheetOpen(false);
          setSelectedProductForDetails(null);
        }}
        product={selectedProductForDetails}
        brandName={brand?.name}
        formatName={selectedProductForDetails?.format_name}
        isAdmin={isAdmin}
        onEdit={isAdmin ? handleEditProduct : undefined}
        onProductUpdated={(updated) => {
          setSelectedProductForDetails(updated);
          setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        }}
      />
    </div>
    </div>
  );
};

export default BrandProducts;