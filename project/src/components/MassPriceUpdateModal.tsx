import React, { useState, useRef } from 'react';
import { X, Download, Upload, AlertCircle, CheckCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { getBrands } from '../lib/brands';
import { createProduct, getProductsByBrand } from '../lib/products';
import { updateProductPrices } from '../lib/mass-price-update';
import { parseExcelNumber } from '../lib/utils';

interface MassPriceUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MassPriceUpdateModal: React.FC<MassPriceUpdateModalProps> = ({ isOpen, onClose }) => {
  const [brands, setBrands] = useState<any[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCreatingMissing, setIsCreatingMissing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [progress, setProgress] = useState<{ current: number; total: number; percentage: number } | null>(null);
  const [missingProducts, setMissingProducts] = useState<any[]>([]);
  const [isMissingModalOpen, setIsMissingModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      loadBrands();
    }
  }, [isOpen]);

  const loadBrands = async () => {
    try {
      const brandsData = await getBrands(true);
      setBrands(brandsData);
    } catch (error) {
      console.error('Error loading brands:', error);
      setMessage({ type: 'error', text: 'Error al cargar las marcas' });
    }
  };

  const handleDownloadExcel = async () => {
    if (!selectedBrandId) {
      setMessage({ type: 'error', text: 'Por favor selecciona una marca' });
      return;
    }

    setIsLoading(true);
    setMessage(null);
    setProgress({ current: 0, total: 100, percentage: 0 });

    try {
      setProgress({ current: 1, total: 3, percentage: 33 });
      const products = await getProductsByBrand(selectedBrandId, true);

      if (products.length === 0) {
        setMessage({ type: 'info', text: 'No hay productos para esta marca' });
        setIsLoading(false);
        setProgress(null);
        return;
      }

      setProgress({ current: 2, total: 3, percentage: 66 });

      // Plantilla: SOLO columnas requeridas (sin campos internos de Supabase)
      const excelData = products.map((product: any) => ({
        clave: product.clave ?? '',
        nombre: product.nombre ?? '',
        codigo: product.codigo ?? '',
        codigo_barras: product.codigo_barras ?? '',
        precio: product.precio ?? 0,
        medida: product.medida ?? '',
        rendimiento_m2: product.rendimiento_m2 ?? '',
        precio_m2: product.precio_m2 ?? 0,
        unidad: product.unidad ?? '',
      }));

      const worksheet = XLSX.utils.json_to_sheet(excelData);

      worksheet['!cols'] = [
        { wch: 18 }, // clave
        { wch: 40 }, // nombre
        { wch: 18 }, // codigo
        { wch: 22 }, // codigo_barras
        { wch: 12 }, // precio
        { wch: 16 }, // medida
        { wch: 16 }, // rendimiento_m2
        { wch: 12 }, // precio_m2
        { wch: 12 }, // unidad
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Precios');

      const selectedBrand = brands.find(b => b.id === selectedBrandId);
      const fileName = `precios_${selectedBrand?.name || 'marca'}_${new Date().toISOString().split('T')[0]}.xlsx`;

      setProgress({ current: 3, total: 3, percentage: 100 });

      XLSX.writeFile(workbook, fileName);

      setMessage({
        type: 'success',
        text: `Archivo descargado: ${products.length} productos exportados`
      });
    } catch (error) {
      console.error('Error downloading Excel:', error);
      setMessage({
        type: 'error',
        text: 'Error al generar el archivo Excel'
      });
    } finally {
      setIsLoading(false);
      setTimeout(() => setProgress(null), 500);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!selectedBrandId) {
      setMessage({ type: 'error', text: 'Por favor selecciona una marca primero' });
      event.target.value = '';
      return;
    }

    setIsProcessing(true);
    setMessage(null);
    setProgress(null);

    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        if (jsonData.length === 0) {
          setMessage({ type: 'error', text: 'El archivo está vacío' });
          setIsProcessing(false);
          return;
        }

        const REQUIRED_COLUMNS = [
          'clave',
          'nombre',
          'precio',
          'medida',
          'rendimiento_m2',
          'precio_m2',
          'unidad',
        ];

        const headerKeys = Object.keys((jsonData as any[])[0] ?? {});
        const missing = REQUIRED_COLUMNS.filter((c) => !headerKeys.includes(c));
        if (missing.length > 0) {
          setMessage({ type: 'error', text: `Faltan columnas: ${missing.join(', ')}` });
          setIsProcessing(false);
          return;
        }

        const priceUpdates = (jsonData as any[])
          .filter((row) => {
            const clave = row.clave !== undefined && row.clave !== null ? String(row.clave).trim() : '';
            const hasPrice = row.precio !== undefined && row.precio !== null && String(row.precio).trim() !== '';
            return clave !== '' && hasPrice;
          })
          .map((row) => {
            const precio = parseExcelNumber(row.precio);
            if (precio === undefined || precio < 0 || !Number.isFinite(precio)) {
              return null;
            }
            const update: any = {
              clave: String(row.clave).trim(),
              nombre: row.nombre !== undefined && row.nombre !== null ? String(row.nombre).trim() : undefined,
              precio,
              codigo: row.codigo !== undefined && row.codigo !== null ? String(row.codigo).trim() : undefined,
              codigo_barras:
                row.codigo_barras !== undefined && row.codigo_barras !== null ? String(row.codigo_barras).trim() : undefined,
              medida: row.medida !== undefined && row.medida !== null ? String(row.medida).trim() : undefined,
              unidad: row.unidad !== undefined && row.unidad !== null ? String(row.unidad).trim() : undefined,
            };

            if (row.rendimiento_m2 !== undefined && row.rendimiento_m2 !== null && row.rendimiento_m2 !== '') {
              const v = parseExcelNumber(row.rendimiento_m2);
              if (v !== undefined && v > 0) update.rendimiento_m2 = v;
            }

            if (row.precio_m2 !== undefined && row.precio_m2 !== null && row.precio_m2 !== '') {
              const v = parseExcelNumber(row.precio_m2);
              if (v !== undefined && v >= 0) update.precio_m2 = v;
            }

            return update;
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        if (priceUpdates.length === 0) {
          setMessage({
            type: 'error',
            text: 'No se encontraron filas válidas con clave/nombre/descripción y precio'
          });
          setIsProcessing(false);
          return;
        }

        const result = await updateProductPrices(
          selectedBrandId,
          priceUpdates,
          (current, total, percentage) => {
            setProgress({ current, total, percentage });
          }
        );

        setProgress(null);

        if (result.updatedCount > 0) {
          setMessage({
            type: 'success',
            text: `✓ ${result.updatedCount} productos actualizados correctamente${result.notFoundCount > 0 ? `. ${result.notFoundCount} claves no encontradas` : ''}`
          });
        } else {
          setMessage({
            type: 'error',
            text: 'No se pudo actualizar ningún producto. Verifica las claves del archivo'
          });
        }

        if (result.notFound && result.notFound.length > 0) {
          setMissingProducts(result.notFound as any[]);
          setIsMissingModalOpen(true);
        }

      } catch (error) {
        console.error('Error processing file:', error);
        setMessage({
          type: 'error',
          text: 'Error al procesar el archivo. Verifica el formato'
        });
      } finally {
        setIsProcessing(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };

    reader.onerror = () => {
      setMessage({ type: 'error', text: 'Error al leer el archivo' });
      setIsProcessing(false);
    };

    reader.readAsArrayBuffer(file);
  };

  const handleUploadClick = () => {
    if (!selectedBrandId) {
      setMessage({ type: 'error', text: 'Por favor selecciona una marca primero' });
      return;
    }
    fileInputRef.current?.click();
  };

  const handleDownloadMissingExcel = () => {
    if (!missingProducts || missingProducts.length === 0) return;
    const selectedBrand = brands.find(b => b.id === selectedBrandId);

    const excelData = missingProducts.map((p: any) => ({
      clave: p.clave ?? '',
      nombre: p.nombre ?? '',
      codigo: p.codigo ?? '',
      codigo_barras: p.codigo_barras ?? '',
      precio: p.precio ?? 0,
      medida: p.medida ?? '',
      rendimiento_m2: p.rendimiento_m2 ?? '',
      precio_m2: p.precio_m2 ?? 0,
      unidad: p.unidad ?? '',
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    worksheet['!cols'] = [
      { wch: 18 }, // clave
      { wch: 40 }, // nombre
      { wch: 18 }, // codigo
      { wch: 22 }, // codigo_barras
      { wch: 12 }, // precio
      { wch: 16 }, // medida
      { wch: 16 }, // rendimiento_m2
      { wch: 12 }, // precio_m2
      { wch: 12 }, // unidad
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'NoEncontrados');
    const fileName = `precios_no_encontrados_${selectedBrand?.name || 'marca'}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  const handleCreateMissingAsNew = async () => {
    if (!selectedBrandId || !missingProducts || missingProducts.length === 0) return;

    setIsCreatingMissing(true);
    setMessage(null);
    setProgress({ current: 0, total: missingProducts.length, percentage: 0 });

    let created = 0;
    let failed = 0;
    const errorDetails: string[] = [];

    for (let i = 0; i < missingProducts.length; i++) {
      const p: any = missingProducts[i];
      const clave = (p.clave ?? '').toString().trim();

      try {
        if (!clave) {
          throw new Error('Falta clave');
        }

        const nombreRaw = (p.nombre ?? '').toString().trim();
        const nombre = nombreRaw || clave;

        let unidad = (p.unidad ?? '').toString().trim();
        if (!unidad) unidad = 'Pza';

        const precio = parseExcelNumber(p.precio);
        if (precio === undefined || precio < 0 || !Number.isFinite(precio)) {
          throw new Error('Precio inválido o vacío (revisa formato del Excel)');
        }

        let rendimiento_m2: number | null = null;
        const rM2 = parseExcelNumber(p.rendimiento_m2);
        if (rM2 !== undefined && rM2 > 0) rendimiento_m2 = rM2;

        let precio_m2: number | null = null;
        const pM2 = parseExcelNumber(p.precio_m2);
        if (pM2 !== undefined && pM2 >= 0) precio_m2 = pM2;

        await createProduct({
          nombre,
          clave,
          codigo: p.codigo ? String(p.codigo).trim() : null,
          codigo_barras: p.codigo_barras ? String(p.codigo_barras).trim() : null,
          descripcion: null,
          precio,
          medida: p.medida ? String(p.medida).trim() : null,
          rendimiento_m2,
          precio_m2,
          marca_id: selectedBrandId,
          formato_id: null,
          departamento: 'General',
          unidad,
          imagen_url: null,
          especificaciones: {},
          cantidad_stock: 0,
          stock_minimo: 0,
          activo: true,
        });
        created++;
      } catch (err) {
        console.error('Error creating missing product:', err);
        failed++;
        const msg = err instanceof Error ? err.message : String(err);
        if (errorDetails.length < 8) {
          errorDetails.push(`${clave || '(sin clave)'}: ${msg}`);
        }
      } finally {
        const current = i + 1;
        const total = missingProducts.length;
        const percentage = Math.round((current / total) * 100);
        setProgress({ current, total, percentage });
      }
    }

    setIsCreatingMissing(false);
    setTimeout(() => setProgress(null), 500);

    const detailText =
      errorDetails.length > 0 ? ` Detalle: ${errorDetails.join(' · ')}` : '';
    setMessage({
      type: failed === 0 ? 'success' : failed === missingProducts.length ? 'error' : 'info',
      text: `Nuevos creados: ${created}${failed > 0 ? `. Fallidos: ${failed}.${detailText}` : ''}`
    });
    if (created > 0 || failed === 0) {
      setIsMissingModalOpen(false);
      setMissingProducts([]);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 sm:p-6 md:p-8">
      {isMissingModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-neutral-900">Productos no encontrados</h3>
                <p className="text-sm text-neutral-600">
                  {missingProducts.length} filas no se pudieron asociar por <strong>clave</strong>.
                </p>
              </div>
              <button
                onClick={() => setIsMissingModalOpen(false)}
                className="text-neutral-500 hover:text-neutral-800 transition-colors p-2 hover:bg-neutral-100 rounded-lg"
                disabled={isCreatingMissing}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-auto flex-1">
              <div className="overflow-x-auto border rounded-xl">
                <table className="min-w-full text-sm">
                  <thead className="bg-neutral-50">
                    <tr className="text-left text-neutral-700">
                      <th className="px-3 py-2">Clave</th>
                      <th className="px-3 py-2">Nombre</th>
                      <th className="px-3 py-2">Precio</th>
                      <th className="px-3 py-2">Unidad</th>
                    </tr>
                  </thead>
                  <tbody>
                    {missingProducts.map((p: any, idx: number) => (
                      <tr key={`${p.clave ?? 'sin_clave'}-${idx}`} className="border-t">
                        <td className="px-3 py-2 font-mono">{p.clave ?? ''}</td>
                        <td className="px-3 py-2">{p.nombre ?? ''}</td>
                        <td className="px-3 py-2">{p.precio ?? ''}</td>
                        <td className="px-3 py-2">{p.unidad ?? ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-6 py-4 border-t flex flex-col sm:flex-row gap-3 justify-end">
              <button
                onClick={handleDownloadMissingExcel}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-50"
                disabled={missingProducts.length === 0}
              >
                Descargar Excel
              </button>
              <button
                onClick={handleCreateMissingAsNew}
                className="px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold disabled:opacity-50"
                disabled={missingProducts.length === 0 || isCreatingMissing}
              >
                {isCreatingMissing ? 'Agregando...' : 'Agregar como nuevos'}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md sm:max-w-xl max-h-[90vh] flex flex-col overflow-hidden mx-4">
        <div className="bg-gradient-to-r from-amber-600 to-amber-700 px-6 py-5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Upload className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                Actualización Masiva de Precios
              </h2>
              <p className="text-amber-100 text-sm">
                Gestiona precios por marca
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-lg"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          <div>
            <label className="block text-sm font-semibold text-neutral-700 mb-2">
              Seleccionar Marca
            </label>
            <select
              value={selectedBrandId}
              onChange={(e) => {
                setSelectedBrandId(e.target.value);
                setMessage(null);
              }}
              className="w-full px-4 py-3 rounded-xl border border-neutral-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 transition-all text-neutral-900"
            >
              <option value="">-- Selecciona una marca --</option>
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-neutral-50 rounded-xl p-4 space-y-3">
            <h3 className="font-semibold text-neutral-900 text-sm">
              Instrucciones
            </h3>
            <ol className="text-sm text-neutral-600 space-y-2 list-decimal list-inside">
              <li>Selecciona una marca del menú desplegable</li>
              <li>Descarga el archivo Excel con los productos actuales</li>
              <li>Modifica las columnas necesarias según el producto</li>
              <li>Guarda el archivo y súbelo usando el botón de carga</li>
            </ol>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-3">
              <p className="text-xs text-blue-800">
                <strong>Identificación de productos:</strong> El sistema buscará cada producto usando únicamente la <strong>clave</strong>.
              </p>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-xs text-amber-800">
                Puedes actualizar <strong>precio</strong>, <strong>medida</strong>, <strong>rendimiento_m2</strong>, <strong>precio_m2</strong>, <strong>unidad</strong>, <strong>código</strong> y <strong>código de barras</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleDownloadExcel}
              disabled={!selectedBrandId || isLoading}
              className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
            >
              <Download className="w-5 h-5" />
              <span>{isLoading ? 'Generando...' : 'Descargar Excel'}</span>
            </button>

            <button
              onClick={handleUploadClick}
              disabled={!selectedBrandId || isProcessing}
              className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl font-semibold hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
            >
              <Upload className="w-5 h-5" />
              <span>{isProcessing ? 'Procesando...' : 'Cargar Excel'}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          {progress && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm font-medium text-neutral-700">
                <span>Procesando actualizaciones...</span>
                <span className="text-amber-600">{progress.percentage}%</span>
              </div>
              <div className="w-full bg-neutral-200 rounded-full h-3 overflow-hidden shadow-inner">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-600 transition-all duration-300 ease-out rounded-full shadow-lg"
                  style={{ width: `${progress.percentage}%` }}
                ></div>
              </div>
              <p className="text-xs text-neutral-500 text-center">
                {progress.current} de {progress.total} productos procesados
              </p>
            </div>
          )}

          {message && (
            <div
              className={`flex items-start space-x-3 p-4 rounded-xl ${
                message.type === 'success'
                  ? 'bg-green-50 border border-green-200'
                  : message.type === 'error'
                  ? 'bg-red-50 border border-red-200'
                  : 'bg-blue-50 border border-blue-200'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle
                  className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                    message.type === 'error' ? 'text-red-600' : 'text-blue-600'
                  }`}
                />
              )}
              <p
                className={`text-sm font-medium ${
                  message.type === 'success'
                    ? 'text-green-800'
                    : message.type === 'error'
                    ? 'text-red-800'
                    : 'text-blue-800'
                }`}
              >
                {message.text}
              </p>
            </div>
          )}
        </div>

        <div className="bg-neutral-50 px-6 py-4 flex justify-end flex-shrink-0 border-t border-neutral-200">
          <button
            onClick={onClose}
            className="px-6 py-2.5 text-neutral-700 hover:text-neutral-900 font-semibold transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default MassPriceUpdateModal;
