import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Spinner, EmptyState, ConfirmDialog, showSuccess, showError } from '../components/ui/UIComponents';
import { ArrowLeft, Plus, Edit, Trash2, Package, X } from 'lucide-react';

export default function ProductVariants() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingVariant, setEditingVariant] = useState(null);
  const [form, setForm] = useState({ sku: '', name: '', price: '', current_stock: '0', attributes: '' });
  const [attrPairs, setAttrPairs] = useState([{ key: '', value: '' }]);

  useEffect(() => {
    loadData();
  }, [productId]);

  const loadData = async () => {
    try {
      const [productRes, variantsRes] = await Promise.all([
        api.get(`/products/${productId}`),
        api.get(`/products/${productId}/variants`),
      ]);
      setProduct(productRes.data);
      setVariants(variantsRes.data.items);
    } catch {
      showError('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingVariant(null);
    setForm({ sku: '', name: '', price: '', current_stock: '0', attributes: '' });
    setAttrPairs([{ key: '', value: '' }]);
    setShowModal(true);
  };

  const openEdit = (v) => {
    setEditingVariant(v);
    let parsed = [{ key: '', value: '' }];
    if (v.attributes) {
      try {
        const obj = JSON.parse(v.attributes);
        parsed = Object.entries(obj).map(([key, value]) => ({ key, value: String(value) }));
        if (parsed.length === 0) parsed = [{ key: '', value: '' }];
      } catch (err) { console.error(err); }
    }
    setAttrPairs(parsed);
    setForm({ sku: v.sku, name: v.name || '', price: v.price || '', current_stock: String(v.current_stock || 0), attributes: v.attributes || '' });
    setShowModal(true);
  };

  const handleAttrChange = (index, field, val) => {
    const updated = [...attrPairs];
    updated[index][field] = val;
    setAttrPairs(updated);
  };

  const addAttrRow = () => setAttrPairs([...attrPairs, { key: '', value: '' }]);
  const removeAttrRow = (index) => setAttrPairs(attrPairs.filter((_, i) => i !== index));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const attrs = attrPairs.filter(a => a.key.trim());
    const attrsObj = {};
    attrs.forEach(a => { attrsObj[a.key.trim()] = a.value; });
    const attrsJson = Object.keys(attrsObj).length > 0 ? JSON.stringify(attrsObj) : null;

    const data = {
      sku: form.sku,
      name: form.name || null,
      price: parseFloat(form.price) || 0,
      current_stock: parseInt(form.current_stock) || 0,
      attributes: attrsJson,
    };

    try {
      if (editingVariant) {
        await api.patch(`/variants/${editingVariant.id}`, data);
        showSuccess('Variante actualizada');
      } else {
        await api.post(`/products/${productId}/variants`, data);
        showSuccess('Variante creada');
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      showError(err.response?.data?.detail || 'Error al guardar');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/variants/${deleteId}`);
      setVariants(variants.filter(v => v.id !== deleteId));
      showSuccess('Variante eliminada');
    } catch (err) {
      showError(err.response?.data?.detail || 'Error al eliminar');
    } finally {
      setDeleteId(null);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/productos')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
          <ArrowLeft size={20} className="dark:text-gray-300" />
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Variantes</h2>
          {product && <p className="text-sm text-gray-500 dark:text-gray-400">{product.name} ({product.sku})</p>}
        </div>
        <button onClick={openCreate} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors">
          <Plus size={18} /> Nueva Variante
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        {variants.length === 0 ? (
          <EmptyState icon={Package} title="No hay variantes" description="Crea una variante para comenzar" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">SKU</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Nombre</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Atributos</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Precio</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Stock</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {variants.map(v => {
                  let attrDisplay = '-';
                  if (v.attributes) {
                    try {
                      const obj = JSON.parse(v.attributes);
                      attrDisplay = Object.entries(obj).map(([k, val]) => `${k}: ${val}`).join(', ');
                    } catch (err) { console.error(err); attrDisplay = v.attributes; }
                  }
                  return (
                    <tr key={v.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="py-3 px-4 text-sm font-mono text-gray-600 dark:text-gray-400">{v.sku}</td>
                      <td className="py-3 px-4 text-sm font-medium text-gray-800 dark:text-gray-200">{v.name || '-'}</td>
                      <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{attrDisplay}</td>
                      <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">${Number(v.price).toFixed(2)}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">
                          {v.current_stock}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1">
                        <button onClick={() => openEdit(v)} className="text-blue-600 hover:text-blue-800 p-1"><Edit size={16} /></button>
                        <button onClick={() => setDeleteId(v.id)} className="text-red-600 hover:text-red-800 p-1"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold dark:text-gray-100">{editingVariant ? 'Editar Variante' : 'Nueva Variante'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X size={20} className="dark:text-gray-300" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">SKU *</label>
                <input type="text" value={form.sku} onChange={e => setForm({...form, sku: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-200" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre</label>
                <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                  placeholder="Ej: Rojo - Talla M"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Precio</label>
                  <input type="number" step="0.01" min="0" value={form.price}
                    onChange={e => setForm({...form, price: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Stock</label>
                  <input type="number" min="0" value={form.current_stock}
                    onChange={e => setForm({...form, current_stock: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Atributos</label>
                {attrPairs.map((pair, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input type="text" placeholder="Clave" value={pair.key}
                      onChange={e => handleAttrChange(i, 'key', e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm bg-white dark:bg-gray-700 dark:text-gray-200" />
                    <input type="text" placeholder="Valor" value={pair.value}
                      onChange={e => handleAttrChange(i, 'value', e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm bg-white dark:bg-gray-700 dark:text-gray-200" />
                    {attrPairs.length > 1 && (
                      <button type="button" onClick={() => removeAttrRow(i)} className="p-2 text-red-500 hover:text-red-700"><X size={16} /></button>
                    )}
                  </div>
                ))}
                <button type="button" onClick={addAttrRow} className="text-sm text-blue-600 hover:text-blue-800">+ Agregar atributo</button>
              </div>
              <div className="flex gap-3 mt-4">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors dark:text-gray-300">
                  Cancelar
                </button>
                <button type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  {editingVariant ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={!!deleteId} title="Eliminar variante"
        message="¿Estás seguro? Esta acción no se puede deshacer."
        onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
