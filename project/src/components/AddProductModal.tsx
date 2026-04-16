import React, { useState } from 'react';
import { X, Upload, Plus, Trash2 } from 'lucide-react';
import { uploadProductImage, updateProductImage } from '../lib/storage';
import { createProduct, updateProduct } from '../lib/products';
import { CATEGORIES, getCategoryById, validateCategoryData } from '../lib/departments';
import { getBrandById } from '../lib/brands';
import {
  getProductCustomFields,
  setProductCustomFields,
  customFieldsRowsToForm
} from '../lib/product-custom-fields';

interface CustomField {
  id: string;
  name: string;
  type: 'text' | 'number' | 'currency';
  value: string;
}

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (productData: any) => void;
  editingProduct?: any;
}

// Simular formatos existentes (en una app real vendrían de una API o estado global)
const existingFormats = [
  {
    id: '1',
    name: 'Formato 1 - Azulejos Básicos',
    columns: ['Clave', 'Color', 'Medida', 'Código']
  },
  {
    id: '2',
    name: 'Formato 2 - Porcelanatos',
    columns: ['Clave', 'Color', 'Medida', 'Código', 'Acabado', 'Resistencia']
  }
];

// Obtener todos los campos únicos de todos los formatos
const getFormatFields = () => {
  const allFields = new Set<string>();
  existingFormats.forEach(format => {
    format.columns.forEach(column => allFields.add(column));
  });
  return Array.from(allFields);
};

