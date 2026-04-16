import React, { useState } from 'react';
import { X, Upload } from 'lucide-react';
import { uploadBrandLogo } from '../lib/storage';
import { CATEGORIES } from '../lib/departments';
import { MONTH_NAMES_ES } from '../lib/months';

interface AddBrandModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (brandData: any) => void;
  editingBrand?: any;
}

const AddBrandModal: React.FC<AddBrandModalProps> = ({ isOpen, onClose, onSave, editingBrand }) => {
  const [brandData, setBrandData] = useState({
    name: '',
    description: '',
    department: '',
    listaMes: '' as '' | number,
    listaAnio: '' as '' | number,
    logo: null as File | null,
    logoUrl: ''
  });
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Inicializar datos cuando se abre el modal
  React.useEffect(() => {
    if (isOpen) {
      if (editingBrand) {
        const lm = editingBrand.lista_mes;
        const la = editingBrand.lista_anio;
        setBrandData({
          name: editingBrand.name || '',
          description: editingBrand.description || '',
          department: editingBrand.department || editingBrand.departamento || '',
          listaMes: lm != null && lm >= 1 && lm <= 12 ? lm : '',
          listaAnio: la != null && la >= 2000 && la <= 2100 ? la : '',
          logo: null,
          logoUrl: editingBrand.logo_url || ''
        });
        setLogoPreview(editingBrand.logo_url || null);
      } else {
        setBrandData({
          name: '',
          description: '',
          department: '',
          listaMes: '',
          listaAnio: '',
          logo: null,
          logoUrl: ''
        });
        setLogoPreview(null);
      }
      setIsUploading(false);
    }
  }, [isOpen, editingBrand]);

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validar tipo de archivo
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
      if (!allowedTypes.includes(file.type)) {
        alert('Tipo de archivo no permitido. Use JPEG, PNG, WebP o SVG.');
        return;
      }

      // Validar tamaño (2MB máximo)
      if (file.size > 2 * 1024 * 1024) {
        alert('El archivo es demasiado grande. Máximo 2MB.');
        return;
      }

      setBrandData(prev => ({ ...prev, logo: file }));
      const reader = new FileReader();
      reader.onload = (e) => {
        setLogoPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    if (!brandData.name.trim()) {
      alert('El nombre de la marca es requerido');
      return;
    }

    if (!editingBrand && !brandData.department?.trim()) {
      alert('El departamento es requerido para una marca nueva');
      return;
    }

    setIsUploading(true);

    try {
      let logoUrl = brandData.logoUrl;

      if (brandData.logo) {
        const brandId = editingBrand?.id || `temp-${Date.now()}`;
        console.log('Uploading brand logo for:', brandId);
        console.log('Logo file:', brandData.logo.name, brandData.logo.type, brandData.logo.size);

        try {
          const uploadResult = await uploadBrandLogo(brandData.logo, brandId);
          console.log('Brand logo upload result:', uploadResult);
          logoUrl = uploadResult.url;
        } catch (uploadError) {
          console.error('Logo upload error:', uploadError);
          const errorMessage = uploadError instanceof Error ? uploadError.message : 'Error desconocido';
          alert(`Error al subir logo: ${errorMessage}`);
          setIsUploading(false);
          return;
        }
      }

      const finalData = {
        name: brandData.name,
        description: brandData.description,
        logo_url: logoUrl || null,
        lista_mes: brandData.listaMes === '' ? null : Number(brandData.listaMes),
        lista_anio: brandData.listaAnio === '' ? null : Number(brandData.listaAnio),
        department: editingBrand
          ? brandData.department?.trim() || editingBrand.department || null
          : brandData.department?.trim() || null
      };

      console.log('Final brand data:', finalData);
      onSave(finalData);

      setBrandData({ name: '', description: '', department: '', listaMes: '', listaAnio: '', logo: null, logoUrl: '' });
      setLogoPreview(null);
    } catch (error) {
      console.error('Error al guardar marca:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      alert(`Error al guardar marca: ${errorMessage}`);
    } finally {
      setIsUploading(false);
    }
  };

  const listaYearOptions = React.useMemo(() => {
    const cy = new Date().getFullYear();
    return Array.from({ length: 12 }, (_, i) => cy - 6 + i);
  }, []);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop flex items-center justify-center z-50 p-4 sm:p-6 md:p-8">
      <div className="modal-content w-full max-w-md sm:max-w-lg max-h-[90vh] flex flex-col overflow-hidden mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 md:p-8 border-b border-neutral-200 flex-shrink-0">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-neutral-900" style={{ fontFamily: 'Playfair Display, serif' }}>
            {editingBrand ? 'Editar Marca' : 'Nueva Marca'}
          </h2>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 transition-colors p-2 sm:p-3 rounded-xl sm:rounded-2xl hover:bg-neutral-100"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" />
          </button>
        </div>

        {/* Form Content */}
        <div className="p-4 sm:p-6 md:p-8 space-y-6 sm:space-y-8 overflow-y-auto flex-1">
          {/* Logo Upload */}
          <div>
            <label className="form-label text-base sm:text-lg">
              Logo de la marca
            </label>
            <div className="border-2 border-dashed border-neutral-300 rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 bg-neutral-50/50 hover:border-amber-400 transition-colors duration-300">
              {logoPreview ? (
                <div className="text-center">
                  <img
                    src={logoPreview}
                    alt="Preview"
                    className="mx-auto h-24 w-24 sm:h-32 sm:w-32 md:h-40 md:w-40 object-contain bg-white rounded-xl sm:rounded-2xl mb-4 sm:mb-6 shadow-premium border border-neutral-200 p-2 sm:p-3 md:p-4"
                  />
                  <label className="btn-secondary space-x-2 sm:space-x-3 cursor-pointer">
                    <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>
                    Cambiar logo
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/svg+xml"
                      onChange={handleLogoUpload}
                      className="hidden"
                      disabled={isUploading}
                    />
                  </label>
                </div>
              ) : (
                <div className="text-center">
                  <div className="mx-auto h-24 w-24 sm:h-32 sm:w-32 md:h-40 md:w-40 bg-neutral-100 rounded-xl sm:rounded-2xl flex items-center justify-center mb-4 sm:mb-6 shadow-premium">
                    <Upload className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 text-neutral-400" />
                  </div>
                  <label className="btn-primary space-x-2 sm:space-x-3 cursor-pointer">
                    <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>
                    Subir logo
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/svg+xml"
                      onChange={handleLogoUpload}
                      className="hidden"
                      disabled={isUploading}
                    />
                  </label>
                  <p className="text-xs sm:text-sm text-neutral-500 mt-3 sm:mt-4 font-medium">
                    Formatos: JPEG, PNG, WebP, SVG (máx. 2MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Brand Name */}
          <div>
            <label className="form-label text-base sm:text-lg">
              Nombre de la marca *
            </label>
            <input
              type="text"
              value={brandData.name}
              onChange={(e) => setBrandData(prev => ({ ...prev, name: e.target.value }))}
              className="form-input text-sm sm:text-base md:text-lg"
              placeholder="Ingrese el nombre de la marca"
              required
            />
          </div>

          {/* Department */}
          <div>
            <label className="form-label text-base sm:text-lg">
              Departamento *
            </label>
            <select
              value={brandData.department}
              onChange={(e) => setBrandData(prev => ({ ...prev, department: e.target.value }))}
              className="form-select text-sm sm:text-base md:text-lg"
              required
            >
              <option value="">Seleccionar departamento</option>
              {CATEGORIES.map(dept => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="form-label text-base sm:text-lg">
              Descripción
            </label>
            <textarea
              value={brandData.description}
              onChange={(e) => setBrandData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
              className="form-input text-sm sm:text-base md:text-lg resize-none"
              placeholder="Descripción de la marca (opcional)"
            />
          </div>

          {/* Mes y año de lista proveedor (indicador en catálogo: ej. Lista: Marzo 2026) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div>
              <label className="form-label text-base sm:text-lg">
                Mes de la lista
              </label>
              <select
                value={brandData.listaMes === '' ? '' : String(brandData.listaMes)}
                onChange={(e) => {
                  const v = e.target.value;
                  setBrandData(prev => ({
                    ...prev,
                    listaMes: v === '' ? '' : Number(v)
                  }));
                }}
                className="form-select text-sm sm:text-base md:text-lg"
              >
                <option value="">Sin definir</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {MONTH_NAMES_ES[m]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label text-base sm:text-lg">
                Año de la lista
              </label>
              <select
                value={brandData.listaAnio === '' ? '' : String(brandData.listaAnio)}
                onChange={(e) => {
                  const v = e.target.value;
                  setBrandData(prev => ({
                    ...prev,
                    listaAnio: v === '' ? '' : Number(v)
                  }));
                }}
                className="form-select text-sm sm:text-base md:text-lg"
              >
                <option value="">Año actual (automático)</option>
                {listaYearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-neutral-500 -mt-2">
            En el catálogo verás algo como: Lista: Marzo 2026. Si no eliges año, se usa el año en curso.
          </p>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-4 md:space-x-6 p-4 sm:p-6 md:p-8 border-t border-neutral-200 bg-neutral-50/50 flex-shrink-0">
          <button
            onClick={onClose}
            className="btn-secondary px-6 py-3 sm:px-8 sm:py-4 order-2 sm:order-1"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={!brandData.name.trim() || (!editingBrand && !brandData.department?.trim()) || isUploading}
            className="btn-primary px-6 py-3 sm:px-8 sm:py-4 space-x-2 sm:space-x-3 disabled:bg-neutral-300 disabled:cursor-not-allowed order-1 sm:order-2"
          >
            {isUploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 border-b-2 border-white"></div>
                <span>Subiendo...</span>
              </>
            ) : (
              <span className="text-sm sm:text-base">{editingBrand ? 'Actualizar marca' : 'Guardar marca'}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddBrandModal;