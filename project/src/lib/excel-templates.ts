import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { CATEGORIES, getCategoryById } from './departments';

/**
 * Genera y descarga una plantilla Excel para una categoría específica
 */
export function downloadExcelTemplate(categoryId: string): void {
  const category = getCategoryById(categoryId);
  
  if (!category) {
    throw new Error('Categoría no encontrada');
  }

  // Crear workbook
  const workbook = XLSX.utils.book_new();
  
  // Crear worksheet con las columnas de la categoría
  const worksheetData = [
    category.templateColumns, // Headers
    ...Array(5).fill(category.templateColumns.map(() => '')) // 5 filas de ejemplo vacías
  ];
  
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
  
  // Configurar ancho de columnas
  const columnWidths = category.templateColumns.map(col => {
    switch (col) {
      case 'nombre':
        return { wch: 30 };
      case 'clave':
        return { wch: 15 };
      case 'codigo_de_barras':
        return { wch: 20 };
      case 'precio':
      case 'precio_m2':
        return { wch: 12 };
      case 'm2_por_caja':
        return { wch: 15 };
      case 'medida':
        return { wch: 20 };
      default:
        return { wch: 15 };
    }
  });
  
  worksheet['!cols'] = columnWidths;
  
  // Agregar comentarios a las celdas de encabezado
  category.templateColumns.forEach((col, index) => {
    const cellRef = XLSX.utils.encode_cell({ r: 0, c: index });
    if (!worksheet[cellRef]) worksheet[cellRef] = { t: 's', v: col };
    
    // Agregar comentarios explicativos
    const comments: Record<string, string> = {
      'nombre': 'Nombre completo del producto (obligatorio)',
      'clave': 'Clave única del producto (opcional)',
      'codigo_de_barras': 'Código de barras del producto (opcional)',
      'precio': 'Precio del producto en MXN (obligatorio)',
      'm2_por_caja': 'Metros cuadrados que cubre una caja',
      'precio_m2': 'Precio por metro cuadrado',
      'medida': 'Dimensiones del producto (ej. 30x30 cm, 5x30 cm)'
    };
    
    if (comments[col]) {
      worksheet[cellRef].c = [{ a: 'Sistema', t: comments[col] }];
    }
  });
  
  // Agregar worksheet al workbook
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Productos');
  
  // Generar archivo Excel
  const excelBuffer = XLSX.write(workbook, { 
    bookType: 'xlsx', 
    type: 'array',
    cellStyles: true,
    cellComments: true
  });
  
  // Crear blob y descargar
  const blob = new Blob([excelBuffer], { 
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
  });
  
  const fileName = `plantilla_${categoryId}.xlsx`;
  saveAs(blob, fileName);
}

/**
 * Valida que un archivo Excel tenga las columnas requeridas para una categoría
 */
export function validateExcelFile(
  file: File, 
  categoryId: string
): Promise<{ isValid: boolean; errors: string[]; data?: any[] }> {
  return new Promise((resolve) => {
    const category = getCategoryById(categoryId);
    
    if (!category) {
      resolve({ isValid: false, errors: ['Categoría no encontrada'] });
      return;
    }

    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        if (jsonData.length === 0) {
          resolve({ isValid: false, errors: ['El archivo está vacío'] });
          return;
        }
        
        const headers = jsonData[0] as string[];
        const requiredColumns = category.templateColumns;
        const missingColumns = requiredColumns.filter(col => !headers.includes(col));
        
        if (missingColumns.length > 0) {
          resolve({ 
            isValid: false, 
            errors: [`Faltan las siguientes columnas: ${missingColumns.join(', ')}`] 
          });
          return;
        }
        
        // Convertir datos a objetos
        const dataRows = jsonData.slice(1).filter(row => 
          Array.isArray(row) && row.some(cell => cell !== null && cell !== undefined && cell !== '')
        );
        
        const products = dataRows.map((row: any[]) => {
          const product: Record<string, any> = {};
          headers.forEach((header, index) => {
            if (requiredColumns.includes(header)) {
              product[header] = row[index] || '';
            }
          });
          return product;
        });
        
        resolve({ 
          isValid: true, 
          errors: [], 
          data: products 
        });
        
      } catch (error) {
        resolve({ 
          isValid: false, 
          errors: [`Error al leer el archivo: ${error instanceof Error ? error.message : 'Error desconocido'}`] 
        });
      }
    };
    
    reader.onerror = () => {
      resolve({ 
        isValid: false, 
        errors: ['Error al leer el archivo'] 
      });
    };
    
    reader.readAsArrayBuffer(file);
  });
}