import type { Database } from './supabase';

type Product = Database['public']['Tables']['products']['Row'];

export type Severity = 'green' | 'yellow' | 'red' | 'neutral';

export interface PriceReviewRow {
  /** Identificador estable para filas en React */
  rowKey: string;
  clave: string;
  nombreSistema: string | null;
  nombreProveedor: string | null;
  codigoSistema: string | null;
  codigoProveedor: string | null;
  /** Cómo se emparejó con el catálogo (si aplica) */
  matchedBy: 'clave' | 'codigo' | null;
  costo: number | null;
  iva: number | null;
  neto: number | null;
  pctPrecioPublico: number | null;
  precioPublicoProveedor: number | null;
  precioPublicoM2Proveedor: number | null;
  precioSistema: number | null;
  precioM2Sistema: number | null;
  pctDiffPrecio: number | null;
  pctDiffPrecioM2: number | null;
  severityPrecio: Severity;
  severityPrecioM2: Severity;
  match: 'ambos' | 'solo_sistema' | 'solo_proveedor';
}

export function normalizeHeaderKey(key: string): string {
  return key
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_');
}

export function parseNumberish(v: unknown): number | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v === 'number' && !Number.isNaN(v)) return v;
  const s = String(v).trim().replace(/\s/g, '').replace(/,/g, '.');
  const n = parseFloat(s);
  return Number.isNaN(n) ? undefined : n;
}

export function buildHeaderMap(sampleRow: Record<string, unknown>): Map<string, string> {
  const m = new Map<string, string>();
  for (const k of Object.keys(sampleRow)) {
    m.set(normalizeHeaderKey(k), k);
  }
  return m;
}

function getFirst(
  row: Record<string, unknown>,
  headerMap: Map<string, string>,
  aliases: string[]
): unknown {
  for (const a of aliases) {
    const orig = headerMap.get(normalizeHeaderKey(a));
    if (orig === undefined) continue;
    const v = row[orig];
    if (v !== undefined && v !== null && String(v).trim() !== '') return v;
  }
  return undefined;
}

/** Variación porcentual respecto al precio de referencia del sistema (lista normal). */
export function pctDiff(ref: number, cmp: number): number {
  if (ref === 0) return cmp === 0 ? 0 : 100;
  return Math.abs((cmp - ref) / ref) * 100;
}

export function severityFromPct(pct: number | null): Severity {
  if (pct === null || !Number.isFinite(pct)) return 'neutral';
  if (pct <= 10) return 'green';
  if (pct <= 20) return 'yellow';
  return 'red';
}

function parseExcelRow(
  row: Record<string, unknown>,
  headerMap: Map<string, string>
): {
  clave: string;
  codigo: string;
  nombreProveedor: string | null;
  costo: number | null;
  iva: number | null;
  neto: number | null;
  pctPrecioPublico: number | null;
  precioPublicoProveedor: number | null;
  precioPublicoM2Proveedor: number | null;
} {
  const claveRaw = getFirst(row, headerMap, ['clave', 'key', 'sku', 'codigo_clave']);
  const clave = claveRaw !== undefined && claveRaw !== null ? String(claveRaw).trim() : '';

  const codigoRaw = getFirst(row, headerMap, ['codigo', 'codigo_interno', 'codigo_producto']);
  const codigo = codigoRaw !== undefined && codigoRaw !== null ? String(codigoRaw).trim() : '';

  const nombreRaw = getFirst(row, headerMap, ['nombre', 'descripcion', 'producto']);
  const nombreProveedor =
    nombreRaw !== undefined && nombreRaw !== null ? String(nombreRaw).trim() : null;

  const costo = parseNumberish(getFirst(row, headerMap, ['costo', 'cost']));
  const iva = parseNumberish(getFirst(row, headerMap, ['iva', 'impuesto']));
  const neto = parseNumberish(getFirst(row, headerMap, ['neto', 'precio_neto', 'valor_neto']));

  const pctPrecioPublico = parseNumberish(
    getFirst(row, headerMap, [
      'pct_precio_publico',
      '%_precio_publico',
      '% precio publico',
      'porcentaje_precio_publico',
      '% precio público',
      '%_pp'
    ])
  );

  const precioPublicoProveedor = parseNumberish(
    getFirst(row, headerMap, [
      'precio_publico',
      'precio publico',
      'precio_público',
      'p_publico',
      'precio_publico_pieza',
      'precio'
    ])
  );

  const precioPublicoM2Proveedor = parseNumberish(
    getFirst(row, headerMap, [
      'precio_publico_m2',
      'precio publico m2',
      'precio_publico_metro',
      'precio publico metro',
      'precio_m2',
      'precio m2',
      'ppm2'
    ])
  );

  return {
    clave,
    codigo,
    nombreProveedor,
    costo: costo ?? null,
    iva: iva ?? null,
    neto: neto ?? null,
    pctPrecioPublico: pctPrecioPublico ?? null,
    precioPublicoProveedor: precioPublicoProveedor ?? null,
    precioPublicoM2Proveedor: precioPublicoM2Proveedor ?? null
  };
}

