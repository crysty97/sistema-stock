import { useRef } from 'react';
import { Printer } from 'lucide-react';

export default function PrintLabel({ product, qrUrl, onClose }) {
  const printRef = useRef(null);

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Etiqueta - ${product.sku}</title>
          <style>
            @page { size: 100mm 50mm; margin: 3mm; }
            body { margin: 0; padding: 0; font-family: Arial, sans-serif; }
            .label { width: 94mm; height: 44mm; display: flex; gap: 3mm; padding: 2mm; }
            .label img { width: 38mm; height: 38mm; object-fit: contain; }
            .info { flex: 1; display: flex; flex-direction: column; justify-content: center; min-width: 0; }
            .info h2 { font-size: 11px; margin: 0 0 2mm; font-weight: bold; word-break: break-word; }
            .info p { font-size: 9px; margin: 1mm 0; color: #555; }
            .info .price { font-size: 14px; font-weight: bold; color: #000; margin-top: 2mm; }
            .info .sku { font-size: 8px; color: #888; font-family: monospace; }
          </style>
        </head>
        <body>
          <div class="label">
            ${qrUrl ? `<img src="${qrUrl}" />` : ''}
            <div class="info">
              <h2>${product.name}</h2>
              <p class="sku">SKU: ${product.sku}</p>
              ${product.category ? `<p>${product.category?.name || product.category}</p>` : ''}
              <p class="price">$${Number(product.price).toFixed(2)}</p>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
      printWindow.close();
    };
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold dark:text-gray-100">Imprimir Etiqueta</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-500">X</button>
        </div>
        <div className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 mb-4 bg-gray-50 dark:bg-gray-900">
          <div ref={printRef} className="print-label flex gap-3 items-center" style={{ width: '100mm', height: '50mm', padding: '4mm' }}>
            {qrUrl && <img src={qrUrl} alt={`QR ${product.sku}`} style={{ width: '38mm', height: '38mm', objectFit: 'contain' }} />}
            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-bold text-gray-800 dark:text-gray-100 truncate">{product.name}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">SKU: {product.sku}</p>
              {product.category && <p className="text-xs text-gray-500 dark:text-gray-400">{product.category?.name || product.category}</p>}
              <p className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-1">${Number(product.price).toFixed(2)}</p>
            </div>
          </div>
        </div>
        <p className="text-xs text-gray-400 mb-4">Vista previa de etiqueta 100mm x 50mm</p>
        <div className="flex gap-3">
          <button onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-gray-300">
            Cancelar
          </button>
          <button onClick={handlePrint}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2">
            <Printer size={16} /> Imprimir
          </button>
        </div>
      </div>
    </div>
  );
}
