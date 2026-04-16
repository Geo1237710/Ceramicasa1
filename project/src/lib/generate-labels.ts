import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableCell,
  TableRow,
  WidthType,
  AlignmentType,
  VerticalAlign,
  BorderStyle,
  ImageRun,
  PageOrientation,
} from 'docx';
import { saveAs } from 'file-saver';
import QRCode from 'qrcode';

interface Product {
  id: string;
  nombre: string;
  clave: string | null;
  medida: string | null;
  precio: number;
}

export async function generateAllLabelsWord(
  products: Product[],
  brandName: string
) {
  try {
    const rows: TableRow[] = [];

    // ===== CONSTANTES =====
    const CM = 567;
    const CM_TO_PX = 37.7952755906;

    // 🔽 CAMBIO: 4.5 cm
    const TEXT_W = Math.round(4.5 * CM);

    const QR_W = Math.round(3.5 * CM);
    const SEP = Math.round(0.2 * CM);
    const LABEL_H = Math.round(3.7 * CM);

    const QR_PX = Math.round(3.5 * CM_TO_PX);

    const TEXT_INDENT = 120; // media indentación

    // ===== CELDA TEXTO =====
    const textCell = (p: Product) =>
      new TableCell({
        width: { size: TEXT_W, type: WidthType.DXA },
        verticalAlign: VerticalAlign.CENTER,
        height: { value: LABEL_H, rule: 'exact' },
        borders: {
          left: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
        },
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        children: [
          // Nombre (media indentación)
          new Paragraph({
            indent: { left: TEXT_INDENT },
            spacing: { after: 100 },
            children: [
              new TextRun({
                text: p.nombre,
                bold: true,
                size: 31.5,
              }),
            ],
          }),

          // Medida (centrada)
          ...(p.medida
            ? [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: p.medida,
                      size: 30,
                    }),
                  ],
                }),
              ]
            : []),

          // Clave (centrada)
          ...(p.clave
            ? [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: p.clave,
                      size: 27,
                    }),
                  ],
                }),
              ]
            : []),
        ],
      });

    // ===== CELDA QR =====
    const qrCell = (buffer: Uint8Array) =>
      new TableCell({
        width: { size: QR_W, type: WidthType.DXA },
        verticalAlign: VerticalAlign.CENTER,
        height: { value: LABEL_H, rule: 'exact' },
        borders: {
          right: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                data: buffer,
                transformation: {
                  width: QR_PX,
                  height: QR_PX,
                },
              }),
            ],
          }),
        ],
      });

    // ===== COLUMNA SEPARACIÓN =====
    const emptyColumnCell = () =>
      new TableCell({
        width: { size: SEP, type: WidthType.DXA },
        children: [new Paragraph("")],
      });

    // ===== FILA DE SEPARACIÓN =====
    const separationRow = (cols: number) =>
      new TableRow({
        height: { value: SEP, rule: 'exact' },
        children: Array.from({ length: cols }, () =>
          new TableCell({
            children: [new Paragraph("")],
          })
        ),
      });

    // ===== FILAS =====
    for (let i = 0; i < products.length; i += 3) {
      const cells: TableCell[] = [];

      for (let j = 0; j < 3; j++) {
        const product = products[i + j];

        if (product) {
          const qrUrl = `${window.location.origin}/etiqueta/${product.id}`;
          const qrBase64 = await QRCode.toDataURL(qrUrl);
          const qrBuffer = Uint8Array.from(
            atob(qrBase64.split(',')[1]),
            c => c.charCodeAt(0)
          );

          cells.push(textCell(product));
          cells.push(qrCell(qrBuffer));
          if (j < 2) cells.push(emptyColumnCell());
        } else {
          cells.push(
            new TableCell({ width: { size: TEXT_W, type: WidthType.DXA }, children: [] }),
            new TableCell({ width: { size: QR_W, type: WidthType.DXA }, children: [] })
          );
          if (j < 2) cells.push(emptyColumnCell());
        }
      }

      rows.push(
        new TableRow({
          children: cells,
          height: { value: LABEL_H, rule: 'exact' },
        })
      );

      rows.push(separationRow(cells.length));
    }

    // ===== TABLA =====
    const table = new Table({
      rows,
      alignment: AlignmentType.CENTER,
      width: {
        size: TEXT_W * 3 + QR_W * 3 + SEP * 2,
        type: WidthType.DXA,
      },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
        left: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
        right: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
        insideVertical: { style: BorderStyle.NONE },
      },
    });

    // ===== DOCUMENTO =====
    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              size: { orientation: PageOrientation.LANDSCAPE },
              margin: {
                top: 500,
                bottom: 0,
                left: 1200,
                right: 1200,
              },
            },
          },
          children: [table],
        },
      ],
    });

    // ===== DESCARGA =====
    const blob = await Packer.toBlob(doc);
    saveAs(
      blob,
      `etiquetas-${brandName.replace(/\s+/g, '-')}-${new Date()
        .toISOString()
        .split('T')[0]}.docx`
    );

    return { success: true };
  } catch (error) {
    console.error(error);
    throw error;
  }
}
