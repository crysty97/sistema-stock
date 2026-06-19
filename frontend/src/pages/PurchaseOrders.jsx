import { useState, useEffect } from 'react';
import api from '../services/api';
import { Spinner, EmptyState, showSuccess, showError } from '../components/ui/UIComponents';
import Pagination from '../components/ui/Pagination';
import { Plus, Search, ShoppingCart, Check, X, Eye, Truck } from 'lucide-react';

const ITEMS_PER_PAGE = 15;

const STATUS_COLORS = {
  pendiente: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  parcial: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  recibido: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  cancelado: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

export default function PurchaseOrders() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [viewOrder, setViewOrder] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
  const [formData, setFormData] = useState({ supplier_id: '', expected_date: '', notes: '', items: [{ product_id: '', quantity: '', unit_price: '' }] });
  const [page, setPage] = useState(1);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [ordersRes, suppliersRes, productsRes] = await Promise.all([
        api.get('/purchase-orders/'),
        api.get('/suppliers/'),
        api.get('/products/'),
      ]);
      setOrders(ordersRes.data.items);
      setSuppliers(suppliersRes.data.items);
      setProducts(productsRes.data.items);
    } catch { showError('Error al cargar datos'); }
    finally { setLoading(false); }
  };

  const addItem = () => setFormData(prev => ({ ...prev, items: [...prev.items, { product_id: '', quantity: '', unit_price: '' }] }));
  const removeItem = (idx) => setFormData(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));
  const updateItem = (idx, field, value) => {
    const items = [...formData.items];
    items[idx] = { ...items[idx], [field]: value };
    setFormData(prev => ({ ...prev, items }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.supplier_id) { showError('Selecciona un proveedor'); return; }
    const validItems = formData.items.filter(i => i.product_id && i.quantity > 0);
    if (validItems.length === 0) { showError('Agrega al menos un producto'); return; }
    try {
      await api.post('/purchase-orders/', {
        supplier_id: parseInt(formData.supplier_id),
        expected_date: formData.expected_date || null,
        notes: formData.notes || null,
        items: validItems.map(i => ({ product_id: parseInt(i.product_id), quantity: parseInt(i.quantity), unit_price: parseFloat(i.unit_price) || 0 })),
      });
      showSuccess('Orden de compra creada');
      setShowForm(false);
      setFormData({ supplier_id: '', expected_date: '', notes: '', items: [{ product_id: '', quantity: '', unit_price: '' }] });
      loadData();
    } catch (err) { showError(err.response?.data?.detail || 'Error al crear orden'); }
  };

  const handleReceive = async (id) => {
    try {
      await api.post(`/purchase-orders/${id}/receive`);
      showSuccess('Orden recibida y stock actualizado');
      loadData();
    } catch (err) { showError(err.response?.data?.detail || 'Error al recibir'); }
  };

  const handleCancel = async (id) => {
    try {
      await api.post(`/purchase-orders/${id}/cancel`);
      showSuccess('Orden cancelada');
      loadData();
    } catch (err) { showError(err.response?.data?.detail || 'Error al cancelar'); }
  };

  const filtered = orders.filter(o => !filterStatus || o.status === filterStatus);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedOrders = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Ordenes de Compra ({orders.length})</h2>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors">
          <Plus size={18} /> Nueva Orden
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <Search size={18} className="text-gray-400" />
          <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none bg-white dark:bg-gray-700 dark:text-gray-300">
            <option value="">Todos los estados</option>
            <option value="pendiente">Pendiente</option>
            <option value="parcial">Parcial</option>
            <option value="recibido">Recibido</option>
            <option value="cancelado">Cancelado</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={ShoppingCart} title="No hay ordenes" description="Crea tu primera orden de compra" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">#</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Proveedor</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Total</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Estado</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Fecha Esperada</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginatedOrders.map(order => (
                  <tr key={order.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="py-3 px-4 text-sm font-mono text-gray-600 dark:text-gray-400">#{order.id}</td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-800 dark:text-gray-200">{order.supplier_name || '-'}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">${Number(order.total).toFixed(2)}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${STATUS_COLORS[order.status] || ''}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{order.expected_date ? new Date(order.expected_date).toLocaleDateString() : '-'}</td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <button onClick={() => setViewOrder(order)} className="text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 p-1" title="Ver detalles"><Eye size={16} /></button>
                      {order.status === 'pendiente' && (
                        <>
                          <button onClick={() => handleReceive(order.id)} className="text-green-600 hover:text-green-800 p-1" title="Recibir"><Check size={16} /></button>
                          <button onClick={() => handleCancel(order.id)} className="text-red-600 hover:text-red-800 p-1" title="Cancelar"><X size={16} /></button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={filtered.length} itemsPerPage={ITEMS_PER_PAGE} />
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold dark:text-gray-100">Nueva Orden de Compra</h3>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Proveedor *</label>
                  <select value={formData.supplier_id} onChange={e => setFormData({...formData, supplier_id: e.target.value})} required
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-gray-700 dark:text-gray-300">
                    <option value="">Seleccionar...</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha Esperada</label>
                  <input type="date" value={formData.expected_date} onChange={e => setFormData({...formData, expected_date: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-gray-700 dark:text-gray-300" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notas</label>
                <textarea value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} rows="2"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Productos</label>
                  <button type="button" onClick={addItem} className="text-blue-600 text-sm hover:underline flex items-center gap-1"><Plus size={14} /> Agregar</button>
                </div>
                <div className="space-y-2">
                  {formData.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <select value={item.product_id} onChange={e => updateItem(idx, 'product_id', e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none bg-white dark:bg-gray-700 dark:text-gray-300">
                        <option value="">Producto...</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
                      </select>
                      <input type="number" min="1" placeholder="Cant." value={item.quantity} onChange={e => updateItem(idx, 'quantity', e.target.value)}
                        className="w-20 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
                      <input type="number" min="0" step="0.01" placeholder="Precio" value={item.unit_price} onChange={e => updateItem(idx, 'unit_price', e.target.value)}
                        className="w-24 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
                      {formData.items.length > 1 && (
                        <button type="button" onClick={() => removeItem(idx)} className="text-red-500 hover:text-red-700 p-1"><X size={16} /></button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-gray-300">Cancelar</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"><Truck size={16} /> Crear Orden</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={() => setViewOrder(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold dark:text-gray-100">Orden #{viewOrder.id}</h3>
              <button onClick={() => setViewOrder(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X size={20} /></button>
            </div>
            <div className="space-y-3 dark:text-gray-300">
              <p><strong>Proveedor:</strong> {viewOrder.supplier_name}</p>
              <p><strong>Estado:</strong> <span className={`px-2 py-1 text-xs rounded-full ${STATUS_COLORS[viewOrder.status]}`}>{viewOrder.status}</span></p>
              <p><strong>Total:</strong> ${Number(viewOrder.total).toFixed(2)}</p>
              <p><strong>Notas:</strong> {viewOrder.notes || '-'}</p>
              <div>
                <strong>Productos:</strong>
                <table className="w-full mt-2 text-sm">
                  <thead><tr className="border-b dark:border-gray-700"><th className="text-left py-1">Producto</th><th className="text-right py-1">Cant.</th><th className="text-right py-1">Precio</th><th className="text-right py-1">Subtotal</th></tr></thead>
                  <tbody>
                    {viewOrder.items.map(item => (
                      <tr key={item.id} className="border-b border-gray-100 dark:border-gray-700">
                        <td className="py-1">{item.product_name} ({item.product_sku})</td>
                        <td className="text-right py-1">{item.quantity}</td>
                        <td className="text-right py-1">${Number(item.unit_price).toFixed(2)}</td>
                        <td className="text-right py-1">${(item.quantity * item.unit_price).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
