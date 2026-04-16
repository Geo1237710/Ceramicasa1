import React, { useRef, useState } from 'react';
import { X, Upload, Scale, AlertCircle, ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import * as XLSX from 'xlsx';
import { getBrands } from '../lib/brands';
import { getProductsByBrand } from '../lib/products';
import {
  buildPriceReviewRows,
  validatePriceReviewHeaders,
  type PriceReviewRow,
  type Severity
} from '../lib/price-review';

interface PriceReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatPct(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '—';
  return `${v.toFixed(2)}%`;
}

function formatMoney(v: number | null): string {
  if (v === null || v === undefined) return '—';
  if (Number.isNaN(v)) return '—';
  return v.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Proveedor (Excel) = sky · Sistema (catálogo) = indigo · Δ% = violeta */
const thClave = 'bg-neutral-200 text-neutral-900 border-x border-neutral-300/80';
const thProv = 'bg-sky-200 text-sky-950 border-x border-sky-300/80';
const thSistema = 'bg-indigo-200 text-indigo-950 border-x border-indigo-300/80';
const thDiff = 'bg-violet-200 text-violet-950 border-x border-violet-300/80';
const thMeta = 'bg-teal-100 text-teal-950 border-x border-teal-300/80';

const tdClave = 'bg-neutral-50/90 border-x border-neutral-200/60';
const tdProv = 'bg-sky-50/95 border-x border-sky-200/50';
const tdSistema = 'bg-indigo-50/95 border-x border-indigo-200/50';
const tdDiffBase = 'bg-violet-50/90 border-x border-violet-200/50';
const tdMeta = 'bg-teal-50/95 border-x border-teal-200/50';

function diffCellClass(s: Severity): string {
  switch (s) {
    case 'green':
      return 'bg-emerald-200/90 font-semibold text-emerald-900';
    case 'yellow':
      return 'bg-amber-200/90 font-semibold text-amber-900';
    case 'red':
      return 'bg-red-200/90 font-semibold text-red-900';
    default:
      return `${tdDiffBase} text-neutral-700`;
  }
}

const MATCH_RANK: Record<PriceReviewRow['match'], number> = {
  ambos: 0,
  solo_proveedor: 1,
  solo_sistema: 2
};

function presenciaLabel(m: PriceReviewRow['match']): string {
  switch (m) {
    case 'ambos':
      return 'Catálogo y archivo';
    case 'solo_sistema':
      return 'Solo catálogo';
    case 'solo_proveedor':
      return 'Solo archivo proveedor';
    default:
      return '—';
  }
}

function presenciaBadgeClass(m: PriceReviewRow['match']): string {
  switch (m) {
    case 'ambos':
      return 'bg-emerald-100 text-emerald-900 border-emerald-200';
    case 'solo_sistema':
      return 'bg-indigo-100 text-indigo-900 border-indigo-200';
    case 'solo_proveedor':
      return 'bg-sky-100 text-sky-900 border-sky-200';
    default:
      return 'bg-neutral-100 text-neutral-700 border-neutral-200';
  }
}

type SortKey =
  | 'presencia'
  | 'clave'
  | 'codigoSistema'
  | 'nombreSistema'
  | 'nombreProveedor'
  | 'codigoProveedor'
  | 'costo'
  | 'iva'
  | 'neto'
  | 'pctPrecioPublico'
  | 'precioPublicoM2Proveedor'
  | 'precioPublicoProveedor'
  | 'precioSistema'
  | 'precioM2Sistema'
  | 'pctDiffPrecio'
  | 'pctDiffPrecioM2';

type MatchFilter = 'todos' | PriceReviewRow['match'];

function cmpStr(a: string | null, b: string | null, dir: 1 | -1): number {
  const sa = (a ?? '').trim();
  const sb = (b ?? '').trim();
  const c = sa.localeCompare(sb, 'es', { numeric: true, sensitivity: 'base' });
  return c * dir;
}

function cmpNum(a: number | null, b: number | null, dir: 1 | -1): number {
  const na = a === null || !Number.isFinite(a) ? Number.POSITIVE_INFINITY : a;
  const nb = b === null || !Number.isFinite(b) ? Number.POSITIVE_INFINITY : b;
  if (na === nb) return 0;
  return (na < nb ? -1 : 1) * dir;
}

function compareRows(a: PriceReviewRow, b: PriceReviewRow, key: SortKey, dir: 1 | -1): number {
  switch (key) {
    case 'presencia':
      return (MATCH_RANK[a.match] - MATCH_RANK[b.match]) * dir;
    case 'clave':
      return cmpStr(a.clave, b.clave, dir);
    case 'codigoSistema':
      return cmpStr(a.codigoSistema, b.codigoSistema, dir);
    case 'nombreSistema':
      return cmpStr(a.nombreSistema, b.nombreSistema, dir);
    case 'nombreProveedor':
      return cmpStr(a.nombreProveedor, b.nombreProveedor, dir);
    case 'codigoProveedor':
      return cmpStr(a.codigoProveedor, b.codigoProveedor, dir);
    case 'costo':
      return cmpNum(a.costo, b.costo, dir);
    case 'iva':
      return cmpNum(a.iva, b.iva, dir);
    case 'neto':
      return cmpNum(a.neto, b.neto, dir);
    case 'pctPrecioPublico':
      return cmpNum(a.pctPrecioPublico, b.pctPrecioPublico, dir);
    case 'precioPublicoM2Proveedor':
      return cmpNum(a.precioPublicoM2Proveedor, b.precioPublicoM2Proveedor, dir);
    case 'precioPublicoProveedor':
      return cmpNum(a.precioPublicoProveedor, b.precioPublicoProveedor, dir);
    case 'precioSistema':
      return cmpNum(a.precioSistema, b.precioSistema, dir);
    case 'precioM2Sistema':
      return cmpNum(a.precioM2Sistema, b.precioM2Sistema, dir);
    case 'pctDiffPrecio':
      return cmpNum(a.pctDiffPrecio, b.pctDiffPrecio, dir);
    case 'pctDiffPrecioM2':
      return cmpNum(a.pctDiffPrecioM2, b.pctDiffPrecioM2, dir);
    default:
      return 0;
  }
}

const PriceReviewModal: React.FC<PriceReviewModalProps> = ({ isOpen, onClose }) => {
  const [brands, setBrands] = useState<any[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState('');
  const [rows, setRows] = useState<PriceReviewRow[]>([]);
  const [message, setMessage] = useState<{ type: 'error' | 'info'; text: string } | null>(null);
  const [isLoadingBrands, setIsLoadingBrands] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [matchFilter, setMatchFilter] = useState<MatchFilter>('todos');
  const [severityPrecioFilter, setSeverityPrecioFilter] = useState<'todos' | Severity>('todos');
  const [sortKey, setSortKey] = useState<SortKey>('clave');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const resetTableUi = () => {
    setMatchFilter('todos');
    setSeverityPrecioFilter('todos');
    setSortKey('clave');
    setSortDir('asc');
  };

  React.useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    (async () => {
      setIsLoadingBrands(true);
      try {
        const data = await getBrands(true);
        if (!cancelled) setBrands(data);
      } catch {
        if (!cancelled) setMessage({ type: 'error', text: 'Error al cargar las marcas' });
      } finally {
        if (!cancelled) setIsLoadingBrands(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  React.useEffect(() => {
    if (isOpen) {
      setRows([]);
      setMessage(null);
      setSelectedBrandId('');
      resetTableUi();
    }
  }, [isOpen]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const displayRows = React.useMemo(() => {
    let out = rows;
    if (matchFilter !== 'todos') {
      out = out.filter((r) => r.match === matchFilter);
    }
    if (severityPrecioFilter !== 'todos') {
      out = out.filter(
        (r) => r.match !== 'ambos' || r.severityPrecio === severityPrecioFilter
      );
    }
    const dir: 1 | -1 = sortDir === 'asc' ? 1 : -1;
    return [...out].sort((a, b) => compareRows(a, b, sortKey, dir));
  }, [rows, matchFilter, severityPrecioFilter, sortKey, sortDir]);

  const SortHead: React.FC<{
    k: SortKey;
    className: string;
    children: React.ReactNode;
  }> = ({ k, className, children }) => {
    const active = sortKey === k;
    return (
      <th className={`px-1 py-1.5 font-semibold whitespace-nowrap ${className}`}>
        <button
          type="button"
          onClick={() => toggleSort(k)}
          className="inline-flex w-full items-center justify-start gap-0.5 rounded-lg px-1 py-0.5 text-left hover:bg-black/5 transition-colors"
        >
          <span className="min-w-0 flex-1 leading-tight">{children}</span>
          {active ? (
            sortDir === 'asc' ? (
              <ArrowUp className="w-3.5 h-3.5 flex-shrink-0 opacity-80" aria-hidden />
            ) : (
              <ArrowDown className="w-3.5 h-3.5 flex-shrink-0 opacity-80" aria-hidden />
            )
          ) : (
            <ArrowUpDown className="w-3.5 h-3.5 flex-shrink-0 opacity-40" aria-hidden />
          )}
        </button>
      </th>
    );
  };

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!selectedBrandId) {
      setMessage({ type: 'error', text: 'Selecciona una marca primero.' });
      event.target.value = '';
      return;
    }

    setIsProcessing(true);
    setMessage(null);
    setRows([]);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[];

        if (jsonData.length === 0) {
          setMessage({ type: 'error', text: 'El archivo está vacío.' });
          setIsProcessing(false);
          return;
        }

        const headerKeys = Object.keys(jsonData[0] ?? {});
        const headerCheck = validatePriceReviewHeaders(headerKeys);
        if (!headerCheck.ok) {
          setMessage({ type: 'error', text: headerCheck.message });
          setIsProcessing(false);
          return;
        }

        const products = await getProductsByBrand(selectedBrandId, true);
        const built = buildPriceReviewRows(products, jsonData);
        resetTableUi();
        setRows(built);

        const ambos = built.filter((r) => r.match === 'ambos').length;
        setMessage({
          type: 'info',
          text: `Comparación lista: ${built.length} filas (${ambos} con coincidencia por clave en catálogo y archivo).`
        });
      } catch (err) {
        console.error(err);
        setMessage({ type: 'error', text: 'No se pudo leer el Excel. Revisa el formato.' });
      } finally {
        setIsProcessing(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };

    reader.onerror = () => {
      setMessage({ type: 'error', text: 'Error al leer el archivo.' });
      setIsProcessing(false);
    };

    reader.readAsArrayBuffer(file);
  };

  const counts = React.useMemo(() => {
    const ambos = rows.filter((r) => r.match === 'ambos');
    const redP = ambos.filter((r) => r.severityPrecio === 'red').length;
    const yellowP = ambos.filter((r) => r.severityPrecio === 'yellow').length;
    const greenP = ambos.filter((r) => r.severityPrecio === 'green').length;
    const redM = ambos.filter((r) => r.severityPrecioM2 === 'red').length;
    const yellowM = ambos.filter((r) => r.severityPrecioM2 === 'yellow').length;
    const greenM = ambos.filter((r) => r.severityPrecioM2 === 'green').length;
    return { redP, yellowP, greenP, redM, yellowM, greenM, soloSistema: rows.filter((r) => r.match === 'solo_sistema').length, soloProv: rows.filter((r) => r.match === 'solo_proveedor').length };
  }, [rows]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[min(96rem,100%)] max-h-[92vh] flex flex-col overflow-hidden">
        <div className="bg-gradient-to-r from-teal-700 to-teal-800 px-5 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <Scale className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-white truncate">Revisión de precios (lista vs proveedor)</h2>
              <p className="text-teal-100 text-xs sm:text-sm truncate">
                Compara precios públicos del catálogo con el Excel del proveedor; desglose opcional en columnas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white p-2 hover:bg-white/10 rounded-lg flex-shrink-0"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4 sm:p-5 border-b border-neutral-200 space-y-4 flex-shrink-0">
          <div className="flex flex-col lg:flex-row gap-4 lg:items-end">
            <div className="flex-1 min-w-0">
              <label className="block text-sm font-semibold text-neutral-700 mb-1.5">Marca</label>
              <select
                value={selectedBrandId}
                onChange={(e) => {
                  setSelectedBrandId(e.target.value);
                  setRows([]);
                  setMessage(null);
                  resetTableUi();
                }}
                disabled={isLoadingBrands}
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-200 text-neutral-900 text-sm"
              >
                <option value="">— Marca —</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={!selectedBrandId || isProcessing}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm disabled:opacity-50"
            >
              <Upload className="w-5 h-5" />
              {isProcessing ? 'Leyendo…' : 'Subir Excel del proveedor'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleFile}
            />
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-medium border border-emerald-200">
              Verde: variación ≤ 10%
            </span>
            <span className="px-2 py-1 rounded-lg bg-amber-100 text-amber-900 font-medium border border-amber-200">
              Amarillo: 10% – 20%
            </span>
            <span className="px-2 py-1 rounded-lg bg-red-100 text-red-900 font-medium border border-red-200">
              Rojo: &gt; 20%
            </span>
            <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
              Referencia: precio en catálogo (lista normal)
            </span>
          </div>

          {rows.length > 0 && (
            <div className="flex flex-wrap gap-3 text-xs text-neutral-600">
              <span>
                Precio pieza: <strong className="text-emerald-800">{counts.greenP}</strong> verde ·{' '}
                <strong className="text-amber-800">{counts.yellowP}</strong> amarillo ·{' '}
                <strong className="text-red-800">{counts.redP}</strong> rojo
              </span>
              <span className="text-neutral-400">|</span>
              <span>
                Precio m² (si ambos lados tienen dato):{' '}
                <strong className="text-emerald-800">{counts.greenM}</strong> ·{' '}
                <strong className="text-amber-800">{counts.yellowM}</strong> ·{' '}
                <strong className="text-red-800">{counts.redM}</strong>
              </span>
              <span className="text-neutral-400">|</span>
              <span>
                Solo catálogo: {counts.soloSistema} · Solo archivo: {counts.soloProv}
              </span>
              {displayRows.length !== rows.length && (
                <>
                  <span className="text-neutral-400">|</span>
                  <span>
                    Mostrando <strong>{displayRows.length}</strong> de {rows.length} filas (filtros activos)
                  </span>
                </>
              )}
            </div>
          )}

          {rows.length > 0 && (
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:items-end">
              <div className="min-w-[12rem]">
                <label className="block text-xs font-semibold text-neutral-600 mb-1">Coincidencia (como filtro en Excel)</label>
                <select
                  value={matchFilter}
                  onChange={(e) => setMatchFilter(e.target.value as MatchFilter)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm text-neutral-900 bg-white"
                >
                  <option value="todos">Todas las filas</option>
                  <option value="ambos">Catálogo y archivo</option>
                  <option value="solo_proveedor">Solo archivo proveedor</option>
                  <option value="solo_sistema">Solo catálogo</option>
                </select>
              </div>
              <div className="min-w-[12rem]">
                <label className="block text-xs font-semibold text-neutral-600 mb-1">Δ% precio pieza (severidad)</label>
                <select
                  value={severityPrecioFilter}
                  onChange={(e) => setSeverityPrecioFilter(e.target.value as 'todos' | Severity)}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-300 text-sm text-neutral-900 bg-white"
                >
                  <option value="todos">Todos</option>
                  <option value="green">Verde (≤10%)</option>
                  <option value="yellow">Amarillo (10–20%)</option>
                  <option value="red">Rojo (&gt;20%)</option>
                  <option value="neutral">Sin comparación / neutro</option>
                </select>
              </div>
              <p className="text-xs text-neutral-500 sm:pb-2 max-w-md">
                El filtro de severidad solo aplica a filas con coincidencia en catálogo y archivo. Ordena por columna con los encabezados.
              </p>
            </div>
          )}

          {message && (
            <div
              className={`flex items-start gap-2 p-3 rounded-xl text-sm ${
                message.type === 'error' ? 'bg-red-50 border border-red-200 text-red-800' : 'bg-blue-50 border border-blue-200 text-blue-900'
              }`}
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p>{message.text}</p>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto min-h-0 p-4 sm:p-5">
          {rows.length === 0 ? (
            <p className="text-neutral-500 text-sm text-center py-12">
              El Excel debe incluir al menos <strong>clave</strong> o <strong>código</strong> (columna codigo), y una
              columna de precio público (<strong>precio_publico</strong> o <strong>precio</strong>). El emparejado con el
              catálogo usa primero la clave y, si no coincide, el código. Opcional: costo, iva, neto, % precio público,
              precio m².
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm bg-sky-400 border border-sky-600/30" aria-hidden />
                  <span>Lista proveedor (Excel)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm bg-indigo-400 border border-indigo-600/30" aria-hidden />
                  <span>Sistema / catálogo</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm bg-violet-300 border border-violet-500/30" aria-hidden />
                  <span>Comparación (Δ%)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-sm bg-teal-300 border border-teal-500/30" aria-hidden />
                  <span>Presencia / filtros</span>
                </span>
              </div>
              <div className="overflow-x-auto border border-neutral-200 rounded-xl">
                <table className="min-w-full text-xs sm:text-sm border-collapse">
                  <thead className="sticky top-0 z-10 shadow-sm">
                    <tr className="text-left">
                      <SortHead k="clave" className={thClave}>
                        Clave
                      </SortHead>
                      <SortHead k="presencia" className={thMeta}>
                        Presencia catálogo / archivo
                      </SortHead>
                      <SortHead k="codigoSistema" className={thSistema}>
                        Código (cat.)
                      </SortHead>
                      <SortHead k="nombreSistema" className={thSistema}>
                        Nombre (cat.)
                      </SortHead>
                      <SortHead k="nombreProveedor" className={thProv}>
                        Nombre (prov.)
                      </SortHead>
                      <SortHead k="codigoProveedor" className={thProv}>
                        Código (prov.)
                      </SortHead>
                      <SortHead k="costo" className={thProv}>
                        Costo
                      </SortHead>
                      <SortHead k="iva" className={thProv}>
                        IVA
                      </SortHead>
                      <SortHead k="neto" className={thProv}>
                        Neto
                      </SortHead>
                      <SortHead k="pctPrecioPublico" className={thProv}>
                        % p.púb.
                      </SortHead>
                      <SortHead k="precioPublicoM2Proveedor" className={thProv}>
                        P.púb. m² (prov.)
                      </SortHead>
                      <SortHead k="precioPublicoProveedor" className={thProv}>
                        P.púb. (prov.)
                      </SortHead>
                      <SortHead k="precioSistema" className={thSistema}>
                        Precio (cat.)
                      </SortHead>
                      <SortHead k="precioM2Sistema" className={thSistema}>
                        Precio m² (cat.)
                      </SortHead>
                      <SortHead k="pctDiffPrecio" className={thDiff}>
                        Δ% precio
                      </SortHead>
                      <SortHead k="pctDiffPrecioM2" className={thDiff}>
                        Δ% m²
                      </SortHead>
                    </tr>
                  </thead>
                  <tbody>
                    {displayRows.map((r) => (
                      <tr key={r.rowKey} className="border-t border-neutral-200">
                        <td
                          className={`px-2 py-1.5 font-mono whitespace-nowrap ${tdClave}`}
                          title={
                            r.match === 'ambos' && r.matchedBy
                              ? `Emparejado por ${r.matchedBy === 'codigo' ? 'código' : 'clave'}`
                              : undefined
                          }
                        >
                          {r.clave}
                        </td>
                        <td className={`px-2 py-1.5 ${tdMeta}`}>
                          <span
                            className={`inline-block max-w-[11rem] rounded-md border px-1.5 py-0.5 text-[0.7rem] sm:text-xs font-medium leading-snug ${presenciaBadgeClass(r.match)}`}
                            title={presenciaLabel(r.match)}
                          >
                            {presenciaLabel(r.match)}
                          </span>
                        </td>
                        <td
                          className={`px-2 py-1.5 font-mono max-w-[8rem] truncate ${tdSistema}`}
                          title={r.codigoSistema ?? ''}
                        >
                          {r.codigoSistema ?? '—'}
                        </td>
                        <td
                          className={`px-2 py-1.5 max-w-[10rem] truncate ${tdSistema}`}
                          title={r.nombreSistema ?? ''}
                        >
                          {r.nombreSistema ?? '—'}
                        </td>
                        <td
                          className={`px-2 py-1.5 max-w-[10rem] truncate ${tdProv}`}
                          title={r.nombreProveedor ?? ''}
                        >
                          {r.nombreProveedor ?? '—'}
                        </td>
                        <td
                          className={`px-2 py-1.5 font-mono max-w-[8rem] truncate ${tdProv}`}
                          title={r.codigoProveedor ?? ''}
                        >
                          {r.codigoProveedor ?? '—'}
                        </td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${tdProv}`}>{formatMoney(r.costo)}</td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${tdProv}`}>{formatMoney(r.iva)}</td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${tdProv}`}>{formatMoney(r.neto)}</td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${tdProv}`}>
                          {r.pctPrecioPublico !== null ? `${r.pctPrecioPublico.toFixed(2)}%` : '—'}
                        </td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${tdProv}`}>
                          {formatMoney(r.precioPublicoM2Proveedor)}
                        </td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${tdProv}`}>
                          {formatMoney(r.precioPublicoProveedor)}
                        </td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${tdSistema}`}>{formatMoney(r.precioSistema)}</td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${tdSistema}`}>{formatMoney(r.precioM2Sistema)}</td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${diffCellClass(r.severityPrecio)}`}>
                          {r.match === 'ambos' ? formatPct(r.pctDiffPrecio) : '—'}
                        </td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${diffCellClass(r.severityPrecioM2)}`}>
                          {r.match === 'ambos' && r.pctDiffPrecioM2 !== null ? formatPct(r.pctDiffPrecioM2) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-neutral-200 flex justify-end flex-shrink-0 bg-neutral-50">
          <button type="button" onClick={onClose} className="px-6 py-2 font-semibold text-neutral-700 hover:text-neutral-900">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default PriceReviewModal;
