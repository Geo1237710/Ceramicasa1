import { supabase } from './supabase';
import type { Database } from './supabase';
import { normalizeSearchTermForQuery } from './utils';

type Product = Database['public']['Tables']['products']['Row'];
type ProductInsert = Database['public']['Tables']['products']['Insert'];
type ProductUpdate = Database['public']['Tables']['products']['Update'];

export interface SearchFilters {
  brandId: string | null;
  medida: string | null;
  precioMin: number | null;
  precioMax: number | null;
}

/**
 * Crea un nuevo producto
 */
export async function createProduct(productData: ProductInsert): Promise<Product> {
  console.log('=== CREATING PRODUCT ===');
  console.log('Product data:', productData);

  // Verificar autenticación
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('Usuario no autenticado');
  }

  console.log('User authenticated:', user.id);

  // Validar datos requeridos
  if (!productData.nombre || !productData.marca_id || !productData.unidad || productData.precio === undefined) {
    throw new Error('Faltan campos requeridos: nombre, marca_id, unidad, precio');
  }

  // Insertar producto
  const { data, error } = await supabase
    .from('products')
    .insert(productData)
    .select()
    .single();

  if (error) {
    console.error('Error creating product:', error);
    throw new Error(`Error al crear producto: ${error.message}`);
  }

  console.log('Product created successfully:', data);
  return data;
}

/**
 * Obtiene productos por marca
 */
export async function getProductsByBrand(brandId: string, requireAuth: boolean = false): Promise<Product[]> {
  console.log('=== GETTING PRODUCTS BY BRAND ===');
  console.log('Brand ID:', brandId);
  console.log('Require auth:', requireAuth);

  let allProducts: Product[] = [];
  let from = 0;
  const batchSize = 1000;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('marca_id', brandId)
      .eq('activo', true)
      .order('creado_en', { ascending: false })
      .range(from, from + batchSize - 1);

    if (error) {
      console.error('Error fetching products:', error);
      throw new Error(`Error al obtener productos: ${error.message}`);
    }

    if (!data || data.length === 0) {
      hasMore = false;
    } else {
      allProducts = allProducts.concat(data);
      from += batchSize;
      hasMore = data.length === batchSize;
    }
  }

  console.log('Products fetched:', allProducts.length);
  return allProducts;
}

/**
 * Actualiza un producto
 */
export async function updateProduct(id: string, updates: ProductUpdate): Promise<Product> {
  console.log('=== UPDATING PRODUCT ===');
  console.log('Product ID:', id);
  console.log('Updates:', updates);

  const { data, error } = await supabase
    .from('products')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating product:', error);
    throw new Error(`Error al actualizar producto: ${error.message}`);
  }

  console.log('Product updated successfully:', data);
  return data;
}

/**
 * Elimina un producto (soft delete)
 */
export async function deleteProduct(id: string): Promise<void> {
  console.log('=== DELETING PRODUCT ===');
  console.log('Product ID:', id);

  // Verificar autenticación
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('Usuario no autenticado');
  }

  console.log('User authenticated for deletion:', user.id);

  const { error } = await supabase
    .from('products')
    .update({ activo: false })
    .eq('id', id);

  if (error) {
    console.error('Error deleting product:', error);
    throw new Error(`Error al eliminar producto: ${error.message}`);
  }

  console.log('Product deleted successfully');
}

/**
 * Función de búsqueda optimizada por identificadores únicos
 */
