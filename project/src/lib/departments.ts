/**
 * Configuración de categorías para importación masiva
 */

export interface CategoryField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'currency';
  required?: boolean;
  placeholder?: string;
  unit?: string;
}

export interface Category {
  id: string;
  name: string;
  fields: CategoryField[];
  templateColumns: string[];
}

export const CATEGORIES: Category[] = [
  {
    id: 'banos',
    name: 'Baños',
    templateColumns: ['nombre', 'clave', 'codigo_de_barras', 'precio'],
    fields: [
      {
        key: 'nombre',
        label: 'Nombre del producto',
        type: 'text',
        required: true,
        placeholder: 'Nombre del producto'
      },
      {
        key: 'clave',
        label: 'Clave',
        type: 'text',
        placeholder: 'Clave del producto'
      },
      {
        key: 'codigo_de_barras',
        label: 'Código de barras',
        type: 'text',
        placeholder: 'Código de barras'
      },
      {
        key: 'precio',
        label: 'Precio',
        type: 'currency',
        required: true,
        placeholder: 'Precio del producto'
      }
    ]
  },
  {
    id: 'ferreteria',
    name: 'Ferretería',
    templateColumns: ['nombre', 'clave', 'codigo_de_barras', 'precio'],
    fields: [
      {
        key: 'nombre',
        label: 'Nombre del producto',
        type: 'text',
        required: true,
        placeholder: 'Nombre del producto'
      },
      {
        key: 'clave',
        label: 'Clave',
        type: 'text',
        placeholder: 'Clave del producto'
      },
      {
        key: 'codigo_de_barras',
        label: 'Código de barras',
        type: 'text',
        placeholder: 'Código de barras'
      },
      {
        key: 'precio',
        label: 'Precio',
        type: 'currency',
        required: true,
        placeholder: 'Precio del producto'
      }
    ]
  },
  {
    id: 'mezcladoras_regaderas',
    name: 'Mezcladoras y regaderas',
    templateColumns: ['nombre', 'clave', 'codigo_de_barras', 'precio', 'medida'],
    fields: [
      {
        key: 'nombre',
        label: 'Nombre del producto',
        type: 'text',
        required: true,
        placeholder: 'Nombre del producto'
      },
      {
        key: 'clave',
        label: 'Clave',
        type: 'text',
        placeholder: 'Clave del producto'
      },
      {
        key: 'codigo_de_barras',
        label: 'Código de barras',
        type: 'text',
        placeholder: 'Código de barras'
      },
      {
        key: 'precio',
        label: 'Precio',
        type: 'currency',
        required: true,
        placeholder: 'Precio del producto'
      },
      {
        key: 'medida',
        label: 'Medida',
        type: 'text',
        placeholder: 'ej. 30x30 cm, 60x60 cm'
      }
    ]
  },
  {
    id: 'pisos_azulejos',
    name: 'Pisos y azulejos',
    templateColumns: ['nombre', 'clave', 'codigo_de_barras', 'precio', 'm2_por_caja', 'precio_m2', 'medida'],
    fields: [
      {
        key: 'nombre',
        label: 'Nombre del producto',
        type: 'text',
        required: true,
        placeholder: 'Nombre del producto'
      },
      {
        key: 'clave',
        label: 'Clave',
        type: 'text',
        placeholder: 'Clave del producto'
      },
      {
        key: 'codigo_de_barras',
        label: 'Código de barras',
        type: 'text',
        placeholder: 'Código de barras'
      },
      {
        key: 'precio',
        label: 'Precio',
        type: 'currency',
        required: true,
        placeholder: 'Precio del producto'
      },
      {
        key: 'm2_por_caja',
        label: 'M² por caja',
        type: 'number',
        placeholder: 'Metros cuadrados por caja',
        unit: 'm²'
      },
      {
        key: 'precio_m2',
        label: 'Precio por m²',
        type: 'currency',
        placeholder: 'Precio por metro cuadrado',
        unit: 'MXN/m²'
      },
      {
        key: 'medida',
        label: 'Medida',
        type: 'text',
        placeholder: 'ej. 30x30 cm, 60x60 cm'
      }
    ]
  },
  {
    id: 'mallas_cenefas_decorados',
    name: 'Mallas/cenefas/decorados',
    templateColumns: ['nombre', 'medida', 'precio'],
    fields: [
      {
        key: 'nombre',
        label: 'Nombre del producto',
        type: 'text',
        required: true,
        placeholder: 'Nombre del producto'
      },
      {
        key: 'medida',
        label: 'Medida',
        type: 'text',
        required: true,
        placeholder: 'ej. 30x30 cm, 5x30 cm'
      },
      {
        key: 'precio',
        label: 'Precio',
        type: 'currency',
        required: true,
        placeholder: 'Precio del producto'
      }
    ]
  },
  {
    id: 'fachaletas',
    name: 'Fachaletas',
    templateColumns: ['nombre', 'clave', 'codigo_de_barras', 'precio', 'm2_por_caja', 'precio_m2', 'medida'],
    fields: [
      {
        key: 'nombre',
        label: 'Nombre del producto',
        type: 'text',
        required: true,
        placeholder: 'Nombre del producto'
      },
      {
        key: 'clave',
        label: 'Clave',
        type: 'text',
        placeholder: 'Clave del producto'
      },
      {
        key: 'codigo_de_barras',
        label: 'Código de barras',
        type: 'text',
        placeholder: 'Código de barras'
      },
      {
        key: 'precio',
        label: 'Precio',
        type: 'currency',
        required: true,
        placeholder: 'Precio del producto'
      },
      {
        key: 'm2_por_caja',
        label: 'M² por caja',
        type: 'number',
        placeholder: 'Metros cuadrados por caja',
        unit: 'm²'
      },
      {
        key: 'precio_m2',
        label: 'Precio por m²',
        type: 'currency',
        placeholder: 'Precio por metro cuadrado',
        unit: 'MXN/m²'
      },
      {
        key: 'medida',
        label: 'Medida',
        type: 'text',
        placeholder: 'ej. 30x30 cm, 60x60 cm'
      }
    ]
  },
  {
    id: 'lavaderos',
    name: 'Lavaderos',
    templateColumns: ['nombre', 'medida', 'precio'],
    fields: [
      {
        key: 'nombre',
        label: 'Nombre del producto',
        type: 'text',
        required: true,
        placeholder: 'Nombre del producto'
      },
      {
        key: 'medida',
        label: 'Medida',
        type: 'text',
        required: true,
        placeholder: 'ej. 50x40 cm, 60x50 cm'
      },
      {
        key: 'precio',
        label: 'Precio',
        type: 'currency',
        required: true,
        placeholder: 'Precio del producto'
      }
    ]
  }
];

/**
 * Obtiene un departamento por su ID
 */
export function getCategoryById(id: string): Category | undefined {
  return CATEGORIES.find(cat => cat.id === id);
}

/**
 * Obtiene la lista de nombres de categorías
 */
export function getCategoryNames(): string[] {
  return CATEGORIES.map(cat => cat.name);
}

/**
 * Obtiene los campos específicos de una categoría
 */
export function getCategoryFields(categoryId: string): CategoryField[] {
  const category = getCategoryById(categoryId);
  return category ? category.fields : [];
}

/**
 * Valida los datos según la categoría
 */
export function validateCategoryData(
  categoryId: string, 
  data: Record<string, any>
): { isValid: boolean; errors: string[] } {
  const fields = getCategoryFields(categoryId);
  const errors: string[] = [];

  fields.forEach(field => {
    if (field.required && (!data[field.key] || data[field.key].toString().trim() === '')) {
      errors.push(`${field.label} es requerido`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}