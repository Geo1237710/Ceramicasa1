import type { Quotation, QuotationItem } from './quotation';
import { getTicketDesignConfig, type TicketDesignConfig } from './ticket-config';

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max - 1) + '…';
}

/**
 * Genera el HTML del ticket a partir de la configuración de slots (constructor visual).
 */
function buildTicketHTML(quotation: Quotation, config: TicketDesignConfig): string {
  const c = config;
  const w = c.paperWidthMm;
  const date = new Date();
  const dateStr = date.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  const timeStr = date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  const shortDateStr = date.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const total = quotation.total ?? quotation.items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const subtotal = total;
  const itemsCount = quotation.items.reduce((sum, i) => sum + i.cantidad, 0);
  const ticketId = `T${String(Date.now()).slice(-3)}-${String(Math.floor(Math.random() * 99999)).padStart(5, '0')}`;

  const parts: string[] = [];
  const dashedLineHtml = '<div style="border-top:1px dashed #000;margin:4px 0;"></div>';

  for (const slot of c.slots) {
    if (slot.style?.visible === false) continue;

    const style = slot.style ?? {};
    const fontSize = style.fontSize ?? 11;
    const alignment = style.alignment ?? 'center';
    const bold = style.bold ? 'font-weight:bold;' : '';
    const marginTop = style.marginTop ?? 0;
    const marginBottom = style.marginBottom ?? 0;
    const textAlign = alignment;

    const wrap = (content: string, extraStyle = '') =>
      `<div style="font-size:${fontSize}px;text-align:${textAlign};${bold}margin-top:${marginTop}px;margin-bottom:${marginBottom}px;line-height:1.45;">${content}</div>`;

    switch (slot.type) {
      case 'logo':
        if (slot.logo?.visible === false) break;
        if (slot.logo?.dataUrl) {
          const align = slot.logo.alignment ?? 'center';
          const widthMm = slot.logo.widthMm ?? 55;
          const heightMm = slot.logo.heightMm ?? 20;
          parts.push(
            `<div style="text-align:${align};margin-top:${slot.logo.marginTop ?? 2}px;margin-bottom:${slot.logo.marginBottom ?? 8}px;">` +
              `<img src="${escapeHtml(slot.logo.dataUrl)}" alt="Logo" style="width:${widthMm}mm;height:${heightMm}mm;object-fit:contain;display:block;margin:0 auto;" />` +
              `</div>`
          );
        }
        break;
      case 'company_name':
        parts.push(wrap(escapeHtml(c.business.companyName || 'Nombre de la empresa')));
        break;
      case 'address':
        if (c.business.address) {
          const addrLines = c.business.address.replace(/\r\n/g, '\n').split('\n');
          addrLines.forEach((line) => parts.push(wrap(escapeHtml(line.trim()))));
        }
        break;
      case 'phone':
        if (c.business.phone) parts.push(wrap(escapeHtml(c.business.phone)));
        break;
      case 'date':
        parts.push(wrap(escapeHtml(dateStr)));
        break;
      case 'ticket_number':
        parts.push(wrap(ticketId));
        break;
      case 'client':
        parts.push(wrap('Cliente: —'));
        break;
      case 'product_list': {
        const pl = slot.productList;
        if (!pl) break;
        const headers: { label: string; right: boolean }[] = [];
        if (pl.showColumnDesc) headers.push({ label: 'Descripción', right: false });
        if (pl.showColumnCant) headers.push({ label: 'Cant', right: true });
        if (pl.showColumnUnidad) headers.push({ label: 'Unidad', right: false });
        if (pl.showColumnPrecio) headers.push({ label: 'Precio', right: true });
        if (pl.showColumnSubtotal) headers.push({ label: 'Subtotal', right: true });
        const descClass = 'col-desc';
        const numClass = 'col-num';
        let table = `<table class="ticket-table" style="border-collapse:collapse;font-size:${pl.fontSize}px;line-height:1.4;"><thead><tr>`;
        headers.forEach((h) => {
          const cls = h.right ? numClass : descClass;
          table += `<th class="${cls}" style="text-align:${h.right ? 'right' : 'left'};">${escapeHtml(h.label)}</th>`;
        });
        table += '</tr></thead><tbody>';
        for (const item of quotation.items) {
          const brand = (item as QuotationItem & { brand_name?: string }).brand_name || item.brandName;
          const desc = pl.showBrandInDesc && brand ? `${item.nombre} (${brand})` : item.nombre;
          const unidad = item.unidad || '—';
          table += '<tr><td class="' + descClass + '" style="text-align:left;">';
          if (pl.showColumnDesc) table += escapeHtml(desc);
          table += '</td>';
          if (pl.showColumnCant) table += `<td class="${numClass}" style="text-align:right">${item.cantidad}</td>`;
          if (pl.showColumnUnidad) table += `<td class="${descClass}" style="text-align:left;">${escapeHtml(unidad)}</td>`;
          if (pl.showColumnPrecio) table += `<td class="${numClass}" style="text-align:right">$${item.precio.toFixed(2)}</td>`;
          if (pl.showColumnSubtotal) table += `<td class="${numClass}" style="text-align:right">$${(item.precio * item.cantidad).toFixed(2)}</td>`;
          table += '</tr>';
        }
        table += '</tbody></table>';
        parts.push(`<div style="margin-top:${marginTop}px;margin-bottom:${marginBottom}px;">${table}</div>`);
        break;
      }
      case 'subtotal':
        parts.push(wrap(`Subtotal: $${subtotal.toFixed(2)}`));
        break;
      case 'taxes':
        parts.push(wrap('Impuestos: $0.00'));
        break;
      case 'total':
        parts.push(wrap(`TOTAL: $${total.toFixed(2)}`));
        break;
      case 'dashed_line':
        parts.push(dashedLineHtml);
        break;
      case 'transaction_header':
        parts.push(
          `<div style="display:flex;justify-content:space-between;align-items:center;font-size:${fontSize}px;${bold}margin-top:${marginTop}px;margin-bottom:${marginBottom}px;">` +
            `<span>${escapeHtml(ticketId)}</span><span>${escapeHtml(timeStr + ' ' + shortDateStr)}</span></div>`
        );
        break;
      case 'summary_line':
        parts.push(
          `<div style="display:flex;justify-content:space-between;align-items:center;font-size:${fontSize}px;margin-top:${marginTop}px;margin-bottom:${marginBottom}px;">` +
            `<span>${itemsCount} ${itemsCount === 1 ? 'artículo' : 'artículos'}</span>` +
            `<span><strong>TOTAL: $${total.toFixed(2)}</strong></span></div>`
        );
        break;
      case 'payment_line':
        parts.push(
          `<div style="display:flex;justify-content:space-between;align-items:center;font-size:${fontSize}px;margin-top:${marginTop}px;margin-bottom:${marginBottom}px;">` +
            `<span>Pago en efectivo:</span><span>$${total.toFixed(2)}</span></div>`
        );
        break;
      case 'custom_field':
        parts.push(wrap(escapeHtml(slot.customLabel || 'Campo') + ': —'));
        break;
      case 'final_message':
        parts.push(wrap(escapeHtml(slot.finalMessageText || '¡GRACIAS POR SU COMPRA!')));
        break;
      case 'separator':
        parts.push(`<div style="height:${(slot.separatorLines ?? 1) * 10}px;"></div>`);
        break;
      default:
        break;
    }
  }

  const bodyContent = parts.join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=${w}mm">
  <title>Ticket de venta</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Courier New', Courier, monospace;
      font-size: 12px;
      width: ${w}mm;
      max-width: ${w}mm;
      padding: 2mm 1.5mm 3mm 1.5mm;
      color: #000;
      background: #fff;
      line-height: 1.45;
    }
    .ticket { width: 100%; }
    .ticket > div { margin-bottom: 1px; }
    .ticket-table { width: 100%; }
    .ticket-table .col-desc { word-break: break-word; max-width: 100%; }
    .ticket-table .col-num { white-space: nowrap; text-align: right; }
    .ticket-table th, .ticket-table td { padding: 4px 3px; vertical-align: top; line-height: 1.4; }
    .ticket-table th { font-weight: bold; border-bottom: 1px solid #000; }
    .ticket-table tbody tr { border-bottom: 1px dotted #ccc; }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .ticket { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="ticket">${bodyContent}</div>
</body>
</html>`;
}

/**
 * Abre el diálogo de impresión con el ticket de la cotización actual.
 * Usa la configuración guardada en el constructor de ticket (modo administrador).
 */
export function printSaleTicket(quotation: Quotation): void {
  if (!quotation.items?.length) {
    console.warn('No hay ítems en la cotización para imprimir.');
    return;
  }

  const config = getTicketDesignConfig();
  const html = buildTicketHTML(quotation, config);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('style', 'position:absolute;width:0;height:0;border:0;visibility:hidden;');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    alert('No se pudo crear el área de impresión. Prueba permitir ventanas emergentes.');
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const win = iframe.contentWindow;
  if (!win) {
    document.body.removeChild(iframe);
    return;
  }

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      win.focus();
      win.print();
    } catch (e) {
      console.error('Error al imprimir:', e);
      alert('No se pudo abrir el diálogo de impresión.');
    }
    setTimeout(() => {
      if (iframe.parentNode) document.body.removeChild(iframe);
    }, 500);
  };

  setTimeout(triggerPrint, 150);
}
