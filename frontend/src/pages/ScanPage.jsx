import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import BarcodeScanner from '../components/ui/BarcodeScanner';
import { Spinner, showSuccess, showError } from '../components/ui/UIComponents';
import { Scan, Package, ArrowDownCircle, ArrowUpCircle, Search } from 'lucide-react';

export default function ScanPage() {
  const navigate = useNavigate();
  const [showScanner, setShowScanner] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [manualCode, setManualCode] = useState('');

  const handleScan = async (code) => {
    setLoading(true);
    setResult(null);
    try {
      const res = await api.get(`/products/?search=${encodeURIComponent(code)}`);
      if (res.data.items.length > 0) {
        setResult({ found: true, products: res.data.items, scannedCode: code });
      } else {
        setResult({ found: false, scannedCode: code });
      }
    } catch {
      showError('Error al buscar producto');
    } finally {
      setLoading(false);
      setShowScanner(false);
    }
  };

  const handleManualSearch = async () => {
    if (!manualCode.trim()) return;
    await handleScan(manualCode.trim());
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Scan className="text-blue-600" size={24} />
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Escanear Código</h2>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        <button onClick={() => setShowScanner(true)}
          className="w-full bg-blue-600 text-white py-4 rounded-lg flex items-center justify-center gap-3 hover:bg-blue-700 transition-colors text-lg">
          <Scan size={24} /> Abrir escáner
        </button>

        <div className="mt-4 flex gap-2">
          <input type="text" value={manualCode} onChange={e => setManualCode(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleManualSearch()}
            placeholder="O ingresa el código manualmente..."
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-200" />
          <button onClick={handleManualSearch}
            className="px-4 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
            <Search size={18} className="dark:text-gray-300" />
          </button>
        </div>
      </div>

      {loading && <Spinner />}

      {result && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
            Código escaneado: <span className="font-mono font-medium text-gray-800 dark:text-gray-200">{result.scannedCode}</span>
          </p>

          {result.found ? (
            <div className="space-y-3">
              <p className="text-green-600 dark:text-green-400 font-medium">Producto encontrado</p>
              {result.products.map(product => (
                <div key={product.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-gray-800 dark:text-gray-200">{product.name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">SKU: {product.sku}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Precio: ${Number(product.price).toFixed(2)}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Stock: {product.current_stock}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => navigate(`/movimientos/nuevo?product_id=${product.id}&type=entrada`)}
                      className="flex-1 px-3 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg flex items-center justify-center gap-1 text-sm hover:bg-green-200 dark:hover:bg-green-900/50">
                      <ArrowDownCircle size={16} /> Entrada
                    </button>
                    <button onClick={() => navigate(`/movimientos/nuevo?product_id=${product.id}&type=salida`)}
                      className="flex-1 px-3 py-2 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 rounded-lg flex items-center justify-center gap-1 text-sm hover:bg-orange-200 dark:hover:bg-orange-900/50">
                      <ArrowUpCircle size={16} /> Salida
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4">
              <Package className="mx-auto text-gray-400 dark:text-gray-500 mb-2" size={40} />
              <p className="text-gray-600 dark:text-gray-400 mb-3">Producto no encontrado</p>
              <button onClick={() => navigate(`/productos/nuevo?sku=${result.scannedCode}`)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                Crear producto con este código
              </button>
            </div>
          )}
        </div>
      )}

      {showScanner && (
        <BarcodeScanner onScan={handleScan} onClose={() => setShowScanner(false)} />
      )}
    </div>
  );
}