export async function searchProductsByIdentifier(
  searchTerm: string,
  searchType: 'clave' | 'codigo' | 'codigo_barras' | 'all' = 'all',
  limit: number = 50
): Promise<Array<Product & { brand_name?: string; match_type?: string }>> {
  console.log('=== SEARCH BY IDENTIFIER ===');
  console.log('Search term:', searchTerm);
  console.log('Search type:', searchType);

  if (!searchTerm || !searchTerm.trim() || searchTerm.trim().length < 1) {
    return [];
  }

  const term = searchTerm.trim();
  const results: Array<Product & { brand_name?: string; match_type?: string }> = [];

  try {
    // Construir consulta según el tipo de búsqueda
    let whereClause = '';
    
    switch (searchType) {
      case 'clave':
        whereClause = `clave.eq.${term},clave.ilike.%${term}%`;
        break;
      case 'codigo':
        whereClause = `codigo.eq.${term},codigo.ilike.%${term}%`;
        break;
      case 'codigo_barras':
        whereClause = `codigo_barras.eq.${term},codigo_barras.ilike.%${term}%`;
        break;
      default:
        // Búsqueda en todos los campos, priorizando identificadores únicos
        whereClause = `clave.eq.${term},codigo.eq.${term},codigo_barras.eq.${term},clave.ilike.%${term}%,codigo.ilike.%${term}%,codigo_barras.ilike.%${term}%,nombre.ilike.%${term}%`;
    }

    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        brands!inner(
          id,
          name,
          is_active
        )
      `)
      .eq('activo', true)
      .eq('brands.is_active', true)
      .or(whereClause)
      .order('nombre', { ascending: true })
      .limit(limit);

    if (error) {
      console.error('Error in identifier search:', error);
      throw new Error(`Error en búsqueda por identificador: ${error.message}`);
    }

    // Transformar y marcar tipo de coincidencia
    const transformedResults = (data || []).map(item => {
      let matchType = 'partial';
      
      // Determinar tipo de coincidencia exacta
      if (item.clave === term) matchType = 'clave_exact';
      else if (item.codigo === term) matchType = 'codigo_exact';
      else if (item.codigo_barras === term) matchType = 'codigo_barras_exact';
      else if (item.clave?.includes(term)) matchType = 'clave_partial';
      else if (item.codigo?.includes(term)) matchType = 'codigo_partial';
      else if (item.codigo_barras?.includes(term)) matchType = 'codigo_barras_partial';
      else if (item.nombre?.toLowerCase().includes(term.toLowerCase())) matchType = 'nombre_partial';

      return {
        ...item,
        brand_name: item.brands?.name,
        match_type: matchType
      };
    });

    // Ordenar por relevancia: exactas primero, luego parciales
    transformedResults.sort((a, b) => {
      const exactTypes = ['clave_exact', 'codigo_exact', 'codigo_barras_exact'];
      const aIsExact = exactTypes.includes(a.match_type || '');
      const bIsExact = exactTypes.includes(b.match_type || '');
      
      if (aIsExact && !bIsExact) return -1;
      if (!aIsExact && bIsExact) return 1;
      
      // Si ambos son del mismo tipo, ordenar por nombre
      return (a.nombre || '').localeCompare(b.nombre || '');
    });

    console.log('Identifier search results:', transformedResults.length);
    console.log('Match types:', transformedResults.map(r => r.match_type));

    return transformedResults;

  } catch (error) {
    console.error('Identifier search error:', error);
    return [];
  }
}

/**
 * Búsqueda avanzada con múltiples estrategias
 */
export async function advancedProductSearch(
  searchTerm: string,
  options: {
    prioritizeExact?: boolean;
    includeInactive?: boolean;
    brandId?: string;
    limit?: number;
  } = {}
): Promise<Array<Product & { brand_name?: string; relevance_score?: number }>> {
  const {
    prioritizeExact = true,
    includeInactive = false,
    brandId,
    limit = 50
  } = options;

  if (!searchTerm || !searchTerm.trim()) {
    return [];
  }

  const term = searchTerm.trim();
  console.log('=== ADVANCED PRODUCT SEARCH ===');
  console.log('Search term:', term);
  console.log('Options:', options);

  try {
    // Construir filtros base
    let baseQuery = supabase
      .from('products')
      .select(`
        *,
        brands!inner(
          id,
          name,
          is_active
        )
      `);

    // Aplicar filtros
    if (!includeInactive) {
      baseQuery = baseQuery.eq('activo', true).eq('brands.is_active', true);
    }

    if (brandId) {
      baseQuery = baseQuery.eq('marca_id', brandId);
    }

    // Estrategia 1: Búsquedas exactas por identificadores únicos
    const exactSearches = [
      { field: 'clave', score: 100 },
      { field: 'codigo', score: 95 },
      { field: 'codigo_barras', score: 90 }
    ];

    const exactResults: Array<Product & { brand_name?: string; relevance_score?: number }> = [];

    for (const search of exactSearches) {
      const { data, error } = await baseQuery
        .eq(search.field, term)
        .limit(limit);

      if (!error && data) {
        data.forEach(item => {
          exactResults.push({
            ...item,
            brand_name: item.brands?.name,
            relevance_score: search.score
          });
        });
      }
    }

    // Estrategia 2: Búsquedas parciales (solo si no hay suficientes exactas)
    const partialResults: Array<Product & { brand_name?: string; relevance_score?: number }> = [];
    
    if (exactResults.length < limit) {
      const remainingLimit = limit - exactResults.length;
      const exactIds = exactResults.map(r => r.id);
      
      const { data: partialData, error: partialError } = await baseQuery
        .or(`clave.ilike.%${term}%,codigo.ilike.%${term}%,codigo_barras.ilike.%${term}%,nombre.ilike.%${term}%`)
        .not('id', 'in', exactIds.length > 0 ? `(${exactIds.join(',')})` : '()')
        .limit(remainingLimit);

      if (!partialError && partialData) {
        partialData.forEach(item => {
          let score = 50; // Base score for partial matches
          
          // Aumentar score según el tipo de coincidencia
          if (item.clave?.includes(term)) score += 20;
          if (item.codigo?.includes(term)) score += 15;
          if (item.codigo_barras?.includes(term)) score += 10;
          if (item.nombre?.toLowerCase().includes(term.toLowerCase())) score += 5;

          partialResults.push({
            ...item,
            brand_name: item.brands?.name,
            relevance_score: score
          });
        });
      }
    }

    // Combinar y ordenar resultados
    const allResults = [...exactResults, ...partialResults];
    
    // Ordenar por relevancia y luego por nombre
    allResults.sort((a, b) => {
      const scoreA = a.relevance_score || 0;
      const scoreB = b.relevance_score || 0;
      
      if (scoreA !== scoreB) {
        return scoreB - scoreA; // Mayor score primero
      }
      
      // Si tienen el mismo score, ordenar por nombre
      return (a.nombre || '').localeCompare(b.nombre || '');
    });

    console.log('Advanced search results:', allResults.length);
    console.log('Results by relevance:', allResults.map(r => ({
      nombre: r.nombre,
      clave: r.clave,
      score: r.relevance_score
    })));

    return allResults.slice(0, limit);

  } catch (error) {
    console.error('Advanced search error:', error);
    return [];
  }
}

/**
 * Función de diagnóstico simplificada
 */
export async function diagnosticProductSearch(searchTerm: string): Promise<any> {
  console.log('=== DIAGNOSTIC SEARCH ===');
  console.log('Search term:', searchTerm);

  try {
    // Búsqueda directa por cada campo
    const searches = [
      { name: 'clave_exact', query: supabase.from('products').select('id, nombre, clave, activo').eq('clave', searchTerm) },
      { name: 'codigo_exact', query: supabase.from('products').select('id, nombre, codigo, activo').eq('codigo', searchTerm) },
      { name: 'codigo_barras_exact', query: supabase.from('products').select('id, nombre, codigo_barras, activo').eq('codigo_barras', searchTerm) }
    ];

    const results: any = {};

    for (const search of searches) {
      const { data, error } = await search.query;
      results[search.name] = {
        count: data?.length || 0,
        products: data || [],
        error: error?.message
      };
    }

    console.log('Diagnostic results:', results);
    return results;

  } catch (error) {
    console.error('Diagnostic error:', error);
    return { error: error instanceof Error ? error.message : 'Error desconocido' };
  }
}

/**
 * Búsqueda global mejorada con priorización inteligente
 */
export async function searchProductsGlobal(
  searchTerm: string,
  limit: number = 50,
  requireAuth: boolean = true
): Promise<Array<Product & { brand_name?: string }>> {
  console.log('=== GLOBAL SEARCH ===');
  console.log('Search term:', searchTerm);

  if (!searchTerm || !searchTerm.trim() || searchTerm.trim().length < 2) {
    return [];
  }

  const normalizedTerm = normalizeSearchTermForQuery(searchTerm);
  if (normalizedTerm.length < 2) return [];

  try {
    const { data, error } = await supabase.rpc('search_products', {
      search_term: normalizedTerm,
      result_limit: limit
    });

    if (error) {
      console.error('Search error:', error);
      return [];
    }

    if (!data || data.length === 0) {
      console.log('No products found');
      return [];
    }

    console.log(`Found ${data.length} products`);
    console.log('Sample results:', data.slice(0, 3).map(r => ({
      nombre: r.nombre,
      clave: r.clave,
      medida: r.medida,
      marca: r.brand_name
    })));

    return data;
  } catch (error) {
    console.error('Search error:', error);
    return [];
  }
}

/**
 * Obtiene un producto por ID
 */
export async function getProductById(id: string, requireAuth: boolean = true): Promise<Product | null> {
  console.log('=== GETTING PRODUCT BY ID ===');
  console.log('Product ID:', id);
  console.log('Require auth:', requireAuth);

  // Si no requiere autenticación, usar cliente público
  const client = requireAuth ? supabase : supabase;
  
  const { data, error } = await client
    .from('products')
    .select('*')
    .eq('id', id)
    .eq('activo', true)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // No encontrado
      return null;
    }
    console.error('Error fetching product:', error);
    throw new Error(`Error al obtener producto: ${error.message}`);
  }

  console.log('Product fetched:', data);
  return data;
}

/**
 * Busca un producto por código de barras (exacto).
 * Pensado para uso con lector de código de barras: sin mínimo de caracteres.
 */
export async function searchProductByBarcode(
  barcode: string,
  requireAuth: boolean = false
): Promise<(Product & { brand_name?: string }) | null> {
  const code = barcode?.trim();
  if (!code) return null;

  try {
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        brands!inner(id, name, is_active)
      `)
      .eq('codigo_barras', code)
      .eq('activo', true)
      .eq('brands.is_active', true)
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Barcode search error:', error);
      return null;
    }
    if (!data) return null;

    const item = data as Product & { brands?: { name?: string } };
    const { brands, ...product } = item;
    return {
      ...product,
      brand_name: brands?.name
    };
  } catch (e) {
    console.error('Barcode search error:', e);
    return null;
  }
}