export function validatePriceReviewHeaders(headerKeys: string[]): { ok: true } | { ok: false; message: string } {
  const normalized = new Set(headerKeys.map(normalizeHeaderKey));
  const hasClave =
    normalized.has('clave') ||
    normalized.has('key') ||
    normalized.has('sku') ||
    normalized.has('codigo_clave');
  const hasCodigo =
    normalized.has('codigo') || normalized.has('codigo_interno') || normalized.has('codigo_producto');
  if (!hasClave && !hasCodigo) {
    return {
      ok: false,
      message:
        'El archivo debe incluir al menos una columna identificadora: clave (clave, key, sku) o código (codigo, codigo_interno, codigo_producto).'
    };
  }

  const priceHeaderHints = [
    'precio_publico',
    'precio',
    'precio publico',
    'p_publico',
    'precio_público',
    'precio_publico_m2',
    'precio publico m2',
    'precio_publico_metro',
    'precio publico metro',
    'precio_m2',
    'precio m2'
  ];
  const hasPublicPrice = priceHeaderHints.some((a) => normalized.has(normalizeHeaderKey(a)));
  if (!hasPublicPrice) {
    return {
      ok: false,
      message:
        'Debe existir al menos una columna de precio del proveedor (precio_publico, precio, precio_m2, precio publico m2, etc.).'
    };
  }

  return { ok: true };
}

function resolveProduct(
  productByClave: Map<string, Product>,
  productByCodigo: Map<string, Product>,
  clave: string,
  codigo: string
): { product: Product | null; matchedBy: 'clave' | 'codigo' | null } {
  if (clave) {
    const p = productByClave.get(clave);
    if (p) return { product: p, matchedBy: 'clave' };
  }
  if (codigo) {
    const p = productByCodigo.get(codigo);
    if (p) return { product: p, matchedBy: 'codigo' };
  }
  return { product: null, matchedBy: null };
}

function buildAmbosRow(
  rowKey: string,
  product: Product,
  ex: ReturnType<typeof parseExcelRow>,
  matchedBy: 'clave' | 'codigo'
): PriceReviewRow {
  const precioSistema = product.precio;
  const precioM2Sistema = product.precio_m2;

  let pctDiffPrecio: number | null = null;
  let severityPrecio: Severity = 'neutral';
  if (ex.precioPublicoProveedor !== null && ex.precioPublicoProveedor !== undefined) {
    pctDiffPrecio = pctDiff(precioSistema, ex.precioPublicoProveedor);
    severityPrecio = severityFromPct(pctDiffPrecio);
  }

  let pctDiffPrecioM2: number | null = null;
  let severityPrecioM2: Severity = 'neutral';
  if (
    precioM2Sistema !== null &&
    precioM2Sistema !== undefined &&
    ex.precioPublicoM2Proveedor !== null &&
    ex.precioPublicoM2Proveedor !== undefined
  ) {
    pctDiffPrecioM2 = pctDiff(precioM2Sistema, ex.precioPublicoM2Proveedor);
    severityPrecioM2 = severityFromPct(pctDiffPrecioM2);
  }

  const claveDisplay =
    (product.clave && String(product.clave).trim()) || ex.clave || '';
  const codigoProveedor = ex.codigo || null;
  const codigoSistema = product.codigo ? String(product.codigo).trim() : null;

  return {
    rowKey,
    clave: claveDisplay,
    nombreSistema: product.nombre,
    nombreProveedor: ex.nombreProveedor,
    codigoSistema,
    codigoProveedor,
    matchedBy,
    costo: ex.costo,
    iva: ex.iva,
    neto: ex.neto,
    pctPrecioPublico: ex.pctPrecioPublico,
    precioPublicoProveedor: ex.precioPublicoProveedor,
    precioPublicoM2Proveedor: ex.precioPublicoM2Proveedor,
    precioSistema,
    precioM2Sistema,
    pctDiffPrecio,
    pctDiffPrecioM2,
    severityPrecio,
    severityPrecioM2,
    match: 'ambos'
  };
}

