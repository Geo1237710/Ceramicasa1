import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Package } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface Product {
  id: string;
  nombre: string;
  clave: string | null;
  precio: number;
  precio_m2: number | null;
  medida: string | null;
  rendimiento_m2: number | null;
  imagen_url: string | null;
  marca_id: string;
  departamento: string | null;
  brands: {
    name: string;
  } | null;
}

export default function VirtualLabel() {
  const { productId } = useParams<{ productId: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProduct();
  }, [productId]);

  const loadProduct = async () => {
    if (!productId) {
      setError('ID de producto no válido');
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          brands:marca_id (name)
        `)
        .eq('id', productId)
        .eq('activo', true)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        setError('Producto no encontrado');
      } else {
        setProduct(data);
      }
    } catch (err) {
      console.error('Error loading product:', err);
      setError('Error al cargar el producto');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Cargando producto...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Package className="w-10 h-10 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Producto no encontrado</h1>
          <p className="text-gray-600">{error || 'El producto que buscas no está disponible'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl overflow-hidden max-w-md w-full">
        <div className="bg-gradient-to-r from-slate-700 to-slate-800 p-6 text-center">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
            <Package className="w-8 h-8 text-slate-700" />
          </div>
          <h1 className="text-xl font-bold text-white">Información del Producto</h1>
        </div>

        <div className="p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center leading-tight border-b-2 border-slate-200 pb-4">
            {product.nombre}
          </h2>

          <div className="space-y-5">

            {/* PRECIO POR METRO CUADRADO */}
            {product.precio_m2 && (
              <div className="bg-emerald-50 rounded-xl p-5 border-l-4 border-emerald-600">
                <div className="text-sm text-emerald-700 font-medium mb-1">
                  Precio por m²
                </div>
                <div className="text-3xl font-bold text-emerald-900">
                  ${product.precio_m2.toFixed(2)}
                </div>
              </div>
            )}

            {/* PRECIO CAJA */}
            <div className="bg-emerald-50 rounded-xl p-5 border-l-4 border-emerald-600">
              <div className="text-sm text-emerald-700 font-medium mb-1">
                Precio Caja
              </div>
              <div className="text-3xl font-bold text-emerald-900">
                ${product.precio.toFixed(2)}
              </div>
            </div>

            {/* MEDIDA */}
            {product.medida && (
              <div className="bg-slate-50 rounded-xl p-4 border-l-4 border-slate-600">
                <div className="text-sm text-gray-500 font-medium mb-1">
                  Medida
                </div>
                <div className="text-lg font-bold text-gray-900">
                  {product.medida}
                </div>
              </div>
            )}

            {/* RENDIMIENTO */}
            {product.rendimiento_m2 && (
              <div className="bg-slate-50 rounded-xl p-4 border-l-4 border-slate-600">
                <div className="text-sm text-gray-500 font-medium mb-1">
                  Rendimiento
                </div>
                <div className="text-lg font-bold text-gray-900">
                  {product.rendimiento_m2} m²
                </div>
              </div>
            )}

            {/* CLAVE */}
            {product.clave && (
              <div className="bg-slate-50 rounded-xl p-4 border-l-4 border-slate-600">
                <div className="text-sm text-gray-500 font-medium mb-1">
                  Clave
                </div>
                <div className="text-lg font-bold text-gray-900">
                  {product.clave}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