/**
 * Obtiene estadísticas de productos por marca
 */
export async function getProductStats(brandId: string, requireAuth: boolean = true): Promise<{
  total_products: number;
  total_value: number;
  low_stock_count: number;
  departments: string[];
}> {
  console.log('=== GETTING PRODUCT STATS ===');
  console.log('Brand ID:', brandId);
  console.log('Require auth:', requireAuth);

  // Si no requiere autenticación, usar cliente público
  const client = requireAuth ? supabase : supabase;
  
  const { data, error } = await client
    .from('products')
    .select('precio, cantidad_stock, stock_minimo, departamento')
    .eq('marca_id', brandId)
    .eq('activo', true);

  if (error) {
    console.error('Error fetching product stats:', error);
    throw new Error(`Error al obtener estadísticas: ${error.message}`);
  }

  const products = data || [];
  
  const stats = {
    total_products: products.length,
    total_value: products.reduce((sum, p) => sum + (p.precio || 0), 0),
    low_stock_count: products.filter(p => (p.cantidad_stock || 0) <= (p.stock_minimo || 0)).length,
    departments: [...new Set(products.map(p => p.departamento).filter(Boolean))]
  };

  console.log('Product stats:', stats);
  return stats;
}

/**
 * Importación masiva de productos
 */
export async function bulkCreateProducts(
  products: ProductInsert[],
  brandId: string
): Promise<{ success: Product[]; errors: Array<{ product: ProductInsert; error: string }> }> {
  console.log('=== BULK CREATE PRODUCTS ===');
  console.log('Products count:', products.length);
  console.log('Brand ID:', brandId);

  // Verificar autenticación
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('Usuario no autenticado');
  }

  const success: Product[] = [];
  const errors: Array<{ product: ProductInsert; error: string }> = [];

  // Procesar productos en lotes de 100
  const batchSize = 100;
  for (let i = 0; i < products.length; i += batchSize) {
    const batch = products.slice(i, i + batchSize);
    
    // Asegurar que todos tengan brand_id
    const batchWithBrandId = batch.map(product => ({
      ...product,
      marca_id: brandId
    }));

    try {
      const { data, error } = await supabase
        .from('products')
        .insert(batchWithBrandId)
        .select();

      if (error) {
        // Si falla el lote completo, intentar uno por uno
        console.warn('Batch insert failed, trying individual inserts:', error);
        
        for (const product of batchWithBrandId) {
          try {
            const { data: singleData, error: singleError } = await supabase
              .from('products')
              .insert(product)
              .select()
              .single();

            if (singleError) {
              errors.push({ product, error: singleError.message });
            } else {
              success.push(singleData);
            }
          } catch (singleErr) {
            errors.push({ 
              product, 
              error: singleErr instanceof Error ? singleErr.message : 'Error desconocido' 
            });
          }
        }
      } else {
        success.push(...(data || []));
      }
    } catch (batchErr) {
      // Error en todo el lote
      batch.forEach(product => {
        errors.push({ 
          product, 
          error: batchErr instanceof Error ? batchErr.message : 'Error en lote' 
        });
      });
    }
  }

  console.log('Bulk create results:', { success: success.length, errors: errors.length });
  return { success, errors };
}