export function buildPriceReviewRows(
  products: Product[],
  excelJson: Record<string, unknown>[]
): PriceReviewRow[] {
  if (excelJson.length === 0) return [];

  const headerMap = buildHeaderMap(excelJson[0] as Record<string, unknown>);
  const productByClave = new Map<string, Product>();
  const productByCodigo = new Map<string, Product>();

  for (const p of products) {
    if (p.clave && String(p.clave).trim()) {
      productByClave.set(String(p.clave).trim(), p);
    }
    if (p.codigo && String(p.codigo).trim()) {
      const c = String(p.codigo).trim();
      if (!productByCodigo.has(c)) {
        productByCodigo.set(c, p);
      }
    }
  }

  const matchedProductIds = new Set<string>();
  const rows: PriceReviewRow[] = [];
  let rowSeq = 0;
  const nextKey = () => `pr-${rowSeq++}`;

  for (const raw of excelJson) {
    const row = raw as Record<string, unknown>;
    const parsed = parseExcelRow(row, headerMap);
    if (!parsed.clave && !parsed.codigo) continue;

    const { product, matchedBy } = resolveProduct(
      productByClave,
      productByCodigo,
      parsed.clave,
      parsed.codigo
    );

    if (product && matchedBy) {
      matchedProductIds.add(product.id);
      rows.push(buildAmbosRow(nextKey(), product, parsed, matchedBy));
    } else {
      const claveDisplay = parsed.clave || parsed.codigo || '—';
      rows.push({
        rowKey: nextKey(),
        clave: claveDisplay,
        nombreSistema: null,
        nombreProveedor: parsed.nombreProveedor,
        codigoSistema: null,
        codigoProveedor: parsed.codigo || null,
        matchedBy: null,
        costo: parsed.costo,
        iva: parsed.iva,
        neto: parsed.neto,
        pctPrecioPublico: parsed.pctPrecioPublico,
        precioPublicoProveedor: parsed.precioPublicoProveedor,
        precioPublicoM2Proveedor: parsed.precioPublicoM2Proveedor,
        precioSistema: null,
        precioM2Sistema: null,
        pctDiffPrecio: null,
        pctDiffPrecioM2: null,
        severityPrecio: 'neutral',
        severityPrecioM2: 'neutral',
        match: 'solo_proveedor'
      });
    }
  }

  const soloSistema = products.filter((p) => !matchedProductIds.has(p.id));
  soloSistema.sort((a, b) => {
    const ka = (a.clave && String(a.clave).trim()) || a.codigo || a.nombre || '';
    const kb = (b.clave && String(b.clave).trim()) || b.codigo || b.nombre || '';
    return ka.localeCompare(kb, 'es');
  });

  for (const product of soloSistema) {
    const claveDisplay =
      (product.clave && String(product.clave).trim()) ||
      (product.codigo && String(product.codigo).trim()) ||
      (product.id && product.id.slice(0, 8)) ||
      '—';
    rows.push({
      rowKey: nextKey(),
      clave: claveDisplay,
      nombreSistema: product.nombre,
      nombreProveedor: null,
      codigoSistema: product.codigo ? String(product.codigo).trim() : null,
      codigoProveedor: null,
      matchedBy: null,
      costo: null,
      iva: null,
      neto: null,
      pctPrecioPublico: null,
      precioPublicoProveedor: null,
      precioPublicoM2Proveedor: null,
      precioSistema: product.precio,
      precioM2Sistema: product.precio_m2,
      pctDiffPrecio: null,
      pctDiffPrecioM2: null,
      severityPrecio: 'neutral',
      severityPrecioM2: 'neutral',
      match: 'solo_sistema'
    });
  }

  return rows;
}
