import { useState, useEffect } from 'react';
import api from '../services/api';
import { Spinner, EmptyState, ConfirmDialog, showSuccess, showError } from '../components/ui/UIComponents';
import Pagination from '../components/ui/Pagination';
import { Plus, Edit, Trash2, Warehouse as WarehouseIcon, X, Package } from 'lucide-react';

const ITEMS_PER_PAGE = 15;

export default function Warehouses() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editWh, setEditWh] = useState(null);
  const [formData, setFormData] = useState({ name: '', address: '' });
  const [stockWarehouse, setStockWarehouse] = useState(null);
  const [warehouseStock, setWarehouseStock] = useState([]);
  const [stockLoading, setStockLoading] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => { loadWarehouses(); }, []);

  const loadWarehouses = async () => {
    try {
      const res = await api.get('/warehouses/');
      setWarehouses(res.data.items);
    } catch { showError('Error al cargar almacenes'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editWh) {
        await api.patch(`/warehouses/${editWh.id}`, formData);
        showSuccess('Almacen actualizado');
      } else {
        await api.post('/warehouses/', formData);
        showSuccess('Almacen creado');
      }
      setShowForm(false);
      setEditWh(null);
      setFormData({ name: '', address: '' });
      loadWarehouses();
    } catch (err) { showError(err.response?.data?.detail || 'Error al guardar'); }
  };

  const handleEdit = (wh) => {
    setEditWh(wh);
    setFormData({ name: wh.name, address: wh.address || '' });
    setShowForm(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/warehouses/${deleteId}`);
      setWarehouses(warehouses.filter(w => w.id !== deleteId));
      showSuccess('Almacen eliminado');
    } catch (err) { showError(err.response?.data?.detail || 'Error al eliminar'); }
    finally { setDeleteId(null); }
  };

  const viewStock = async (wh) => {
    setStockWarehouse(wh);
    setStockLoading(true);
    try {
      const res = await api.get('/reports/warehouse-stock', { params: { warehouse_id: wh.id } });
      setWarehouseStock(res.data);
    } catch {
      showError('Error al cargar stock del almacen');
      setWarehouseStock([]);
    } finally {
      setStockLoading(false);
    }
  };

  if (loading) return <Spinner />;

  const totalPages = Math.ceil(warehouses.length / ITEMS_PER_PAGE);
  const paginatedWarehouses = warehouses.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Almacenes ({warehouses.length})</h2>
        <button onClick={() => { setEditWh(null); setFormData({ name: '', address: '' }); setShowForm(true); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors">
          <Plus size={18} /> Nuevo Almacen
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        {warehouses.length === 0 ? (
          <EmptyState icon={WarehouseIcon} title="No hay almacenes" description="Crea tu primer almacen" />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedWarehouses.map(wh => (
                <div key={wh.id} className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 hover:border-blue-300 transition-colors">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-800 dark:text-gray-200">{wh.name}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{wh.address || 'Sin direccion'}</p>
                      <span className={`inline-block mt-2 text-xs px-2 py-1 rounded-full ${wh.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}`}>
                        {wh.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => viewStock(wh)} className="text-green-600 hover:text-green-800 p-1" title="Ver stock"><Package size={16} /></button>
                      <button onClick={() => handleEdit(wh)} className="text-blue-600 hover:text-blue-800 p-1"><Edit size={16} /></button>
                      <button onClick={() => setDeleteId(wh.id)} className="text-red-600 hover:text-red-800 p-1"><Trash2 size={16} /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={warehouses.length} itemsPerPage={ITEMS_PER_PAGE} />
          </>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold dark:text-gray-100">{editWh ? 'Editar Almacen' : 'Nuevo Almacen'}</h3>
              <button onClick={() => setShowForm(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre *</label>
                <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Direccion</label>
                <input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-gray-300">Cancelar</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editWh ? 'Actualizar' : 'Crear'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {stockWarehouse && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={() => setStockWarehouse(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold dark:text-gray-100">Stock en {stockWarehouse.name}</h3>
              <button onClick={() => setStockWarehouse(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X size={20} /></button>
            </div>
            {stockLoading ? (
              <Spinner />
            ) : warehouseStock.length === 0 ? (
              <EmptyState icon={Package} title="Sin stock" description="No hay productos en este almacen" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">SKU</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Producto</th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {warehouseStock.map(item => (
                      <tr key={item.id || item.product_id} className="border-b border-gray-100 dark:border-gray-700">
                        <td className="py-3 px-4 text-sm font-mono text-gray-600 dark:text-gray-400">{item.sku}</td>
                        <td className="py-3 px-4 text-sm font-medium text-gray-800 dark:text-gray-200">{item.name}</td>
                        <td className="py-3 px-4 text-sm text-right font-medium dark:text-gray-300">{item.quantity ?? item.stock ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={!!deleteId} title="Eliminar almacen" message="Estas seguro?" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
