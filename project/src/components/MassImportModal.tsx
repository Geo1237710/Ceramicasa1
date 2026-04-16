import React, { useState, useRef } from 'react';
import { X, Download, Upload, FileSpreadsheet, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { CATEGORIES, getCategoryById } from '../lib/departments';
import { downloadExcelTemplate, validateExcelFile } from '../lib/excel-templates';
import { massImportProducts, ImportResult } from '../lib/mass-import';
import { useParams } from 'react-router-dom';

interface MassImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: () => void;
}

const MassImportModal: React.FC<MassImportModalProps> = ({
  isOpen,
  onClose,
  onImportComplete
}) => {
  const { brandId } = useParams();
  const [selectedCategory, setSelectedCategory] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [validationResult, setValidationResult] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [currentStep, setCurrentStep] = useState<'select' | 'upload' | 'validate' | 'import' | 'complete'>('select');
  const [importProgress, setImportProgress] = useState(0);
  const [importMessage, setImportMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset modal state when opening/closing
  React.useEffect(() => {
    if (!isOpen) {
      setSelectedCategory('');
      setUploadedFile(null);
      setValidationResult(null);
      setIsProcessing(false);
      setImportResult(null);
      setCurrentStep('select');
    }
  }, [isOpen]);

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setCurrentStep('upload');
  };

  const handleDownloadTemplate = () => {
    if (!selectedCategory) return;
    
    try {
      downloadExcelTemplate(selectedCategory);
    } catch (error) {
      console.error('Error downloading template:', error);
      alert('Error al descargar la plantilla');
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedCategory) return;

    // Validar tipo de archivo
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv'
    ];
    
    if (!allowedTypes.includes(file.type)) {
      alert('Tipo de archivo no permitido. Use archivos .xlsx, .xls o .csv');
      return;
    }

    setUploadedFile(file);
    setIsProcessing(true);
    setCurrentStep('validate');

    try {
      const result = await validateExcelFile(file, selectedCategory);
      setValidationResult(result);
      
      if (result.isValid) {
        setCurrentStep('import');
      } else {
        setCurrentStep('upload');
      }
    } catch (error) {
      console.error('Error validating file:', error);
      setValidationResult({
        isValid: false,
        errors: ['Error al validar el archivo']
      });
      setCurrentStep('upload');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImport = async () => {
    if (!validationResult?.data || !selectedCategory || !brandId) return;

    setIsProcessing(true);
    setImportProgress(0);
    setImportMessage('Preparando importación...');
    
    try {
      const result = await massImportProducts(
        validationResult.data,
        selectedCategory,
        brandId,
        (progress, message) => {
          setImportProgress(progress);
          setImportMessage(message);
        }
      );
      
      setImportResult(result);
      setCurrentStep('complete');
      
      // Notificar al componente padre
      onImportComplete();
      
    } catch (error) {
      console.error('Error importing products:', error);
      alert('Error durante la importación: ' + (error instanceof Error ? error.message : 'Error desconocido'));
    } finally {
      setIsProcessing(false);
      setImportProgress(0);
      setImportMessage('');
    }
  };

  const handleStartOver = () => {
    setSelectedCategory('');
    setUploadedFile(null);
    setValidationResult(null);
    setImportResult(null);
    setImportProgress(0);
    setImportMessage('');
    setCurrentStep('select');
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop flex items-center justify-center z-50 p-4 sm:p-6 md:p-8">
      <div className="modal-content w-full max-w-md sm:max-w-2xl lg:max-w-4xl max-h-[90vh] flex flex-col overflow-hidden mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 md:p-8 border-b border-neutral-200 flex-shrink-0">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <FileSpreadsheet className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-amber-600" />
            <h2 className="text-lg sm:text-2xl md:text-3xl font-bold text-neutral-900" style={{ fontFamily: 'Playfair Display, serif' }}>
              <span className="hidden sm:inline">Importación Masiva de Productos</span>
              <span className="sm:hidden">Importar Productos</span>
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 transition-colors p-2 sm:p-3 rounded-xl sm:rounded-2xl hover:bg-neutral-100"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" />
          </button>
        </div>

        {/* Progress Steps */}
        <div className="px-4 sm:px-6 md:px-8 py-4 sm:py-6 bg-neutral-50/50 border-b border-neutral-200 overflow-x-auto flex-shrink-0">
          <div className="flex items-center justify-between min-w-max sm:min-w-0">
            {[
              { key: 'select', label: 'Seleccionar Categoría' },
              { key: 'upload', label: 'Subir Archivo' },
              { key: 'validate', label: 'Validar Datos' },
              { key: 'import', label: 'Importar' },
              { key: 'complete', label: 'Completado' }
            ].map((step, index) => (
              <div key={step.key} className="flex items-center">
                <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-medium ${
                  currentStep === step.key 
                    ? 'bg-amber-600 text-white shadow-premium' 
                    : index < ['select', 'upload', 'validate', 'import', 'complete'].indexOf(currentStep)
                    ? 'bg-emerald-600 text-white shadow-premium'
                    : 'bg-neutral-300 text-neutral-600'
                }`}>
                  {index + 1}
                </div>
                <span className={`ml-1 sm:ml-2 text-xs sm:text-sm whitespace-nowrap ${
                  currentStep === step.key ? 'text-amber-600 font-semibold' : 'text-neutral-600 font-medium'
                }`}>
                  <span className="hidden sm:inline">{step.label}</span>
                  <span className="sm:hidden">{step.label.split(' ')[0]}</span>
                </span>
                {index < 4 && <div className="flex-1 h-px bg-neutral-300 mx-2 sm:mx-4" />}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 md:p-8 overflow-y-auto flex-1">
          {/* Step 1: Select Category */}
          {currentStep === 'select' && (
            <div className="space-y-6 sm:space-y-8">
              <div>
                <h3 className="text-xl sm:text-2xl font-semibold text-neutral-900 mb-6 sm:mb-8" style={{ fontFamily: 'Playfair Display, serif' }}>
                  Selecciona la categoría de productos a importar
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  {CATEGORIES.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => handleCategorySelect(category.id)}
                      className="p-4 sm:p-6 md:p-8 border-2 border-neutral-200 rounded-2xl sm:rounded-3xl hover:border-amber-500 hover:bg-amber-50 transition-all text-left card hover-lift"
                    >
                      <h4 className="font-semibold text-neutral-900 mb-2 sm:mb-3 text-base sm:text-lg md:text-xl">{category.name}</h4>
                      <p className="text-sm sm:text-base text-neutral-600 font-medium">
                        Columnas: {category.templateColumns.join(', ')}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Upload File */}
          {currentStep === 'upload' && (
            <div className="space-y-4 sm:space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                <div className="flex items-start space-x-2 sm:space-x-3">
                  <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium text-blue-900 text-sm sm:text-base">Categoría seleccionada: {getCategoryById(selectedCategory)?.name}</h4>
                    <p className="text-xs sm:text-sm text-blue-700 mt-1">
                      Descarga la plantilla Excel con las columnas correctas antes de subir tu archivo.
                    </p>
                  </div>
                </div>
              </div>

              {/* Download Template */}
              <div className="text-center">
                <button
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center space-x-2 px-4 py-2 sm:px-6 sm:py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm sm:text-base"
                >
                  <Download className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Descargar Plantilla Excel</span>
                </button>
                <p className="text-xs sm:text-sm text-gray-600 mt-2">
                  Archivo: plantilla_{selectedCategory}.xlsx
                </p>
              </div>

              {/* File Upload */}
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 sm:p-6 md:p-8">
                <div className="text-center">
                  <Upload className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
                  <h4 className="text-base sm:text-lg font-medium text-gray-900 mb-2">
                    Sube tu archivo Excel
                  </h4>
                  <p className="text-sm sm:text-base text-gray-600 mb-3 sm:mb-4">
                    Arrastra tu archivo aquí o haz clic para seleccionar
                  </p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 sm:px-6 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm sm:text-base"
                  >
                    Seleccionar Archivo
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <p className="text-xs text-gray-500 mt-1 sm:mt-2">
                    Formatos soportados: .xlsx, .xls, .csv
                  </p>
                </div>
              </div>

              {/* Validation Errors */}
              {validationResult && !validationResult.isValid && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4">
                  <div className="flex items-start space-x-2 sm:space-x-3">
                    <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-medium text-red-900 text-sm sm:text-base">Errores de validación</h4>
                      <ul className="text-xs sm:text-sm text-red-700 mt-1 space-y-1">
                        {validationResult.errors.map((error: string, index: number) => (
                          <li key={index}>• {error}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Back Button */}
              <div className="flex justify-start">
                <button
                  onClick={() => setCurrentStep('select')}
                  className="px-3 py-2 sm:px-4 sm:py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm sm:text-base"
                >
                  ← Cambiar Categoría
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Validate */}
          {currentStep === 'validate' && (
            <div className="flex items-center justify-center py-8 sm:py-12">
              <div className="text-center">
                <Loader className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 text-blue-600 animate-spin mx-auto mb-3 sm:mb-4" />
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">Validando archivo...</h3>
                <p className="text-sm sm:text-base text-gray-600">Por favor espera mientras validamos tu archivo</p>
              </div>
            </div>
          )}

          {/* Step 4: Import */}
          {currentStep === 'import' && validationResult?.isValid && (
            <div className="space-y-4 sm:space-y-6">
              {/* Progress Section */}
              {isProcessing && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 sm:p-6">
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <h4 className="font-medium text-blue-900 text-sm sm:text-base">Importando productos...</h4>
                    <span className="text-xs sm:text-sm font-medium text-blue-700">{importProgress}%</span>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="w-full bg-blue-100 rounded-full h-2 sm:h-3 mb-2 sm:mb-3">
                    <div 
                      className="bg-blue-600 h-2 sm:h-3 rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${importProgress}%` }}
                    ></div>
                  </div>
                  
                  {/* Progress Message */}
                  <p className="text-xs sm:text-sm text-blue-700">{importMessage}</p>
                  
                  {/* Processing Animation */}
                  <div className="flex items-center justify-center mt-3 sm:mt-4">
                    <Loader className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-blue-600 animate-spin mr-2" />
                    <span className="text-xs sm:text-sm text-blue-600">Procesando datos...</span>
                  </div>
                </div>
              )}

              <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4">
                <div className="flex items-start space-x-2 sm:space-x-3">
                  <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium text-green-900 text-sm sm:text-base">Archivo validado correctamente</h4>
                    <p className="text-xs sm:text-sm text-green-700 mt-1">
                      Se encontraron {validationResult.data?.length || 0} productos listos para importar.
                    </p>
                  </div>
                </div>
              </div>

              {/* Import Preview */}
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-200">
                  <h4 className="font-medium text-gray-900 text-sm sm:text-base">Vista previa (primeras 5 filas)</h4>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        {getCategoryById(selectedCategory)?.templateColumns.map((col) => (
                          <th key={col} className="px-2 sm:px-3 md:px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {validationResult.data?.slice(0, 5).map((row: any, index: number) => (
                        <tr key={index}>
                          {getCategoryById(selectedCategory)?.templateColumns.map((col) => (
                            <td key={col} className="px-2 sm:px-3 md:px-4 py-2 text-xs sm:text-sm text-gray-900 truncate max-w-[100px] sm:max-w-none">
                              {row[col] || '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Import Button */}
              {!isProcessing && (
                <div className="flex justify-center">
                <button
                  onClick={handleImport}
                  disabled={isProcessing}
                  className="px-6 py-3 sm:px-8 sm:py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center space-x-2 text-sm sm:text-base"
                >
                  <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Iniciar Importación</span>
                </button>
                </div>
              )}
            </div>
          )}

          {/* Step 5: Complete */}
          {currentStep === 'complete' && importResult && (
            <div className="space-y-4 sm:space-y-6">
              <div className="text-center">
                <CheckCircle className="w-12 h-12 sm:w-16 sm:h-16 text-green-600 mx-auto mb-3 sm:mb-4" />
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">Importación Completada</h3>
              </div>

              {/* Results Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4 text-center">
                  <div className="text-xl sm:text-2xl font-bold text-green-600">{importResult.success}</div>
                  <div className="text-xs sm:text-sm text-green-700">Productos importados</div>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4 text-center">
                  <div className="text-xl sm:text-2xl font-bold text-red-600">{importResult.errors}</div>
                  <div className="text-xs sm:text-sm text-red-700">Errores</div>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4 text-center">
                  <div className="text-xl sm:text-2xl font-bold text-blue-600">{importResult.total}</div>
                  <div className="text-xs sm:text-sm text-blue-700">Total procesados</div>
                </div>
              </div>

              {/* Error Details */}
              {importResult.errorDetails.length > 0 && (
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-200">
                    <h4 className="font-medium text-gray-900 text-sm sm:text-base">Detalles de errores</h4>
                  </div>
                  <div className="max-h-48 sm:max-h-60 overflow-y-auto">
                    {importResult.errorDetails.slice(0, 10).map((error, index) => (
                      <div key={index} className="px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-100 last:border-b-0">
                        <div className="text-xs sm:text-sm">
                          <span className="font-medium text-red-600">Fila {error.row}:</span>
                          <span className="text-gray-900 ml-2">{error.error}</span>
                        </div>
                      </div>
                    ))}
                    {importResult.errorDetails.length > 10 && (
                      <div className="px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-gray-500 text-center">
                        Y {importResult.errorDetails.length - 10} errores más...
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row justify-center space-y-2 sm:space-y-0 sm:space-x-4">
                <button
                  onClick={handleStartOver}
                  className="px-4 py-2 sm:px-6 sm:py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm sm:text-base"
                >
                  Nueva Importación
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2 sm:px-6 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm sm:text-base"
                >
                  Cerrar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MassImportModal;