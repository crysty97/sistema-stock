import { useState, useEffect } from 'react';
import api from '../services/api';
import { Spinner, EmptyState, ConfirmDialog, showSuccess, showError } from '../components/ui/UIComponents';
import Pagination from '../components/ui/Pagination';
import { Plus, Edit, Trash2, FolderOpen } from 'lucide-react';

const ITEMS_PER_PAGE = 20;

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [page, setPage] = useState(1);

  useEffect(() => { loadCategories(); }, []);

  const loadCategories = async () => {
    try {
      const res = await api.get('/products/categories/');
      setCategories(res.data);
    } catch {
      showError('Error al cargar categorias');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/products/categories/${editing.id}`, formData);
        showSuccess('Categoria actualizada');
      } else {
        await api.post('/products/categories/', formData);
        showSuccess('Categoria creada');
      }
      setShowModal(false);
      setEditing(null);
      setFormData({ name: '', description: '' });
      loadCategories();
    } catch (err) {
      showError(err.response?.data?.detail || 'Error al guardar');
    }
  };

  const handleEdit = (cat) => {
    setEditing(cat);
    setFormData({ name: cat.name, description: cat.description || '' });
    setShowModal(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/products/categories/${deleteId}`);
      setCategories(categories.filter(c => c.id !== deleteId));
      showSuccess('Categoria eliminada');
    } catch (err) {
      showError(err.response?.data?.detail || 'Error al eliminar');
    } finally {
      setDeleteId(null);
    }
  };

  const totalPages = Math.ceil(categories.length / ITEMS_PER_PAGE);
  const paginatedCategories = categories.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Categorias ({categories.length})</h2>
        <button onClick={() => { setEditing(null); setFormData({ name: '', description: '' }); setShowModal(true); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors">
          <Plus size={18} /> Nueva Categoria
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        {categories.length === 0 ? (
          <EmptyState icon={FolderOpen} title="No hay categorias" description="Crea una categoria para organizar tus productos" />
        ) : (
          <>
          <div className="grid gap-3">
            {paginatedCategories.map(cat => (
              <div key={cat.id} className="flex items-center justify-between p-4 border border-gray-100 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <div>
                  <h3 className="font-medium text-gray-800 dark:text-gray-200">{cat.name}</h3>
                  {cat.description && <p className="text-sm text-gray-500 dark:text-gray-400">{cat.description}</p>}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleEdit(cat)} className="text-blue-600 hover:text-blue-800 p-1"><Edit size={16} /></button>
                  <button onClick={() => setDeleteId(cat.id)} className="text-red-600 hover:text-red-800 p-1"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
          <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={categories.length} itemsPerPage={ITEMS_PER_PAGE} />
          </>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-4 dark:text-gray-100">{editing ? 'Editar Categoria' : 'Nueva Categoria'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre *</label>
                <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-200" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripcion</label>
                <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-200" rows="2" />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-gray-300">Cancelar</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">{editing ? 'Actualizar' : 'Crear'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={!!deleteId} title="Eliminar categoria"
        message="Estas seguro? Esta accion no se puede deshacer."
        onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