const AddProductModal: React.FC<AddProductModalProps> = ({ isOpen, onClose, onSave, editingProduct }) => {
  const [productData, setProductData] = useState({
    nombre: '',
    clave: '',
    codigo: '',
    codigo_barras: '',
    descripcion: '',
    precio: '',
    medida: '',
    rendimiento_m2: '',
    precio_m2: '',
    unidad: '',
    image: null as File | null
  });

  const [especificaciones, setEspecificaciones] = useState<Record<string, any>>({});
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [showAddField, setShowAddField] = useState(false);
  const [newField, setNewField] = useState({
    name: '',
    type: 'text' as 'text' | 'number' | 'currency'
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [currentBrand, setCurrentBrand] = useState<any>(null);

  // Cargar información de la marca actual (incluye departamento)
  React.useEffect(() => {
    const loadBrandInfo = async () => {
      const pathParts = window.location.pathname.split('/');
      const brandId = pathParts[2];
      
      if (brandId) {
        try {
          const brand = await getBrandById(brandId, true);
          const department = brand && (brand as any).department ? (brand as any).department : undefined;
          setCurrentBrand({ id: brandId, department: department || 'recubrimientos' });
        } catch (error) {
          console.error('Error loading brand:', error);
          setCurrentBrand({ id: brandId, department: 'recubrimientos' });
        }
      }
    };

    loadBrandInfo();
  }, []);

  // Inicializar campos al abrir el modal
  React.useEffect(() => {
    if (isOpen) {
      // Si estamos editando, cargar los datos del producto
      if (editingProduct) {
        setProductData({
          nombre: editingProduct.nombre || '',
          clave: editingProduct.clave || '',
          codigo: editingProduct.codigo || '',
          codigo_barras: editingProduct.codigo_barras || '',
          descripcion: editingProduct.descripcion || '',
          precio: editingProduct.precio?.toString() || '',
          medida: editingProduct.medida || '',
          rendimiento_m2: editingProduct.rendimiento_m2?.toString() || '',
          precio_m2: editingProduct.precio_m2?.toString() || '',
          unidad: editingProduct.unidad || '',
          image: null
        });
        setImagePreview(editingProduct.imagen_url || null);
        // Especificaciones del departamento (solo campos de la categoría)
        const existingSpecs = editingProduct.especificaciones || {};
        console.log('Loading existing specifications:', existingSpecs);
        setEspecificaciones(existingSpecs);
        // Campos extra: cargar desde tabla product_custom_fields (origen de verdad)
        const loadExtra = async () => {
          try {
            const rows = await getProductCustomFields(editingProduct.id);
            if (rows.length > 0) {
              setCustomFields(customFieldsRowsToForm(rows));
              return;
            }
          } catch (e) {
            console.warn('Could not load product_custom_fields, using especificaciones fallback:', e);
          }
          // Fallback: derivar desde especificaciones (productos antiguos)
          const departmentCategory = editingProduct.departamento
            ? CATEGORIES.find((c) => c.name === editingProduct.departamento)
            : null;
          const departmentFieldKeys = departmentCategory?.fields.map((f) => f.key) ?? [];
          const extraEntries = Object.entries(existingSpecs).filter(
            ([key]) => !departmentFieldKeys.includes(key)
          );
          setCustomFields(
            extraEntries.map(([name, value]) => ({
              id: name,
              name,
              type: 'text' as const,
              value: value != null ? String(value) : ''
            }))
          );
        };
        loadExtra();
      } else {
        // Modo crear - limpiar formulario
        setProductData({
          nombre: '',
          clave: '',
          codigo: '',
          codigo_barras: '',
          descripcion: '',
          precio: '',
          medida: '',
          rendimiento_m2: '',
          precio_m2: '',
          unidad: '',
          image: null
        });
        setEspecificaciones({});
        setCustomFields([]);
      }
      
      if (!editingProduct) {
        setImagePreview(null);
      }
    }
  }, [isOpen, editingProduct]);

  // Obtener departamento actual
  const currentDepartment = currentBrand ? getCategoryById(currentBrand.department) : null;

  const units = [
    'Pieza',
    'Caja',
    'Litro',
    'Kit',
    'Metro cuadrado',
    'Metro lineal',
    'Paquete'
  ];

  const fieldTypes = [
    { value: 'text', label: 'Texto' },
    { value: 'number', label: 'Numérico' },
    { value: 'currency', label: 'Moneda' }
  ];

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validar tipo de archivo
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        alert('Tipo de archivo no permitido. Use JPEG, PNG o WebP.');
        return;
      }

      // Validar tamaño (5MB máximo)
      if (file.size > 5 * 1024 * 1024) {
        alert('El archivo es demasiado grande. Máximo 5MB.');
        return;
      }

      setProductData(prev => ({ ...prev, image: file }));
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddCustomField = () => {
    if (newField.name.trim()) {
      const customField: CustomField = {
        id: Date.now().toString(),
        name: newField.name,
        type: newField.type,
        value: ''
      };
      setCustomFields(prev => [...prev, customField]);
      setNewField({ name: '', type: 'text' });
      setShowAddField(false);
    }
  };

  const handleRemoveCustomField = (id: string) => {
    setCustomFields(prev => prev.filter(field => field.id !== id));
  };

  const handleCustomFieldChange = (id: string, value: string) => {
    setCustomFields(prev => 
      prev.map(field => 
        field.id === id ? { ...field, value } : field
      )
    );
  };

  const handleSave = async () => {
    if (!productData.nombre.trim()) {
      alert('El nombre del producto es requerido');
      return;
    }


    if (!productData.unidad.trim()) {
      alert('La unidad de venta es requerida');
      return;
    }
    
    if (!productData.precio || parseFloat(productData.precio) < 0) {
      alert('El precio debe ser un número válido mayor o igual a 0');
      return;
    }

    // Validar especificaciones del departamento
    if (currentBrand && currentDepartment) {
      const validation = validateCategoryData(currentBrand.department, especificaciones);
      if (!validation.isValid) {
        alert(`Errores en especificaciones:\n${validation.errors.join('\n')}`);
        return;
      }
    }

    // Obtener brandId de la URL actual
    const pathParts = window.location.pathname.split('/');
    const brandId = pathParts[2];
    
    if (!brandId) {
      alert('No se pudo determinar la marca. Asegúrate de estar en la página correcta.');
      return;
    }
    setIsUploading(true);

    try {
      // Especificaciones en products = solo campos del departamento. Campos extra van a product_custom_fields.
      const departmentForSave =
        currentDepartment ||
        (editingProduct?.departamento && CATEGORIES.find((c) => c.name === editingProduct.departamento)) ||
        null;
      const departmentPart = departmentForSave
        ? Object.fromEntries(
            departmentForSave.fields.map((f) => [f.key, especificaciones[f.key] ?? ''])
          )
        : {};

      // Preparar datos para Supabase (sin campos extra en especificaciones)
      const productDataForDB = {
        nombre: productData.nombre.trim(),
        clave: productData.clave.trim() || null,
        codigo: productData.codigo.trim() || null,
        codigo_barras: productData.codigo_barras.trim() || null,
        descripcion: productData.descripcion.trim() || null,
        precio: parseFloat(productData.precio),
        medida: productData.medida.trim() || null,
        rendimiento_m2: productData.rendimiento_m2 ? parseFloat(productData.rendimiento_m2) : null,
        precio_m2: productData.precio_m2 ? parseFloat(productData.precio_m2) : null,
        marca_id: brandId,
        formato_id: null,
        departamento: currentDepartment?.name || 'General',
        unidad: productData.unidad,
        imagen_url: editingProduct?.imagen_url || null,
        especificaciones: departmentPart,
        cantidad_stock: 0,
        stock_minimo: 0,
        activo: true
      };

      console.log('Product data for DB:', productDataForDB);

      // Guardar producto en Supabase
      let savedProduct;
      if (editingProduct) {
        savedProduct = await updateProduct(editingProduct.id, productDataForDB);
        console.log('Producto actualizado:', savedProduct);
      } else {
        savedProduct = await createProduct(productDataForDB);
        console.log('Producto creado:', savedProduct);
      }

      // Guardar campos extra en la tabla product_custom_fields (siempre después de tener product.id)
      const fieldsToSave = customFields.map((f) => ({ name: f.name, value: f.value }));
      console.log('Guardando campos adicionales:', fieldsToSave.length, 'para producto', savedProduct.id, fieldsToSave);
      await setProductCustomFields(savedProduct.id, fieldsToSave);

      // Ahora subir la imagen si existe, usando el ID real del producto
      if (productData.image && savedProduct?.id) {
        console.log('Processing image upload...');
        console.log('Image file:', productData.image.name, productData.image.type, productData.image.size);
        console.log('Product ID:', savedProduct.id);

        try {
          const uploadResult = await updateProductImage(
            productData.image,
            brandId,
            savedProduct.id,
            savedProduct.imagen_url
          );
          console.log('Upload result:', uploadResult);

          // Actualizar el producto con la URL de la imagen
          savedProduct = await updateProduct(savedProduct.id, {
            ...productDataForDB,
            imagen_url: uploadResult.url
          });
          console.log('Product updated with image URL:', savedProduct);
        } catch (uploadError) {
          console.error('Error específico de upload:', uploadError);
          throw new Error(`Error al subir imagen: ${uploadError instanceof Error ? uploadError.message : 'Error desconocido'}`);
        }
      }
      
      // Mostrar mensaje de éxito
      alert(editingProduct ? 'Producto actualizado exitosamente. La imagen se actualizará en breve.' : 'Producto creado exitosamente');

      // Limpiar formulario
      setProductData({
        nombre: '',
        clave: '',
        codigo: '',
        codigo_barras: '',
        descripcion: '',
        precio: '',
        medida: '',
        rendimiento_m2: '',
        precio_m2: '',
        unidad: '',
        image: null
      });
      setCustomFields([]);
      setEspecificaciones({});
      setImagePreview(null);

      // Notificar al componente padre y cerrar modal
      onSave(savedProduct);
      onClose();
    } catch (error) {
      console.error('Error al guardar producto:', error);
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      
      // Mostrar error más específico
      if (errorMessage.includes('Bucket not found')) {
        alert('Error: Los buckets de almacenamiento no están configurados. Contacta al administrador.');
      } else if (errorMessage.includes('not authenticated')) {
        alert('Error: No estás autenticado. Por favor, inicia sesión nuevamente.');
      } else if (errorMessage.includes('File size')) {
        alert('Error: El archivo es demasiado grande. Máximo 5MB.');
      } else if (errorMessage.includes('brand_id')) {
        alert('Error: Problema con la marca seleccionada. Verifica que estés en la página correcta.');
      } else if (errorMessage.includes('price')) {
        alert('Error: El precio debe ser un número válido.');
      } else {
        alert(`Error al guardar producto: ${errorMessage}`);
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleEspecificacionChange = (fieldKey: string, value: string) => {
    setEspecificaciones(prev => ({
      ...prev,
      [fieldKey]: value
    }));
  };

  const renderCustomFieldInput = (field: CustomField) => {
    const baseClasses = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent";
    
    switch (field.type) {
      case 'number':
        return (
          <input
            type="number"
            value={field.value}
            onChange={(e) => handleCustomFieldChange(field.id, e.target.value)}
            className={baseClasses}
            placeholder="Ingrese un número"
          />
        );
      case 'currency':
        return (
          <div className="relative">
            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
            <input
              type="number"
              value={field.value}
              onChange={(e) => handleCustomFieldChange(field.id, e.target.value)}
              className={`${baseClasses} pl-8`}
              placeholder="0.00"
              step="0.01"
            />
          </div>
        );
      default:
        return (
          <input
            type="text"
            value={field.value}
            onChange={(e) => handleCustomFieldChange(field.id, e.target.value)}
            className={baseClasses}
            placeholder="Ingrese texto"
          />
        );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop flex items-center justify-center z-50 p-4 sm:p-6 md:p-8">
      <div className="modal-content w-full max-w-md sm:max-w-xl lg:max-w-2xl max-h-[90vh] flex flex-col overflow-hidden mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 md:p-8 border-b border-neutral-200 flex-shrink-0">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-neutral-900" style={{ fontFamily: 'Playfair Display, serif' }}>
            {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 md:gap-12">
            {/* Left Column - Image and Basic Info */}
            <div className="space-y-6 sm:space-y-8">
          {/* Image Upload */}
          <div>
              <label className="form-label text-base sm:text-lg">
              Imagen del producto
            </label>
              <div className="border-2 border-dashed border-neutral-300 rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 bg-neutral-50/50 hover:border-amber-400 transition-colors duration-300">
              {imagePreview ? (
                <div className="text-center">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="mx-auto h-32 w-32 sm:h-40 sm:w-40 md:h-48 md:w-48 object-contain bg-white rounded-xl sm:rounded-2xl mb-4 sm:mb-6 shadow-premium border border-neutral-200"
                  />
                    <label className="btn-secondary space-x-2 sm:space-x-3 cursor-pointer">
                      <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span>
                    Cambiar imagen
                      </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={isUploading}
                    />
                  </label>
                </div>
              ) : (
                <div className="text-center">
                    <div className="mx-auto h-32 w-32 sm:h-40 sm:w-40 md:h-48 md:w-48 bg-neutral-100 rounded-xl sm:rounded-2xl flex items-center justify-center mb-4 sm:mb-6 shadow-premium">
                      <Upload className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 text-neutral-400" />
                  </div>
                    <label className="btn-primary space-x-2 sm:space-x-3 cursor-pointer">
                      <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span>
                    Insertar imagen desde equipo
                      </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                      disabled={isUploading}
                    />
                  </label>
                    <p className="text-xs sm:text-sm text-neutral-500 mt-3 sm:mt-4 font-medium">
                    Formatos: JPEG, PNG, WebP (máx. 5MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Product Name */}
          <div>
              <label className="form-label text-base sm:text-lg">
              Nombre del producto *
            </label>
            <input
              type="text"
              value={productData.nombre}
              onChange={(e) => setProductData(prev => ({ ...prev, nombre: e.target.value }))}
              className="form-input text-sm sm:text-base md:text-lg"
              placeholder="Ingrese el nombre del producto"
              required
            />
          </div>
            </div>

            {/* Right Column - Details */}
            <div className="space-y-6 sm:space-y-8">
          {/* Clave */}
          <div>
              <label className="form-label text-base sm:text-lg">
              Clave del producto
            </label>
            <input
              type="text"
              value={productData.clave}
              onChange={(e) => setProductData(prev => ({ ...prev, clave: e.target.value }))}
              className="form-input text-sm sm:text-base md:text-lg"
              placeholder="Ingrese la clave única del producto"
            />
          </div>

          {/* Código */}
          <div>
              <label className="form-label text-base sm:text-lg">
              Código interno
            </label>
            <input
              type="text"
              value={productData.codigo}
              onChange={(e) => setProductData(prev => ({ ...prev, codigo: e.target.value }))}
              className="form-input text-sm sm:text-base md:text-lg"
              placeholder="Código interno del producto"
            />
          </div>

          {/* Código de Barras */}
          <div>
              <label className="form-label text-base sm:text-lg">
              Código de barras
            </label>
            <input
              type="text"
              value={productData.codigo_barras}
              onChange={(e) => setProductData(prev => ({ ...prev, codigo_barras: e.target.value }))}
              className="form-input text-sm sm:text-base md:text-lg"
              placeholder="Código de barras (opcional)"
            />
          </div>
            </div>
          </div>

          {/* Full Width Sections */}
          {/* Descripción */}
          <div>
            <label className="form-label text-base sm:text-lg">
              Descripción
            </label>
            <textarea
              value={productData.descripcion}
              onChange={(e) => setProductData(prev => ({ ...prev, descripcion: e.target.value }))}
              rows={3}
              className="form-input text-sm sm:text-base md:text-lg resize-none"
              placeholder="Descripción detallada del producto"
            />
          </div>

          {/* Grid for Unit, Price, and Measurements */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
          {/* Unit of Sale */}
          <div>
            <label className="form-label text-base sm:text-lg">
              Unidad de venta *
            </label>
            <select
              value={productData.unidad}
              onChange={(e) => setProductData(prev => ({ ...prev, unidad: e.target.value }))}
              className="form-select text-sm sm:text-base md:text-lg"
              required
            >
              <option value="">Seleccionar unidad</option>
              {units.map(unit => (
                <option key={unit} value={unit}>{unit}</option>
              ))}
            </select>
          </div>

          {/* Price */}
          <div>
            <label className="form-label text-base sm:text-lg">
              Precio (MXN) *
            </label>
            <div className="relative">
              <span className="absolute left-3 sm:left-4 md:left-6 top-1/2 transform -translate-y-1/2 text-neutral-500 text-sm sm:text-base md:text-lg">$</span>
              <input
                type="number"
                value={productData.precio}
                onChange={(e) => setProductData(prev => ({ ...prev, precio: e.target.value }))}
                className="form-input text-sm sm:text-base md:text-lg pl-8 sm:pl-10 md:pl-12"
                placeholder="0.00"
                step="0.01"
                required
              />
            </div>
            {productData.unidad && (
              <p className="text-xs sm:text-sm text-neutral-500 mt-2 font-medium">
                El precio se interpreta por {productData.unidad.toLowerCase()}
              </p>
            )}
          </div>

          {/* Medida */}
          <div>
            <label className="form-label text-base sm:text-lg">
              Medida
            </label>
            <input
              type="text"
              value={productData.medida}
              onChange={(e) => setProductData(prev => ({ ...prev, medida: e.target.value }))}
              className="form-input text-sm sm:text-base md:text-lg"
              placeholder="ej. 30x30 cm, 60x60 cm"
            />
          </div>
          </div>

          {/* Grid for M2 calculations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
          {/* M² por caja */}
          <div>
            <label className="form-label text-base sm:text-lg">
              M² por caja
            </label>
            <div className="relative">
              <input
                type="number"
                value={productData.rendimiento_m2}
                onChange={(e) => setProductData(prev => ({ ...prev, rendimiento_m2: e.target.value }))}
                className="form-input text-sm sm:text-base md:text-lg pr-16 sm:pr-20"
                placeholder="1.44"
                step="0.01"
                min="0"
              />
              <span className="absolute right-3 sm:right-4 md:right-6 top-1/2 transform -translate-y-1/2 text-neutral-500 text-xs sm:text-sm md:text-base font-medium">
                m²
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-500 mt-2 font-medium">
              Metros cuadrados que cubre una caja
            </p>
          </div>

          {/* Precio M2 */}
          <div>
            <label className="form-label text-base sm:text-lg">
              Precio por M²
            </label>
            <div className="relative">
              <span className="absolute left-3 sm:left-4 md:left-6 top-1/2 transform -translate-y-1/2 text-neutral-500 text-sm sm:text-base md:text-lg">$</span>
              <input
                type="number"
                value={productData.precio_m2}
                onChange={(e) => setProductData(prev => ({ ...prev, precio_m2: e.target.value }))}
                className="form-input text-sm sm:text-base md:text-lg pl-8 pr-20 sm:pl-10 sm:pr-24 md:pl-12"
                placeholder="50.00"
                step="0.01"
                min="0"
              />
              <span className="absolute right-3 sm:right-4 md:right-6 top-1/2 transform -translate-y-1/2 text-neutral-500 text-xs sm:text-sm md:text-base font-medium">
                MXN/m²
              </span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-500 mt-2 font-medium">
              Precio calculado por metro cuadrado
            </p>
          </div>
          </div>

          {/* Departamento actual */}
          {currentDepartment && (
            <div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl sm:rounded-2xl p-4 sm:p-6 mb-4 sm:mb-6">
                <h3 className="font-semibold text-amber-900 mb-2 sm:mb-3 text-base sm:text-lg">
                  Departamento: {currentDepartment.name}
                </h3>
                <p className="text-sm sm:text-base text-amber-700 font-medium">
                  Los siguientes campos son específicos para este departamento (opcionales):
                </p>
              </div>
              
              <label className="form-label text-base sm:text-lg mb-4 sm:mb-6">
                Especificaciones del departamento
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {currentDepartment.fields.map(field => (
                  <div key={field.key}>
                    <label className="form-label">
                      {field.label} {field.required && <span className="text-red-600">*</span>}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        value={especificaciones[field.key] || ''}
                        onChange={(e) => handleEspecificacionChange(field.key, e.target.value)}
                        className="form-select"
                        required={field.required}
                      >
                        <option value="">Seleccionar {field.label.toLowerCase()}</option>
                        {field.options?.map(option => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    ) : (
                      <div className="relative">
                        <input
                          type={field.type}
                          value={especificaciones[field.key] || ''}
                          onChange={(e) => handleEspecificacionChange(field.key, e.target.value)}
                          className="form-input"
                          placeholder={field.placeholder}
                          required={field.required}
                        />
                        {field.unit && (
                          <span className="absolute right-3 sm:right-4 md:right-6 top-1/2 transform -translate-y-1/2 text-neutral-500 text-xs sm:text-sm font-medium">
                            {field.unit}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Custom Fields */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4">
              <label className="form-label text-base sm:text-lg">
                Campos adicionales personalizables
              </label>
              <button
                onClick={() => setShowAddField(true)}
                className="btn-ghost space-x-1 sm:space-x-2 text-amber-600 border border-amber-600 hover:bg-amber-50 w-full sm:w-auto justify-center"
              >
                <Plus className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>Agregar campo</span>
              </button>
            </div>

            {/* Add Field Form */}
            {showAddField && (
              <div className="bg-neutral-50 p-4 sm:p-6 rounded-xl sm:rounded-2xl mb-4 sm:mb-6 border border-neutral-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
                  <div>
                    <label className="form-label">
                      Nombre del campo
                    </label>
                    <input
                      type="text"
                      value={newField.name}
                      onChange={(e) => setNewField(prev => ({ ...prev, name: e.target.value }))}
                      className="form-input"
                      placeholder="ej. Medida, Color, Acabado..."
                    />
                  </div>
                  <div>
                    <label className="form-label">
                      Tipo de campo
                    </label>
                    <select
                      value={newField.type}
                      onChange={(e) => setNewField(prev => ({ ...prev, type: e.target.value as any }))}
                      className="form-select"
                    >
                      {fieldTypes.map(type => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
                  <button
                    onClick={handleAddCustomField}
                    className="btn-primary space-x-2 justify-center"
                  >
                    <span>Agregar</span>
                  </button>
                  <button
                    onClick={() => setShowAddField(false)}
                    className="btn-secondary justify-center"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {/* Custom Fields List */}
            {customFields.length > 0 && (
              <div className="space-y-4 sm:space-y-6">
                {customFields.map(field => (
                  <div key={field.id} className="flex flex-col sm:flex-row items-stretch sm:items-end space-y-2 sm:space-y-0 sm:space-x-4">
                    <div className="flex-1">
                      <label className="form-label">
                        {field.name}
                        <span className="text-xs sm:text-sm text-neutral-500 ml-2 font-normal">
                          ({fieldTypes.find(t => t.value === field.type)?.label})
                        </span>
                      </label>
                      {renderCustomFieldInput(field)}
                    </div>
                    <button
                      onClick={() => handleRemoveCustomField(field.id)}
                      className="p-2 sm:p-3 text-red-600 hover:bg-red-50 rounded-xl sm:rounded-2xl transition-colors self-center sm:self-auto"
                    >
                      <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {customFields.length > 0 && (
              <div className="mt-4 sm:mt-6 p-4 sm:p-6 bg-amber-50 border border-amber-200 rounded-xl sm:rounded-2xl">
                <p className="text-sm sm:text-base text-amber-800 font-medium">
                  ⚠️ Estos campos forman parte de los formatos anteriormente creados y se aplican a todos los productos de esta marca
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-4 md:space-x-6 p-4 sm:p-6 md:p-8 border-t border-neutral-200 bg-neutral-50/50 flex-shrink-0">
          <button
            onClick={onClose}
            className="btn-secondary px-6 py-3 sm:px-8 sm:py-4 order-2 sm:order-1 justify-center"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={isUploading}
            className="btn-primary px-6 py-3 sm:px-8 sm:py-4 space-x-2 sm:space-x-3 disabled:bg-neutral-300 disabled:cursor-not-allowed order-1 sm:order-2 justify-center"
          >
            {isUploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 border-b-2 border-white"></div>
                <span>Subiendo...</span>
              </>
            ) : (
              <span className="text-sm sm:text-base">{editingProduct ? 'Actualizar producto' : 'Guardar producto'}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddProductModal;