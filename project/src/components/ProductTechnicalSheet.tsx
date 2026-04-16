import React, { useState, useCallback, useLayoutEffect } from 'react';
import { X, GripVertical, Edit2, Plus, Image as ImageIcon, Tag, Package } from 'lucide-react';
import type { Database } from '../lib/supabase';
import { useQuotation } from '../hooks/useQuotation';
import { formatPrice, handleImageError, getStockStatus } from '../lib/utils';
import { updateProduct } from '../lib/products';

type Product = Database['public']['Tables']['products']['Row'];

/** Claves del producto que se pueden editar desde la ficha técnica */
type ProductEditableKey = keyof Pick<Product, 'precio_m2' | 'precio' | 'clave' | 'medida' | 'rendimiento_m2' | 'cantidad_stock' | 'codigo' | 'codigo_barras' | 'descripcion' | 'departamento' | 'unidad'>;

export type FieldType = 'lista' | 'texto' | 'numerico' | 'dinero' | 'stock';

/** Ancho del campo en columnas (de 12). Permite ajustar cuántos campos caben por fila en cada bloque. */
export type FieldWidth = 1 | 2 | 3 | 4 | 6 | 12;

export interface TechnicalSheetField {
  id: string;
  name: string;
  type: FieldType;
  value: string | number | string[] | null;
  textSize?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl';
  textColor?: string;
  /** Ancho del campo en el bloque (columnas de 12). Por defecto 6 = medio ancho. */
  fieldWidth?: FieldWidth;
  /** Solo para tipo lista: items separados por coma o array */
  listItems?: string[];
  /** Si existe, al guardar el valor se persiste en el producto (BD). */
  productKey?: ProductEditableKey;
}

export interface TechnicalSheetBlock {
  id: string;
  title: string;
  fieldIds: string[];
}

const TEXT_SIZE_CLASSES: Record<NonNullable<TechnicalSheetField['textSize']>, string> = {
  xs: 'text-xs',
  sm: 'text-sm',
  base: 'text-base',
  lg: 'text-lg',
  xl: 'text-xl',
  '2xl': 'text-2xl',
};

const FIELD_WIDTH_CLASSES: Record<FieldWidth, string> = {
  1: 'col-span-1',
  2: 'col-span-2',
  3: 'col-span-3',
  4: 'col-span-4',
  6: 'col-span-6',
  12: 'col-span-12',
};

const DEFAULT_TEXT_SIZE = 'base';
const DEFAULT_TEXT_COLOR = '#171717';
const DEFAULT_FIELD_WIDTH: FieldWidth = 6;

function buildInitialBlocksAndFields(product: Product): {
  blocks: TechnicalSheetBlock[];
  fields: Record<string, TechnicalSheetField>;
} {
  try {
    const fields: Record<string, TechnicalSheetField> = {};
    const genId = () => `f_${Math.random().toString(36).slice(2, 11)}`;
    const addField = (f: Omit<TechnicalSheetField, 'id'>) => {
      const id = genId();
      fields[id] = { ...f, id };
      return id;
    };

    const unidad = product.unidad ?? 'unidad';
    const fieldIdsDatos = [
      product.precio_m2 != null && addField({ name: 'Precio por m²', type: 'dinero', value: product.precio_m2, textSize: '2xl', textColor: '#b91c1c', fieldWidth: 4, productKey: 'precio_m2' }),
      addField({ name: `Precio por ${unidad}`, type: 'dinero', value: Number(product.precio) || 0, textSize: '2xl', textColor: '#b91c1c', fieldWidth: 4, productKey: 'precio' }),
      addField({ name: 'Clave', type: 'texto', value: product.clave ?? null, textSize: '2xl', fieldWidth: 4, productKey: 'clave' }),
      product.medida && addField({ name: 'Medida', type: 'texto', value: product.medida, fieldWidth: 6, productKey: 'medida' }),
      product.rendimiento_m2 != null && addField({ name: 'M² por caja', type: 'numerico', value: product.rendimiento_m2, fieldWidth: 6, productKey: 'rendimiento_m2' }),
    ].filter(Boolean) as string[];

    const fieldIdsStock = [
      addField({ name: 'Stock', type: 'stock', value: Number(product.cantidad_stock) ?? 0, fieldWidth: 12, productKey: 'cantidad_stock' }),
    ];

    const fieldIdsInfo = [
      addField({ name: 'Código interno', type: 'texto', value: product.codigo ?? null, fieldWidth: 6, productKey: 'codigo' }),
      addField({ name: 'Código de barras', type: 'texto', value: product.codigo_barras ?? null, fieldWidth: 6, productKey: 'codigo_barras' }),
      addField({ name: 'Descripción', type: 'texto', value: product.descripcion ?? null, fieldWidth: 12, productKey: 'descripcion' }),
      addField({ name: 'Departamento', type: 'texto', value: product.departamento ?? null, fieldWidth: 6, productKey: 'departamento' }),
      addField({ name: 'Unidad de venta', type: 'texto', value: unidad, fieldWidth: 6, productKey: 'unidad' }),
    ];

    const blocks: TechnicalSheetBlock[] = [
      { id: 'block_datos', title: 'Datos principales', fieldIds: fieldIdsDatos },
      { id: 'block_stock', title: 'Stock', fieldIds: fieldIdsStock },
      { id: 'block_info', title: 'Información adicional', fieldIds: fieldIdsInfo },
      { id: 'block_extra', title: 'Contenido extra', fieldIds: [] },
    ];

    return { blocks, fields };
  } catch (err) {
    console.error('Error building technical sheet:', err);
    return { blocks: [], fields: {} };
  }
}

