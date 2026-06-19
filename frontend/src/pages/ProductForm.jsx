import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { Spinner, showSuccess, showError } from '../components/ui/UIComponents';
import { Package, Scan, X, Image as ImageIcon } from 'lucide-react';
import BarcodeScanner from '../components/ui/BarcodeScanner';

export default function ProductForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formData, setFormData] = useState({
    sku: searchParams.get('sku') || '', name: '', description: '', category_id: '', supplier_id: '',
    price: '', min_stock: '10', current_stock: '0', image_url: ''
  });

  useEffect(() => {
    loadCategories();
    loadSuppliers();
    if (isEdit) loadProduct();
  }, [id]);

  const handleScan = (code) => {
    setFormData(prev => ({ ...prev, sku: code }));
    setShowScanner(false);
  };

  const loadCategories = async () => {
    try {
      const res = await api.get('/products/categories/');
      setCategories(res.data);
    } catch (err) { console.error(err); }
  };

  const loadSuppliers = async () => {
    try {
      const res = await api.get('/suppliers/');
      setSuppliers(res.data.items);
    } catch (err) { console.error(err); }
  };

  const loadProduct = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/products/${id}`);
      const p = res.data;
      setFormData({
        sku: p.sku, name: p.name, description: p.description || '',
        category_id: p.category_id || '', supplier_id: p.supplier_id || '',
        price: p.price, min_stock: p.min_stock, current_stock: p.current_stock,
        image_url: p.image_url || ''
      });
      if (p.image_url) setImagePreview(p.image_url);
    } catch {
      showError('Producto no encontrado');
      navigate('/productos');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      showError('Tipo de archivo no permitido. Use JPG, PNG, WebP o GIF');
      return;
    }

    setImagePreview(URL.createObjectURL(file));

    if (!isEdit) {
      setFormData(prev => ({ ...prev, _imageFile: file }));
      return;
    }

    setUploadingImage(true);
    try {
      const formDataImg = new FormData();
      formDataImg.append('file', file);
      const res = await api.post(`/products/${id}/image`, formDataImg, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setFormData(prev => ({ ...prev, image_url: res.data.image_url }));
      showSuccess('Imagen subida');
    } catch (err) {
      showError('Error al subir imagen');
      setImagePreview(null);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveImage = async () => {
    if (isEdit && formData.image_url) {
      try {
        await api.delete(`/products/${id}/image`);
      } catch (err) { console.error(err); }
    }
    setImagePreview(null);
    setFormData(prev => ({ ...prev, image_url: '', _imageFile: null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        sku: formData.sku || undefined,
        name: formData.name,
        description: formData.description || null,
        price: parseFloat(formData.price) || 0,
        min_stock: parseInt(formData.min_stock) || 10,
        current_stock: parseInt(formData.current_stock) || 0,
        category_id: formData.category_id ? parseInt(formData.category_id) : null,
        supplier_id: formData.supplier_id ? parseInt(formData.supplier_id) : null,
      };

      let productId;
      if (isEdit) {
        const res = await api.patch(`/products/${id}`, data);
        productId = id;
        showSuccess('Producto actualizado');
      } else {
        const res = await api.post('/products/', data);
        productId = res.data.id;
        showSuccess('Producto creado');
      }

      if (formData._imageFile && productId) {
        const formDataImg = new FormData();
        formDataImg.append('file', formData._imageFile);
        try {
          await api.post(`/products/${productId}/image`, formDataImg, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
        } catch (err) { console.error(err); }
      }

      navigate('/productos');
    } catch (err) {
      showError(err.response?.data?.detail || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-6">
        {isEdit ? 'Editar Producto' : 'Nuevo Producto'}
      </h2>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Imagen del producto</label>
            <div className="flex items-center gap-4">
              {imagePreview ? (
                <div className="relative">
                  <img src={imagePreview} alt="Preview" className="w-24 h-24 object-cover rounded-lg border border-gray-200 dark:border-gray-600" />
                  <button type="button" onClick={handleRemoveImage}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600">
                    <X size={12} />
                  </button>
                  {uploadingImage && (
                    <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                      <Spinner />
                    </div>
                  )}
                </div>
              ) : (
                <label className="w-24 h-24 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 transition-colors">
                  <ImageIcon size={24} className="text-gray-400" />
                  <span className="text-xs text-gray-400 mt-1">Subir</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              )}
              <p className="text-xs text-gray-400">JPG, PNG, WebP o GIF. Max 5MB.</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              SKU {isEdit ? '' : '(opcional)'}
            </label>
            {isEdit ? (
              <input type="text" value={formData.sku}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 outline-none dark:text-gray-300" disabled />
            ) : (
              <div className="flex gap-2">
                <input type="text" value={formData.sku}
                  onChange={e => setFormData({...formData, sku: e.target.value})}
                  placeholder="Ej: PROD-0001 (se genera si esta vacio)"
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
                <button type="button" onClick={() => setShowScanner(true)}
                  className="px-3 py-2 bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center gap-1 text-sm dark:text-gray-300">
                  <Scan size={16} /> Escanear
                </button>
              </div>
            )}
            {!isEdit && <p className="text-xs text-gray-400 mt-1">Si lo dejas vacio se asignara automaticamente</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre *</label>
            <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-200" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripcion</label>
            <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-200" rows="3" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoria</label>
              <select value={formData.category_id} onChange={e => setFormData({...formData, category_id: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-300">
                <option value="">Sin categoria</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Proveedor</label>
              <select value={formData.supplier_id} onChange={e => setFormData({...formData, supplier_id: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-300">
                <option value="">Sin proveedor</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Precio ($)</label>
              <input type="number" step="0.01" min="0" value={formData.price}
                onChange={e => setFormData({...formData, price: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Stock Minimo</label>
              <input type="number" min="0" value={formData.min_stock}
                onChange={e => setFormData({...formData, min_stock: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
            </div>
          </div>
          {isEdit && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Stock Actual</label>
              <input type="number" min="0" value={formData.current_stock}
                onChange={e => setFormData({...formData, current_stock: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-gray-700 dark:text-gray-200" />
            </div>
          )}
          <div className="flex gap-3 mt-6">
            <button type="button" onClick={() => navigate('/productos')}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors dark:text-gray-300">
              Cancelar
            </button>
            <button type="submit" disabled={saving || uploadingImage}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
              <Package size={18} />
              {saving ? 'Guardando...' : isEdit ? 'Actualizar' : 'Crear Producto'}
            </button>
          </div>
        </form>
      </div>

      {showScanner && (
        <BarcodeScanner onScan={handleScan} onClose={() => setShowScanner(false)} title="Escanear codigo del producto" />
      )}
    </div>
  );
}
