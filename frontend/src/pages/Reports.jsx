import { useState, useEffect } from 'react';
import api from '../services/api';
import { Spinner, EmptyState } from '../components/ui/UIComponents';
import { AlertTriangle, Package, TrendingDown, FileDown, FileText, Download } from 'lucide-react';

export default function Reports() {
  const [lowStock, setLowStock] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/reports/low-stock'),
      api.get('/reports/dashboard'),
    ]).then(([lowRes, sumRes]) => {
      setLowStock(lowRes.data);
      setSummary(sumRes.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  const exportCSV = () => {
    const headers = ['SKU', 'Nombre', 'Stock Actual', 'Stock Minimo'];
    const rows = lowStock.map(p => [p.sku, p.name, p.current_stock, p.min_stock]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stock_bajo.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadCSV = async (endpoint, filename) => {
    setDownloading(filename);
    try {
      const res = await api.get(`/reports/${endpoint}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Error al descargar CSV.');
    } finally {
      setDownloading('');
    }
  };

  const downloadPDF = async (endpoint, filename) => {
    setDownloading(filename);
    try {
      const res = await api.get(`/reports/${endpoint}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Error al descargar PDF. Verifique que reportlab este instalado.');
    } finally {
      setDownloading('');
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Reportes</h2>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-5 text-center">
            <Package className="mx-auto text-blue-500 mb-2" size={28} />
            <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{summary.total_products}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Productos Totales</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-5 text-center">
            <TrendingDown className="mx-auto text-green-500 mb-2" size={28} />
            <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{summary.total_stock}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Unidades en Stock</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-5 text-center">
            <AlertTriangle className="mx-auto text-amber-500 mb-2" size={28} />
            <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{summary.low_stock_count}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Stock Bajo</p>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 dark:text-gray-200">
            <FileDown className="text-blue-500" size={20} /> Exportar Reportes PDF
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button onClick={() => downloadPDF('inventory/pdf', 'reporte_inventario.pdf')} disabled={downloading === 'reporte_inventario.pdf'}
            className="flex items-center gap-2 px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 transition-colors disabled:opacity-50">
            <FileText size={18} className="text-red-500" />
            <div className="text-left">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Inventario</p>
              <p className="text-xs text-gray-400">Todos los productos</p>
            </div>
          </button>
          <button onClick={() => downloadPDF('movements/pdf', 'reporte_movimientos.pdf')} disabled={downloading === 'reporte_movimientos.pdf'}
            className="flex items-center gap-2 px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 transition-colors disabled:opacity-50">
            <FileText size={18} className="text-red-500" />
            <div className="text-left">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Movimientos</p>
              <p className="text-xs text-gray-400">Historial de entradas/salidas</p>
            </div>
          </button>
          <button onClick={() => downloadPDF('low-stock/pdf', 'reporte_stock_bajo.pdf')} disabled={downloading === 'reporte_stock_bajo.pdf'}
            className="flex items-center gap-2 px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 transition-colors disabled:opacity-50">
            <FileText size={18} className="text-red-500" />
            <div className="text-left">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Stock Bajo</p>
              <p className="text-xs text-gray-400">Productos por debajo del minimo</p>
            </div>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 dark:text-gray-200">
            <Download className="text-green-500" size={20} /> Exportar CSV
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button onClick={() => downloadCSV('inventory/csv', 'reporte_inventario.csv')} disabled={downloading === 'reporte_inventario.csv'}
            className="flex items-center gap-2 px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 hover:border-green-300 transition-colors disabled:opacity-50">
            <Download size={18} className="text-green-500" />
            <div className="text-left">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Inventario CSV</p>
              <p className="text-xs text-gray-400">Todos los productos</p>
            </div>
          </button>
          <button onClick={() => downloadCSV('movements/csv', 'reporte_movimientos.csv')} disabled={downloading === 'reporte_movimientos.csv'}
            className="flex items-center gap-2 px-4 py-3 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 hover:border-green-300 transition-colors disabled:opacity-50">
            <Download size={18} className="text-green-500" />
            <div className="text-left">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Movimientos CSV</p>
              <p className="text-xs text-gray-400">Historial de entradas/salidas</p>
            </div>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 dark:text-gray-200">
            <AlertTriangle className="text-amber-500" size={20} /> Productos con Stock Bajo
          </h3>
          {lowStock.length > 0 && (
            <button onClick={exportCSV}
              className="text-sm px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors dark:text-gray-300">
              Exportar CSV
            </button>
          )}
        </div>
        {lowStock.length === 0 ? (
          <EmptyState icon={AlertTriangle} title="Sin alertas" description="Todos los productos tienen stock suficiente" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">SKU</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Nombre</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Stock Actual</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Stock Minimo</th>
                </tr>
              </thead>
              <tbody>
                {lowStock.map(p => (
                  <tr key={p.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="py-3 px-4 text-sm font-mono dark:text-gray-400">{p.sku}</td>
                    <td className="py-3 px-4 text-sm font-medium dark:text-gray-200">{p.name}</td>
                    <td className="py-3 px-4 text-sm">
                      <span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-full font-medium">{p.current_stock}</span>
                    </td>
                    <td className="py-3 px-4 text-sm dark:text-gray-400">{p.min_stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