export async function getDistinctMedidas(): Promise<string[]> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('medida')
      .eq('activo', true)
      .not('medida', 'is', null)
      .neq('medida', '');

    if (error || !data) return [];

    const unique = [...new Set(data.map(p => p.medida).filter(Boolean) as string[])];
    return unique.sort((a, b) => {
      const numA = parseFloat(a);
      const numB = parseFloat(b);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return a.localeCompare(b);
    });
  } catch {
    return [];
  }
}

function applyClientFilters(products: any[], filters: SearchFilters): any[] {
  return products.filter(p => {
    if (filters.brandId && p.marca_id !== filters.brandId) return false;
    if (filters.medida && p.medida !== filters.medida) return false;
    if (filters.precioMin != null && (p.precio ?? 0) < filters.precioMin) return false;
    if (filters.precioMax != null && (p.precio ?? 0) > filters.precioMax) return false;
    return true;
  });
}

export async function searchProductsFiltered(
  searchTerm: string,
  filters: SearchFilters,
  limit: number = 50
): Promise<Array<Product & { brand_name?: string }>> {
  const hasText = searchTerm.trim().length >= 2;
  const hasFilters = !!(filters.brandId || filters.medida || filters.precioMin != null || filters.precioMax != null);

  if (!hasText && !hasFilters) return [];

  try {
    if (hasText) {
      const normalizedTerm = normalizeSearchTermForQuery(searchTerm);
      if (normalizedTerm.length < 2) return [];

      const { data, error } = await supabase.rpc('search_products', {
        search_term: normalizedTerm,
        result_limit: hasFilters ? 200 : limit
      });

      if (error || !data) return [];
      return hasFilters ? applyClientFilters(data, filters).slice(0, limit) : data.slice(0, limit);
    }

    let query = supabase
      .from('products')
      .select('*, brands!inner(id, name, is_active)')
      .eq('activo', true)
      .eq('brands.is_active', true);

    if (filters.brandId) query = query.eq('marca_id', filters.brandId);
    if (filters.medida) query = query.eq('medida', filters.medida);
    if (filters.precioMin != null) query = query.gte('precio', filters.precioMin);
    if (filters.precioMax != null) query = query.lte('precio', filters.precioMax);

    const { data, error } = await query.order('nombre').limit(limit);
    if (error || !data) return [];

    return data.map((item: any) => {
      const { brands: brandData, ...rest } = item;
      return { ...rest, brand_name: brandData?.name };
    });
  } catch {
    return [];
  }
}