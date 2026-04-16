import React, { useRef } from 'react';
import { X, Download, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';

interface Product {
  id: string;
  name: string;
  key: string;
  price: number;
  measure: string;
  image_url: string | null;
  brand?: {
    name: string;
  };
}

interface ProductLabelModalProps {
  product: Product;
  onClose: () => void;
}

export default function ProductLabelModal({ product, onClose }: ProductLabelModalProps) {
  const labelRef = useRef<HTMLDivElement>(null);
  const qrUrl = `${window.location.origin}/etiqueta/${product.id}`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = async () => {
    if (!labelRef.current) return;

    try {
      const canvas = await html2canvas(labelRef.current, {
        scale: 3,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const link = document.createElement('a');
      link.download = `etiqueta-${product.key || product.id}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (error) {
      console.error('Error generating label image:', error);
      alert('Error al generar la imagen de la etiqueta');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center no-print">
          <h2 className="text-xl font-semibold text-gray-900">Etiqueta del Producto</h2>
          <div className="flex gap-2">
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Descargar PNG
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <Printer className="w-4 h-4" />
              Imprimir
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-8 flex justify-center">
          <div
            ref={labelRef}
            className="label-container bg-white border-4 border-black"
            style={{
              width: '8in',
              height: '4in',
              display: 'flex',
              padding: '0.4in',
              gap: '0.4in'
            }}
          >
            <div className="flex-1 flex flex-col justify-center" style={{ minWidth: 0 }}>
              <h3 className="font-bold text-gray-900 mb-3 leading-tight" style={{ fontSize: '2.5rem', wordWrap: 'break-word' }}>
                {product.name}
              </h3>

              <div className="space-y-2">
                {product.key && (
                  <p className="text-gray-700" style={{ fontSize: '1.5rem' }}>
                    <span className="font-semibold">Clave:</span> {product.key}
                  </p>
                )}
                {product.measure && (
                  <p className="text-gray-700" style={{ fontSize: '1.5rem' }}>
                    <span className="font-semibold">Medida:</span> {product.measure}
                  </p>
                )}
              </div>
            </div>

            <div className="flex-shrink-0 flex items-center justify-center" style={{ width: '30%', maxWidth: '2.8in' }}>
              <QRCodeSVG
                value={qrUrl}
                size={240}
                level="M"
                includeMargin={false}
              />
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .label-container,
          .label-container * {
            visibility: visible;
          }
          .label-container {
            position: fixed;
            left: 0;
            top: 0;
            width: 8in !important;
            height: 4in !important;
            margin: 0;
            padding: 0.25in;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
          @page {
            size: 8in 4in;
            margin: 0;
          }
        }
      `}</style>
    </div>
  );
}
