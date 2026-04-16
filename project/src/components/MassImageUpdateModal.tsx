import React, { useState, useRef } from 'react';
import { X, Upload, CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { processBulkImages, type ImageUpdateResult } from '../lib/mass-image-update';

interface MassImageUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  brandId: string;
  onSuccess: () => void;
}

export default function MassImageUpdateModal({
  isOpen,
  onClose,
  brandId,
  onSuccess,
}: MassImageUpdateModalProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [results, setResults] = useState<ImageUpdateResult[]>([]);
  const [summary, setSummary] = useState<{
    total: number;
    success: number;
    notFound: number;
    errors: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    setSelectedFiles(imageFiles);
    setResults([]);
    setSummary(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const files = Array.from(e.dataTransfer.files);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    setSelectedFiles(imageFiles);
    setResults([]);
    setSummary(null);
  };

  const handleProcess = async () => {
    if (selectedFiles.length === 0) return;

    setIsProcessing(true);
    setResults([]);
    setSummary(null);
    setProgress({ current: 0, total: selectedFiles.length });

    try {
      const { results: processResults, summary: processSummary } = await processBulkImages(
        selectedFiles,
        brandId,
        (current, total) => {
          setProgress({ current, total });
        }
      );

      setResults(processResults);
      setSummary(processSummary);

      if (processSummary.success > 0) {
        onSuccess();
      }
    } catch (error) {
      console.error('Error processing images:', error);
      alert('Error al procesar las imágenes. Por favor, intente de nuevo.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    if (!isProcessing) {
      setSelectedFiles([]);
      setResults([]);
      setSummary(null);
      setProgress({ current: 0, total: 0 });
      onClose();
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'not_found':
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md sm:max-w-xl lg:max-w-3xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b">
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-900">
            Actualización Masiva de Imágenes
          </h2>
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="text-gray-400 hover:text-gray-600 disabled:opacity-50 flex-shrink-0 ml-2"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          <div className="mb-4 sm:mb-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4 mb-4">
              <h3 className="font-semibold text-blue-900 mb-2 text-sm sm:text-base">Instrucciones:</h3>
              <ul className="text-xs sm:text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>Selecciona múltiples archivos de imagen</li>
                <li className="break-words">El nombre de cada archivo debe ser exactamente la clave del producto (sin extensión)</li>
                <li className="break-words">Ejemplo: Si la clave es "A123", el archivo debe ser "A123.jpg" o "A123.png"</li>
                <li>Los formatos soportados son: JPG, JPEG, PNG, WEBP</li>
              </ul>
            </div>

            {!summary && (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                className="border-2 border-dashed border-gray-300 rounded-lg p-4 sm:p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
              >
                <Upload className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
                <p className="text-sm sm:text-base text-gray-600 mb-2">
                  Arrastra archivos aquí o haz clic para seleccionar
                </p>
                <p className="text-xs sm:text-sm text-gray-500">
                  {selectedFiles.length > 0
                    ? `${selectedFiles.length} archivo${selectedFiles.length > 1 ? 's' : ''} seleccionado${selectedFiles.length > 1 ? 's' : ''}`
                    : 'No hay archivos seleccionados'}
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>
            )}

            {isProcessing && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Procesando imágenes...
                  </span>
                  <span className="text-sm text-gray-600">
                    {progress.current} / {progress.total}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${(progress.current / progress.total) * 100}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {summary && (
              <div className="mt-4 sm:mt-6 bg-gray-50 border border-gray-200 rounded-lg p-3 sm:p-4">
                <h3 className="font-semibold text-gray-900 mb-3 text-sm sm:text-base">Resumen:</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                  <div className="text-center">
                    <div className="text-xl sm:text-2xl font-bold text-gray-900">{summary.total}</div>
                    <div className="text-xs sm:text-sm text-gray-600">Total</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xl sm:text-2xl font-bold text-green-600">{summary.success}</div>
                    <div className="text-xs sm:text-sm text-gray-600">Exitosos</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xl sm:text-2xl font-bold text-yellow-600">{summary.notFound}</div>
                    <div className="text-xs sm:text-sm text-gray-600">No encontrados</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xl sm:text-2xl font-bold text-red-600">{summary.errors}</div>
                    <div className="text-xs sm:text-sm text-gray-600">Errores</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {results.length > 0 && (
            <div className="mt-4 sm:mt-6">
              <h3 className="font-semibold text-gray-900 mb-3 text-sm sm:text-base">Resultados detallados:</h3>
              <div className="space-y-2 max-h-60 sm:max-h-96 overflow-y-auto">
                {results.map((result, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 bg-white border border-gray-200 rounded-lg"
                  >
                    <div className="flex-shrink-0 mt-0.5">
                      {getStatusIcon(result.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
                        <span className="font-medium text-gray-900 truncate text-xs sm:text-sm">
                          {result.fileName}
                        </span>
                        <span className="text-xs sm:text-sm text-gray-500">→</span>
                        <span className="text-xs sm:text-sm text-gray-600 break-all">
                          Clave: {result.productKey}
                        </span>
                      </div>
                      {result.productName && (
                        <div className="text-xs sm:text-sm text-gray-600 mt-1">
                          Producto: {result.productName}
                        </div>
                      )}
                      <div className="text-xs sm:text-sm text-gray-500 mt-1">
                        {result.message}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 p-4 sm:p-6 border-t bg-gray-50">
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="px-4 py-2 text-sm sm:text-base text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed order-2 sm:order-1"
          >
            {summary ? 'Cerrar' : 'Cancelar'}
          </button>
          {!summary && (
            <button
              onClick={handleProcess}
              disabled={selectedFiles.length === 0 || isProcessing}
              className="px-4 py-2 text-sm sm:text-base text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 order-1 sm:order-2"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                  <span>Procesando...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Procesar Imágenes</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
