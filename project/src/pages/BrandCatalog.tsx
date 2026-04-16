import React, { useState } from 'react';
import { Plus, DollarSign, Scale } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import BrandCard from '../components/BrandCard';
import AddBrandModal from '../components/AddBrandModal';
import MassPriceUpdateModal from '../components/MassPriceUpdateModal';
import PriceReviewModal from '../components/PriceReviewModal';
import { getBrandsWithProductCount, createBrand, updateBrand, deleteBrandPermanently } from '../lib/brands';

interface BrandCatalogProps {
  isAdmin: boolean;
  globalSearchTerm: string;
  globalSearchResults: any[];
  onProductSelect: (product: any, brandName?: string) => void;
}

const BrandCatalog: React.FC<BrandCatalogProps> = ({ isAdmin, globalSearchTerm, globalSearchResults, onProductSelect }) => {
  const navigate = useNavigate();
  const [isAddBrandModalOpen, setIsAddBrandModalOpen] = useState(false);
  const [isMassPriceUpdateModalOpen, setIsMassPriceUpdateModalOpen] = useState(false);
  const [isPriceReviewModalOpen, setIsPriceReviewModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<any>(null);
  const [brands, setBrands] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const filteredGlobalProducts = React.useMemo(() => {
    if (!globalSearchTerm.trim() || globalSearchResults.length === 0) {
      return [];
    }
    return globalSearchResults;
  }, [globalSearchTerm, globalSearchResults]);

  React.useEffect(() => {
    const loadBrands = async () => {
      try {
        setIsLoading(true);
        const fetchedBrands = await getBrandsWithProductCount(!isAdmin);
        setBrands(fetchedBrands);
      } catch (error) {
        console.error('Error loading brands:', error);
        setBrands([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadBrands();
  }, []);

  const handleBrandClick = (brandId: string) => {
    navigate(`/brand/${brandId}`);
  };

  const handleAddBrand = () => {
    if (!isAdmin) return;
    setEditingBrand(null);
    setIsAddBrandModalOpen(true);
  };

  const handleEditBrand = (brand: any) => {
    if (!isAdmin) return;
    setEditingBrand(brand);
    setIsAddBrandModalOpen(true);
  };

  const handleDeleteBrand = async (brandId: string) => {
    if (!isAdmin) return;
    
    const brand = brands.find(b => b.id === brandId);
    if (!brand) return;

    if (window.confirm(`¿Estás seguro de que deseas eliminar la marca "${brand.name}"?`)) {
      try {
        await deleteBrandPermanently(brandId);
        setBrands(prev => prev.filter(b => b.id !== brandId));
        alert('Marca eliminada exitosamente');
      } catch (error) {
        console.error('Error deleting brand:', error);
      }
    }
  };

  const handleSaveBrand = async (brandData: any) => {
    if (!isAdmin) return;

    try {
      const processedData = {
        name: brandData.name,
        description: brandData.description || null,
        logo_url: brandData.logo_url || null,
        lista_mes: brandData.lista_mes ?? null,
        lista_anio: brandData.lista_anio ?? null,
        // Al editar, si el select quedara vacío por un fallo de carga, no pisar el valor guardado
        department:
          editingBrand
            ? brandData.department?.trim() || editingBrand.department || null
            : brandData.department?.trim() || null
      };

      if (editingBrand) {
        const updatedBrand = await updateBrand(editingBrand.id, processedData);
        setBrands(prev => prev.map(b => b.id === editingBrand.id ? updatedBrand : b));
        alert('Marca actualizada exitosamente');
      } else {
        const savedBrand = await createBrand(processedData);
        setBrands(prev => [savedBrand, ...prev]);
        alert('Marca creada exitosamente');
      }

      setIsAddBrandModalOpen(false);
      setEditingBrand(null);
    } catch (error) {
      console.error('Error saving brand:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      alert(`Error al ${editingBrand ? 'actualizar' : 'crear'} marca: ${errorMessage}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-premium">
      <div className="px-4 sm:px-6 md:px-8 py-8 sm:py-12 md:py-16">

        <div className="mb-8 sm:mb-12">
          <nav className="text-xs sm:text-sm text-neutral-500 font-medium">
            <span>Inicio / Catálogo</span>
          </nav>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">
            Catálogo de Marcas
          </h1>

          {isAdmin && (
            <div className="flex gap-4">
              <button
                onClick={handleAddBrand}
                className="btn-admin flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Nueva Marca
              </button>

              <button
                type="button"
                onClick={() => setIsPriceReviewModalOpen(true)}
                className="btn-admin flex items-center gap-2"
              >
                <Scale className="w-5 h-5" />
                Revisión precios
              </button>

              <button
                type="button"
                onClick={() => setIsMassPriceUpdateModalOpen(true)}
                className="btn-admin flex items-center gap-2"
              >
                <DollarSign className="w-5 h-5" />
                Actualizar Precios
              </button>
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="text-center py-20">Cargando marcas...</div>
        ) : brands.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-xl text-neutral-600">No hay marcas registradas</p>
          </div>
        ) : (

          /* ============ CAMBIO PRINCIPAL: GRID A 3 COLUMNAS ============ */

          <div className="grid grid-cols-3 gap-6">
            {brands.map(brand => (
              <BrandCard
                key={brand.id}
                brand={brand}
                onClick={() => handleBrandClick(brand.id)}
                onEdit={isAdmin ? handleEditBrand : undefined}
                onDelete={isAdmin ? handleDeleteBrand : undefined}
                isAdmin={isAdmin}
              />
            ))}
          </div>

          /* ============================================================= */

        )}

        {isAdmin && (
          <>
            <AddBrandModal
              isOpen={isAddBrandModalOpen}
              onClose={() => setIsAddBrandModalOpen(false)}
              onSave={handleSaveBrand}
              editingBrand={editingBrand}
            />

            <PriceReviewModal
              isOpen={isPriceReviewModalOpen}
              onClose={() => setIsPriceReviewModalOpen(false)}
            />

            <MassPriceUpdateModal
              isOpen={isMassPriceUpdateModalOpen}
              onClose={() => setIsMassPriceUpdateModalOpen(false)}
            />
          </>
        )}

      </div>
    </div>
  );
};

export default BrandCatalog;