interface ProductTechnicalSheetProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  brandName?: string;
  formatName?: string;
  isAdmin?: boolean;
  onEdit?: (product: Product) => void;
  /** Se llama tras guardar un valor que actualiza el producto en BD (para refrescar la lista). */
  onProductUpdated?: (updated: Product) => void;
}

export default function ProductTechnicalSheet({
  isOpen,
  onClose,
  product,
  brandName,
  isAdmin = false,
  onProductUpdated,
}: ProductTechnicalSheetProps) {
  const { addProduct } = useQuotation();
  const [blocks, setBlocks] = useState<TechnicalSheetBlock[]>([]);
  const [fields, setFields] = useState<Record<string, TechnicalSheetField>>({});
  const [draggedBlockIndex, setDraggedBlockIndex] = useState<number | null>(null);
  const [draggedField, setDraggedField] = useState<{ fieldId: string; blockIndex: number } | null>(null);
  const [dragOverBlockIndex, setDragOverBlockIndex] = useState<number | null>(null);
  const [dragOverFieldIndex, setDragOverFieldIndex] = useState<{ blockIndex: number; fieldIndex: number } | null>(null);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [showCreateField, setShowCreateField] = useState(false);
  const [createFieldName, setCreateFieldName] = useState('');
  const [createFieldType, setCreateFieldType] = useState<FieldType>('texto');
  const [createFieldWidth, setCreateFieldWidth] = useState<FieldWidth>(DEFAULT_FIELD_WIDTH);

  const initFromProduct = useCallback((p: Product) => {
    const { blocks: b, fields: f } = buildInitialBlocksAndFields(p);
    setBlocks(b);
    setFields(f);
  }, []);

  useLayoutEffect(() => {
    if (product) initFromProduct(product);
  }, [product?.id, initFromProduct]);

  const persistFieldValueToProduct = useCallback(
    async (field: TechnicalSheetField): Promise<Product | null> => {
      if (!product || !field.productKey) return null;
      const key = field.productKey;
      const numKeys: ProductEditableKey[] = ['precio_m2', 'precio', 'rendimiento_m2', 'cantidad_stock'];
      let payload: Partial<Product>;
      if (numKeys.includes(key)) {
        const n = typeof field.value === 'number' ? field.value : Number(field.value);
        payload = { [key]: isNaN(n) ? 0 : n } as Partial<Product>;
      } else {
        const s = field.value == null || field.value === '' ? null : String(field.value);
        payload = { [key]: s } as Partial<Product>;
      }
      try {
        const updated = await updateProduct(product.id, payload);
        onProductUpdated?.(updated);
        return updated;
      } catch (err) {
        console.error('Error al guardar valor en producto:', err);
        return null;
      }
    },
    [product, onProductUpdated]
  );

  const handleCloseEditModal = useCallback(async () => {
    if (editingFieldId && fields[editingFieldId]?.productKey && product) {
      await persistFieldValueToProduct(fields[editingFieldId]);
    }
    setEditingFieldId(null);
  }, [editingFieldId, fields, product, persistFieldValueToProduct]);

  if (!isOpen || !product) return null;

  const handleClose = () => {
    window.dispatchEvent(new CustomEvent('productModalClosed'));
    setEditingFieldId(null);
    setShowCreateField(false);
    onClose();
  };

  const handleAddToQuotation = () => {
    addProduct(product, brandName);
  };

  const updateBlockFieldIds = (blockIndex: number, newFieldIds: string[]) => {
    setBlocks((prev) => {
      const next = [...prev];
      next[blockIndex] = { ...next[blockIndex], fieldIds: newFieldIds };
      return next;
    });
  };

  const reorderBlocks = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setBlocks((prev) => {
      const next = [...prev];
      const [removed] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, removed);
      return next;
    });
  };

  const moveFieldBetweenBlocks = (fieldId: string, fromBlockIndex: number, toBlockIndex: number, toFieldIndex: number) => {
    const fromBlock = blocks[fromBlockIndex];
    const toBlock = blocks[toBlockIndex];
    if (!fromBlock || !toBlock) return;
    if (fromBlockIndex === toBlockIndex) {
      const without = fromBlock.fieldIds.filter((id) => id !== fieldId);
      const newIds = [...without.slice(0, toFieldIndex), fieldId, ...without.slice(toFieldIndex)];
      updateBlockFieldIds(fromBlockIndex, newIds);
    } else {
      const fromIds = fromBlock.fieldIds.filter((id) => id !== fieldId);
      const toInsert = [...toBlock.fieldIds];
      toInsert.splice(toFieldIndex, 0, fieldId);
      setBlocks((prev) => {
        const next = [...prev];
        next[fromBlockIndex] = { ...next[fromBlockIndex], fieldIds: fromIds };
        next[toBlockIndex] = { ...next[toBlockIndex], fieldIds: toInsert };
        return next;
      });
    }
  };

  const onBlockDragStart = (e: React.DragEvent, index: number) => {
    if (!isAdmin) return;
    setDraggedBlockIndex(index);
    e.dataTransfer.setData('application/block-index', String(index));
    e.dataTransfer.effectAllowed = 'move';
  };

  const onBlockDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedBlockIndex !== null) setDragOverBlockIndex(index);
  };

  const onBlockDragLeave = () => setDragOverBlockIndex(null);

  const onBlockDrop = (e: React.DragEvent, toIndex: number) => {
    e.preventDefault();
    setDragOverBlockIndex(null);
    setDraggedBlockIndex(null);
    const fromIndex = e.dataTransfer.getData('application/block-index');
    if (fromIndex !== '') reorderBlocks(Number(fromIndex), toIndex);
  };

  const onFieldDragStart = (e: React.DragEvent, fieldId: string, blockIndex: number) => {
    if (!isAdmin) return;
    setDraggedField({ fieldId, blockIndex });
    e.dataTransfer.setData('application/field-id', fieldId);
    e.dataTransfer.setData('application/field-block-index', String(blockIndex));
    e.dataTransfer.effectAllowed = 'move';
  };

  const onFieldDragOver = (e: React.DragEvent, blockIndex: number, fieldIndex: number) => {
    e.preventDefault();
    if (draggedField) setDragOverFieldIndex({ blockIndex, fieldIndex });
  };

  const onFieldDragLeave = () => setDragOverFieldIndex(null);

  const onFieldDrop = (e: React.DragEvent, toBlockIndex: number, toFieldIndex: number) => {
    e.preventDefault();
    setDragOverFieldIndex(null);
    const fieldId = e.dataTransfer.getData('application/field-id');
    const fromBlockIndex = e.dataTransfer.getData('application/field-block-index');
    if (fieldId && fromBlockIndex !== '') {
      moveFieldBetweenBlocks(fieldId, Number(fromBlockIndex), toBlockIndex, toFieldIndex);
    }
    setDraggedField(null);
  };

  const updateField = (fieldId: string, updates: Partial<TechnicalSheetField>) => {
    setFields((prev) => {
      const f = prev[fieldId];
      if (!f) return prev;
      return { ...prev, [fieldId]: { ...f, ...updates } };
    });
  };

  const addNewField = () => {
    if (!createFieldName.trim()) return;
    const id = `f_${Math.random().toString(36).slice(2, 11)}`;
    const newField: TechnicalSheetField = {
      id,
      name: createFieldName.trim(),
      type: createFieldType,
      value: createFieldType === 'lista' ? [] : createFieldType === 'numerico' || createFieldType === 'dinero' ? 0 : '',
      textSize: 'base',
      textColor: DEFAULT_TEXT_COLOR,
      fieldWidth: createFieldWidth,
    };
    setFields((prev) => ({ ...prev, [id]: newField }));
    const extraBlockIndex = blocks.findIndex((b) => b.title === 'Contenido extra');
    if (extraBlockIndex >= 0) {
      updateBlockFieldIds(extraBlockIndex, [...blocks[extraBlockIndex].fieldIds, id]);
    }
    setCreateFieldName('');
    setCreateFieldType('texto');
    setCreateFieldWidth(DEFAULT_FIELD_WIDTH);
    setShowCreateField(false);
  };

  const renderFieldValue = (field: TechnicalSheetField) => {
    const sizeClass = TEXT_SIZE_CLASSES[field.textSize ?? DEFAULT_TEXT_SIZE];
    const colorStyle = field.textColor ? { color: field.textColor } : undefined;
    if (field.type === 'stock') {
      const num = typeof field.value === 'number' ? field.value : Number(field.value) || 0;
      return (
        <span className={`font-extrabold ${sizeClass}`} style={colorStyle}>
          {num}
        </span>
      );
    }
    if (field.type === 'dinero') {
      const num = typeof field.value === 'number' ? field.value : Number(field.value) || 0;
      return (
        <span className={`font-extrabold ${sizeClass}`} style={colorStyle}>
          {formatPrice(num)}
        </span>
      );
    }
    if (field.type === 'lista' && Array.isArray(field.value) && field.value.length) {
      return (
        <ul className={`list-disc list-inside ${sizeClass}`} style={colorStyle}>
          {field.value.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    }
    const display = field.value != null && field.value !== '' ? String(field.value) : 'N/A';
    return (
      <span className={`font-medium break-words ${sizeClass}`} style={colorStyle}>
        {display}
      </span>
    );
  };

  const extraBlockIndex = blocks.findIndex((b) => b.title === 'Contenido extra');

  return (
    <div className="fixed inset-0 bg-neutral-900/70 backdrop-blur flex items-center justify-center z-50 p-4 sm:p-6">
      <div className="bg-neutral-50 rounded-2xl shadow-2xl border border-neutral-200 w-full max-w-6xl max-h-[92vh] overflow-y-auto flex flex-col">
        <header className="relative bg-white border-b border-neutral-200 p-6 md:p-8 rounded-t-2xl shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-5 right-5 text-neutral-400 hover:text-neutral-700 p-2 rounded-lg hover:bg-neutral-100"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="pr-16">
            <h1 className="text-2xl md:text-3xl font-extrabold text-neutral-900 mb-1">{product.nombre}</h1>
            <p className="text-sm text-neutral-500 font-medium tracking-wide">Ficha técnica del producto</p>
          </div>
        </header>

        <div className="p-6 md:p-8 flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Columna izquierda: imagen + Datos principales, Stock, Contenido extra */}
            <div className="space-y-6">
              <div className="bg-white rounded-xl overflow-hidden shadow border border-neutral-200">
                {product.imagen_url ? (
                  <img
                    src={product.imagen_url}
                    alt={product.nombre}
                    className="w-full h-48 object-contain bg-neutral-100 p-4"
                    onError={(e) => handleImageError(e, 'lg')}
                  />
                ) : (
                  <div className="w-full h-48 flex items-center justify-center bg-neutral-100">
                    <ImageIcon className="w-12 h-12 text-neutral-400" />
                  </div>
                )}
              </div>

              {blocks
                .map((block, blockIndex) => (block.title === 'Información adicional' ? null : { block, blockIndex }))
                .filter((x): x is { block: TechnicalSheetBlock; blockIndex: number } => x !== null)
                .map(({ block, blockIndex }) => (
                  <div
                    key={block.id}
                    className={`bg-white rounded-xl border border-neutral-200 p-6 shadow-sm transition-colors ${
                      dragOverBlockIndex === blockIndex ? 'ring-2 ring-red-400 ring-offset-2' : ''
                    } ${draggedBlockIndex === blockIndex ? 'opacity-60' : ''}`}
                    onDragOver={(e) => isAdmin && onBlockDragOver(e, blockIndex)}
                    onDragLeave={onBlockDragLeave}
                    onDrop={(e) => isAdmin && onBlockDrop(e, blockIndex)}
                  >
                    <div
                      className="flex items-center gap-2 mb-4"
                      draggable={isAdmin}
                      onDragStart={(e) => onBlockDragStart(e, blockIndex)}
                    >
                      {isAdmin && (
                        <span className="cursor-grab active:cursor-grabbing text-neutral-400" aria-hidden>
                          <GripVertical className="w-5 h-5" />
                        </span>
                      )}
                      <h3 className="text-sm font-bold text-neutral-400 uppercase">{block.title}</h3>
                    </div>

                    {block.title === 'Stock' && block.fieldIds.length > 0 && (() => {
                      const stockField = fields[block.fieldIds[0]];
                      if (!stockField || stockField.type !== 'stock') return null;
                      const stockNum = typeof stockField.value === 'number' ? stockField.value : Number(stockField.value) || 0;
                      const status = getStockStatus(stockNum, product.stock_minimo ?? 0);
                      const isDragOver = dragOverFieldIndex?.blockIndex === blockIndex && dragOverFieldIndex?.fieldIndex === 0;
                      return (
                        <div
                          className={`group relative rounded-xl overflow-hidden transition-colors ${
                            isDragOver ? 'ring-2 ring-red-400 ring-offset-2' : ''
                          } ${draggedField?.fieldId === stockField.id ? 'opacity-50' : ''}`}
                          draggable={isAdmin}
                          onDragStart={(e) => onFieldDragStart(e, stockField.id, blockIndex)}
                          onDragOver={(e) => isAdmin && onFieldDragOver(e, blockIndex, 0)}
                          onDragLeave={onFieldDragLeave}
                          onDrop={(e) => isAdmin && onFieldDrop(e, blockIndex, 0)}
                        >
                          <div className={`flex items-center gap-5 p-5 rounded-xl border ${
                            stockNum <= 0 ? 'bg-red-50/80 border-red-100' :
                            stockNum <= (product.stock_minimo ?? 0) ? 'bg-amber-50/80 border-amber-200' :
                            'bg-emerald-50/80 border-emerald-200'
                          }`}>
                            <div className={`flex items-center justify-center w-14 h-14 rounded-xl shrink-0 ${
                              stockNum <= 0 ? 'bg-red-100 text-red-600' :
                              stockNum <= (product.stock_minimo ?? 0) ? 'bg-amber-100 text-amber-600' :
                              'bg-emerald-100 text-emerald-600'
                            }`}>
                              <Package className="w-7 h-7" strokeWidth={2} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-3xl font-extrabold tabular-nums text-neutral-900 tracking-tight">
                                {stockNum}
                              </p>
                              <p className="text-xs font-medium text-neutral-500 mt-0.5">
                                {stockNum === 1 ? 'unidad en existencia' : 'unidades en existencia'}
                              </p>
                            </div>
                            <span className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 ${status.color}`}>
                              {status.text}
                            </span>
                            {isAdmin && (
                              <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  className="p-2 rounded-lg text-neutral-500 hover:text-neutral-700 hover:bg-white/80"
                                  onClick={() => setEditingFieldId(stockField.id)}
                                  title="Editar"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <span className="cursor-grab active:cursor-grabbing text-neutral-400 p-1" aria-hidden>
                                  <GripVertical className="w-4 h-4" />
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {block.title !== 'Stock' && <div className="grid grid-cols-12 gap-4 min-h-[60px]">
                      {block.fieldIds.length === 0 && (
                        <div
                          className={`col-span-12 rounded-lg border-2 border-dashed p-4 text-center text-sm text-neutral-400 ${
                            dragOverFieldIndex?.blockIndex === blockIndex && dragOverFieldIndex?.fieldIndex === 0 ? 'border-red-400 bg-red-50/50' : 'border-neutral-200'
                          }`}
                          onDragOver={(e) => {
                            if (isAdmin && draggedField) {
                              e.preventDefault();
                              setDragOverFieldIndex({ blockIndex, fieldIndex: 0 });
                            }
                          }}
                          onDragLeave={onFieldDragLeave}
                          onDrop={(e) => {
                            if (isAdmin) {
                              e.preventDefault();
                              const fieldId = e.dataTransfer.getData('application/field-id');
                              const fromBlockIndex = e.dataTransfer.getData('application/field-block-index');
                              if (fieldId && fromBlockIndex !== '') moveFieldBetweenBlocks(fieldId, Number(fromBlockIndex), blockIndex, 0);
                              setDragOverFieldIndex(null);
                              setDraggedField(null);
                            }
                          }}
                        >
                          {blockIndex === extraBlockIndex ? 'Sin campos. Arrastra aquí o crea uno nuevo.' : 'Arrastra aquí un campo.'}
                        </div>
                      )}
                      {block.fieldIds.map((fieldId, fieldIndex) => {
                        const field = fields[fieldId];
                        if (!field) return null;
                        const isStock = field.type === 'stock';
                        const isDragOver =
                          dragOverFieldIndex?.blockIndex === blockIndex && dragOverFieldIndex?.fieldIndex === fieldIndex;
                        const widthClass = FIELD_WIDTH_CLASSES[field.fieldWidth ?? DEFAULT_FIELD_WIDTH];
                        return (
                          <div
                            key={field.id}
                            className={`group relative rounded-lg border border-transparent hover:border-neutral-200 p-3 transition-colors ${widthClass} ${
                              isDragOver ? 'border-red-400 bg-red-50/50' : ''
                            } ${draggedField?.fieldId === field.id ? 'opacity-50' : ''}`}
                            draggable={isAdmin}
                            onDragStart={(e) => onFieldDragStart(e, field.id, blockIndex)}
                            onDragOver={(e) => isAdmin && onFieldDragOver(e, blockIndex, fieldIndex)}
                            onDragLeave={onFieldDragLeave}
                            onDrop={(e) => isAdmin && onFieldDrop(e, blockIndex, fieldIndex)}
                          >
                            {!isStock && (
                              <p className="text-xs font-semibold text-neutral-400 uppercase mb-1">{field.name}</p>
                            )}
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">{renderFieldValue(field)}</div>
                              {isAdmin && (
                                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button
                                    type="button"
                                    className="p-1.5 rounded-md text-neutral-500 hover:text-neutral-700 hover:bg-neutral-100"
                                    onClick={() => setEditingFieldId(field.id)}
                                    title="Editar"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <span className="cursor-grab active:cursor-grabbing text-neutral-400" aria-hidden>
                                    <GripVertical className="w-4 h-4" />
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {block.fieldIds.length > 0 && isAdmin && (
                        <div
                          className={`col-span-12 h-2 rounded transition-colors ${
                            dragOverFieldIndex?.blockIndex === blockIndex && dragOverFieldIndex?.fieldIndex === block.fieldIds.length ? 'bg-red-100' : 'bg-transparent hover:bg-neutral-100'
                          }`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (draggedField) setDragOverFieldIndex({ blockIndex, fieldIndex: block.fieldIds.length });
                          }}
                          onDragLeave={onFieldDragLeave}
                          onDrop={(e) => {
                            e.preventDefault();
                            const fieldId = e.dataTransfer.getData('application/field-id');
                            const fromBlockIndex = e.dataTransfer.getData('application/field-block-index');
                            if (fieldId && fromBlockIndex !== '') moveFieldBetweenBlocks(fieldId, Number(fromBlockIndex), blockIndex, block.fieldIds.length);
                            setDragOverFieldIndex(null);
                            setDraggedField(null);
                          }}
                        />
                      )}
                    </div>}
                  </div>
                ))}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowCreateField(true)}
                  className="w-full py-3 rounded-xl border-2 border-dashed border-neutral-300 text-neutral-500 hover:border-red-400 hover:text-red-600 hover:bg-red-50/30 flex items-center justify-center gap-2 font-medium transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Crear nuevo campo
                </button>
              )}
            </div>

            {/* Columna derecha: solo Información adicional */}
            <div className="space-y-6">
              {blocks
                .map((block, blockIndex) => (block.title === 'Información adicional' ? { block, blockIndex } : null))
                .filter((x): x is { block: TechnicalSheetBlock; blockIndex: number } => x !== null)
                .map(({ block, blockIndex }) => (
                  <div
                    key={block.id}
                    className={`bg-white rounded-xl border border-neutral-200 p-6 shadow-sm transition-colors ${
                      dragOverBlockIndex === blockIndex ? 'ring-2 ring-red-400 ring-offset-2' : ''
                    } ${draggedBlockIndex === blockIndex ? 'opacity-60' : ''}`}
                    onDragOver={(e) => isAdmin && onBlockDragOver(e, blockIndex)}
                    onDragLeave={onBlockDragLeave}
                    onDrop={(e) => isAdmin && onBlockDrop(e, blockIndex)}
                  >
                    <div
                      className="flex items-center gap-2 mb-4"
                      draggable={isAdmin}
                      onDragStart={(e) => onBlockDragStart(e, blockIndex)}
                    >
                      {isAdmin && (
                        <span className="cursor-grab active:cursor-grabbing text-neutral-400" aria-hidden>
                          <GripVertical className="w-5 h-5" />
                        </span>
                      )}
                      <h3 className="text-lg font-bold text-neutral-900 flex items-center">
                        <Tag className="w-5 h-5 mr-2 text-red-500 shrink-0" />
                        Información adicional
                      </h3>
                    </div>

                    <div className="grid grid-cols-12 gap-4 min-h-[60px]">
                      {block.fieldIds.length === 0 && (
                        <div
                          className={`col-span-12 rounded-lg border-2 border-dashed p-4 text-center text-sm text-neutral-400 ${
                            dragOverFieldIndex?.blockIndex === blockIndex && dragOverFieldIndex?.fieldIndex === 0 ? 'border-red-400 bg-red-50/50' : 'border-neutral-200'
                          }`}
                          onDragOver={(e) => {
                            if (isAdmin && draggedField) {
                              e.preventDefault();
                              setDragOverFieldIndex({ blockIndex, fieldIndex: 0 });
                            }
                          }}
                          onDragLeave={onFieldDragLeave}
                          onDrop={(e) => {
                            if (isAdmin) {
                              e.preventDefault();
                              const fieldId = e.dataTransfer.getData('application/field-id');
                              const fromBlockIndex = e.dataTransfer.getData('application/field-block-index');
                              if (fieldId && fromBlockIndex !== '') moveFieldBetweenBlocks(fieldId, Number(fromBlockIndex), blockIndex, 0);
                              setDragOverFieldIndex(null);
                              setDraggedField(null);
                            }
                          }}
                        >
                          Arrastra aquí un campo.
                        </div>
                      )}
                      {block.fieldIds.map((fieldId, fieldIndex) => {
                        const field = fields[fieldId];
                        if (!field) return null;
                        const isStock = field.type === 'stock';
                        const isDragOver =
                          dragOverFieldIndex?.blockIndex === blockIndex && dragOverFieldIndex?.fieldIndex === fieldIndex;
                        const widthClass = FIELD_WIDTH_CLASSES[field.fieldWidth ?? DEFAULT_FIELD_WIDTH];
                        return (
                          <div
                            key={field.id}
                            className={`group relative rounded-lg border border-transparent hover:border-neutral-200 p-3 transition-colors ${widthClass} ${
                              isDragOver ? 'border-red-400 bg-red-50/50' : ''
                            } ${draggedField?.fieldId === field.id ? 'opacity-50' : ''}`}
                            draggable={isAdmin}
                            onDragStart={(e) => onFieldDragStart(e, field.id, blockIndex)}
                            onDragOver={(e) => isAdmin && onFieldDragOver(e, blockIndex, fieldIndex)}
                            onDragLeave={onFieldDragLeave}
                            onDrop={(e) => isAdmin && onFieldDrop(e, blockIndex, fieldIndex)}
                          >
                            {!isStock && (
                              <p className="text-xs font-semibold text-neutral-400 uppercase mb-1">{field.name}</p>
                            )}
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">{renderFieldValue(field)}</div>
                              {isAdmin && (
                                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button
                                    type="button"
                                    className="p-1.5 rounded-md text-neutral-500 hover:text-neutral-700 hover:bg-neutral-100"
                                    onClick={() => setEditingFieldId(field.id)}
                                    title="Editar"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <span className="cursor-grab active:cursor-grabbing text-neutral-400" aria-hidden>
                                    <GripVertical className="w-4 h-4" />
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {block.fieldIds.length > 0 && isAdmin && (
                        <div
                          className={`col-span-12 h-2 rounded transition-colors ${
                            dragOverFieldIndex?.blockIndex === blockIndex && dragOverFieldIndex?.fieldIndex === block.fieldIds.length ? 'bg-red-100' : 'bg-transparent hover:bg-neutral-100'
                          }`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (draggedField) setDragOverFieldIndex({ blockIndex, fieldIndex: block.fieldIds.length });
                          }}
                          onDragLeave={onFieldDragLeave}
                          onDrop={(e) => {
                            e.preventDefault();
                            const fieldId = e.dataTransfer.getData('application/field-id');
                            const fromBlockIndex = e.dataTransfer.getData('application/field-block-index');
                            if (fieldId && fromBlockIndex !== '') moveFieldBetweenBlocks(fieldId, Number(fromBlockIndex), blockIndex, block.fieldIds.length);
                            setDragOverFieldIndex(null);
                            setDraggedField(null);
                          }}
                        />
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        <footer className="bg-white px-6 py-5 border-t border-neutral-200 rounded-b-2xl flex flex-col sm:flex-row justify-end gap-3 shrink-0">
          <button type="button" onClick={handleClose} className="px-5 py-2.5 rounded-lg border text-sm font-medium bg-neutral-100 hover:bg-neutral-200">
            Cerrar
          </button>
          <button
            type="button"
            onClick={handleAddToQuotation}
            className="px-5 py-2.5 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Agregar a cotización
          </button>
        </footer>
      </div>

      {/* Modal: Editar campo (valor, tamaño, color, longitud) */}
      {editingFieldId && fields[editingFieldId] && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={() => handleCloseEditModal()}>
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-neutral-900 mb-4">Editar campo</h3>
            <div className="space-y-4">
              {/* Valor del campo */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Valor</label>
                {fields[editingFieldId].type === 'texto' && (
                  <input
                    type="text"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    value={fields[editingFieldId].value != null ? String(fields[editingFieldId].value) : ''}
                    onChange={(e) => updateField(editingFieldId, { value: e.target.value || null })}
                    placeholder="Texto"
                  />
                )}
                {(fields[editingFieldId].type === 'numerico' || fields[editingFieldId].type === 'dinero') && (
                  <input
                    type="number"
                    step={fields[editingFieldId].type === 'dinero' ? 0.01 : 1}
                    min={0}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    value={typeof fields[editingFieldId].value === 'number' ? fields[editingFieldId].value : Number(fields[editingFieldId].value) || ''}
                    onChange={(e) => {
                      const v = e.target.value === '' ? null : Number(e.target.value);
                      updateField(editingFieldId, { value: v ?? 0 });
                    }}
                    placeholder={fields[editingFieldId].type === 'dinero' ? '0.00' : '0'}
                  />
                )}
                {fields[editingFieldId].type === 'stock' && (
                  <input
                    type="number"
                    min={0}
                    step={1}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                    value={typeof fields[editingFieldId].value === 'number' ? fields[editingFieldId].value : Number(fields[editingFieldId].value) || 0}
                    onChange={(e) => updateField(editingFieldId, { value: Math.max(0, Number(e.target.value) || 0) })}
                    placeholder="Cantidad"
                  />
                )}
                {fields[editingFieldId].type === 'lista' && (
                  <textarea
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm min-h-[80px]"
                    value={Array.isArray(fields[editingFieldId].value) ? fields[editingFieldId].value.join('\n') : ''}
                    onChange={(e) =>
                      updateField(editingFieldId, {
                        value: e.target.value
                          .split('\n')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Un elemento por línea"
                    rows={4}
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Longitud del campo</label>
                <p className="text-xs text-neutral-500 mb-2">Ancho dentro del bloque (más columnas = más campos por fila)</p>
                <select
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  value={String(fields[editingFieldId].fieldWidth ?? DEFAULT_FIELD_WIDTH)}
                  onChange={(e) => updateField(editingFieldId, { fieldWidth: Number(e.target.value) as FieldWidth })}
                >
                  <option value="12">Completo (12/12)</option>
                  <option value="6">Medio (6/12)</option>
                  <option value="4">Un tercio (4/12)</option>
                  <option value="3">Un cuarto (3/12)</option>
                  <option value="2">Estrecho (2/12)</option>
                  <option value="1">Muy estrecho (1/12)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Tamaño del texto</label>
                <select
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  value={fields[editingFieldId].textSize ?? DEFAULT_TEXT_SIZE}
                  onChange={(e) => updateField(editingFieldId, { textSize: e.target.value as TechnicalSheetField['textSize'] })}
                >
                  <option value="xs">Muy pequeño</option>
                  <option value="sm">Pequeño</option>
                  <option value="base">Normal</option>
                  <option value="lg">Grande</option>
                  <option value="xl">Muy grande</option>
                  <option value="2xl">Extra grande</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Color del texto</label>
                <input
                  type="color"
                  className="w-full h-10 rounded-lg border border-neutral-300 cursor-pointer"
                  value={fields[editingFieldId].textColor ?? DEFAULT_TEXT_COLOR}
                  onChange={(e) => updateField(editingFieldId, { textColor: e.target.value })}
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => handleCloseEditModal()} className="px-4 py-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-sm font-medium">
                Listo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Crear nuevo campo */}
      {showCreateField && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]" onClick={() => setShowCreateField(false)}>
          <div className="bg-white rounded-2xl shadow-xl p-6 max-w-sm w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-neutral-900 mb-4">Crear nuevo campo</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Nombre del campo</label>
                <input
                  type="text"
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  placeholder="Ej: Garantía"
                  value={createFieldName}
                  onChange={(e) => setCreateFieldName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Tipo de campo</label>
                <select
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  value={createFieldType}
                  onChange={(e) => setCreateFieldType(e.target.value as FieldType)}
                >
                  <option value="texto">Texto</option>
                  <option value="numerico">Numérico</option>
                  <option value="dinero">Dinero</option>
                  <option value="lista">Lista</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Longitud del campo</label>
                <select
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  value={String(createFieldWidth)}
                  onChange={(e) => setCreateFieldWidth(Number(e.target.value) as FieldWidth)}
                >
                  <option value="12">Completo (12/12)</option>
                  <option value="6">Medio (6/12)</option>
                  <option value="4">Un tercio (4/12)</option>
                  <option value="3">Un cuarto (3/12)</option>
                  <option value="2">Estrecho (2/12)</option>
                  <option value="1">Muy estrecho (1/12)</option>
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreateField(false)} className="px-4 py-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-sm font-medium">
                Cancelar
              </button>
              <button type="button" onClick={addNewField} className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700">
                Crear campo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
