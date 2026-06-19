import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { Spinner, showSuccess, showError } from '../components/ui/UIComponents';
import { ArrowDownCircle, ArrowUpCircle, ArrowLeftRight } from 'lucide-react';

export default function MovementForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    product_id: searchParams.get('product_id') || '',
    type: searchParams.get('type') || 'entrada',
    quantity: '',
    notes: '',
    warehouse_id: '',
    target_warehouse_id: ''
  });

  useEffect(() => {
    Promise.all([
      api.get('/products/'),
      api.get('/warehouses/')
    ]).then(([prodRes, whRes]) => {
      setProducts(prodRes.data.items);
      setWarehouses(whRes.data.items);
      setLoading(false);
    }).catch(() => {
      showError('Error al cargar datos');
      setLoading(false);
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...formData,
        quantity: parseInt(formData.quantity),
        product_id: parseInt(formData.product_id)
      };
      if (payload.warehouse_id) payload.warehouse_id = parseInt(payload.warehouse_id);
      if (payload.target_warehouse_id) payload.target_warehouse_id = parseInt(payload.target_warehouse_id);
      await api.post('/movements/', payload);
      showSuccess('Movimiento registrado');
      navigate('/movimientos');
    } catch (err) {
      showError(err.response?.data?.detail || 'Error al registrar movimiento');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  const selectedProduct = products.find(p => p.id === parseInt(formData.product_id));

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-6">Nuevo Movimiento</h2>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Producto *</label>
            <select value={formData.product_id} onChange={e => setFormData({...formData, product_id: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-300" required>
              <option value="">Seleccionar producto</option>
              {products.map(p => (
                <option key={p.id} value={p.id}>{p.name} (Stock: {p.current_stock})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tipo de Movimiento *</label>
            <div className="grid grid-cols-3 gap-3">
              <button type="button" onClick={() => setFormData({...formData, type: 'entrada'})}
                className={`p-4 rounded-lg border-2 flex flex-col items-center gap-2 transition-colors ${
                  formData.type === 'entrada'
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                    : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 dark:text-gray-400'
                }`}>
                <ArrowDownCircle size={24} />
                <span className="font-medium">Entrada</span>
              </button>
              <button type="button" onClick={() => setFormData({...formData, type: 'salida'})}
                className={`p-4 rounded-lg border-2 flex flex-col items-center gap-2 transition-colors ${
                  formData.type === 'salida'
                    ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400'
                    : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 dark:text-gray-400'
                }`}>
                <ArrowUpCircle size={24} />
                <span className="font-medium">Salida</span>
              </button>
              <button type="button" onClick={() => setFormData({...formData, type: 'transferencia'})}
                className={`p-4 rounded-lg border-2 flex flex-col items-center gap-2 transition-colors ${
                  formData.type === 'transferencia'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                    : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 dark:text-gray-400'
                }`}>
                <ArrowLeftRight size={24} />
                <span className="font-medium">Transferencia</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Almacen</label>
            <select value={formData.warehouse_id} onChange={e => setFormData({...formData, warehouse_id: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-300">
              <option value="">Sin almacen especifico</option>
              {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>

          {formData.type === 'transferencia' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Almacen Destino *</label>
              <select value={formData.target_warehouse_id} onChange={e => setFormData({...formData, target_warehouse_id: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-300" required>
                <option value="">Seleccionar destino...</option>
                {warehouses.filter(w => String(w.id) !== String(formData.warehouse_id)).map(w => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
          )}

          {selectedProduct && (
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-sm">
              <span className="text-gray-500 dark:text-gray-400">Stock actual: </span>
              <span className="font-medium text-gray-800 dark:text-gray-200">{selectedProduct.current_stock}</span>
              {formData.type === 'salida' && parseInt(formData.quantity) > selectedProduct.current_stock && (
                <span className="text-red-600 dark:text-red-400 ml-2">(Insuficiente!)</span>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cantidad *</label>
            <input type="number" min="1" value={formData.quantity}
              onChange={e => setFormData({...formData, quantity: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-200" required />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notas (opcional)</label>
            <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-200" rows="3"
              placeholder="Ej: Recepcion de proveedor, venta a cliente..." />
          </div>

          <div className="flex gap-3 mt-6">
            <button type="button" onClick={() => navigate('/movimientos')}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors dark:text-gray-300">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors">
              {saving ? 'Guardando...' : 'Registrar Movimiento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
