import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Spinner, EmptyState, ConfirmDialog, showSuccess, showError } from '../components/ui/UIComponents';
import Pagination from '../components/ui/Pagination';
import { Plus, Search, Edit, Trash2, Package, QrCode, Printer, X, Image as ImageIcon, Upload, Layers } from 'lucide-react';
import PrintLabel from '../components/ui/PrintLabel';

const ITEMS_PER_PAGE = 15;

export default function ProductsList() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);
  const [qrProduct, setQrProduct] = useState(null);
  const [qrUrl, setQrUrl] = useState('');
  const [imgModal, setImgModal] = useState(null);
  const [page, setPage] = useState(1);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [labelProduct, setLabelProduct] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [productsRes, categoriesRes, suppliersRes] = await Promise.all([
        api.get('/products/'),
        api.get('/products/categories/'),
        api.get('/suppliers/'),
      ]);
      setProducts(productsRes.data.items);
      setCategories(categoriesRes.data);
      setSuppliers(suppliersRes.data.items);
    } catch {
      showError('Error al cargar productos');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/products/${deleteId}`);
      setProducts(products.filter(p => p.id !== deleteId));
      showSuccess('Producto eliminado');
    } catch (err) {
      showError(err.response?.data?.detail || 'Error al eliminar');
    } finally {
      setDeleteId(null);
    }
  };

  const showQR = async (product) => {
    setQrProduct(product);
    try {
      const res = await api.get(`/products/${product.id}/qr`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      setQrUrl(url);
    } catch {
      showError('Error al generar QR');
    }
  };

  const closeQR = () => {
    if (qrUrl) URL.revokeObjectURL(qrUrl);
    setQrProduct(null);
    setQrUrl('');
  };

  const printQR = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>QR - ${qrProduct.sku}</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 20px; }
            img { max-width: 200px; }
            h2 { margin: 10px 0 5px; font-size: 16px; }
            p { margin: 2px 0; font-size: 12px; color: #666; }
          </style>
        </head>
        <body>
          <img src="${qrUrl}" />
          <h2>${qrProduct.name}</h2>
          <p>SKU: ${qrProduct.sku}</p>
          <p>Precio: $${Number(qrProduct.price).toFixed(2)}</p>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const downloadQR = () => {
    const a = document.createElement('a');
    a.href = qrUrl;
    a.download = `QR_${qrProduct.sku}.png`;
    a.click();
  };

  const handleImportCSV = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImporting(true);
    setImportResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/products/import-csv', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setImportResult(res.data);
      showSuccess(`Importados: ${res.data.imported} productos`);
      loadData();
    } catch (err) {
      showError(err.response?.data?.detail || 'Error al importar CSV');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const showLabel = async (product) => {
    try {
      const res = await api.get(`/products/${product.id}/qr`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      setLabelProduct({ ...product, _qrUrl: url });
    } catch {
      setLabelProduct({ ...product, _qrUrl: '' });
    }
  };

  const closeLabel = () => {
    if (labelProduct?._qrUrl) URL.revokeObjectURL(labelProduct._qrUrl);
    setLabelProduct(null);
  };

  const filtered = products.filter(p => {
    const matchSearch = !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !categoryFilter || p.category_id === parseInt(categoryFilter);
    return matchSearch && matchCategory;
  });

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedProducts = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Productos ({products.length})</h2>
        <div className="flex gap-2">
          <input ref={fileInputRef} type="file" accept=".csv" onChange={handleImportCSV} className="hidden" id="csv-import" />
          <button onClick={() => fileInputRef.current?.click()} disabled={importing}
            className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors text-sm">
            <Upload size={16} /> {importing ? 'Importando...' : 'Importar CSV'}
          </button>
          <Link to="/productos/nuevo" className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors">
            <Plus size={18} /> Nuevo Producto
          </Link>
        </div>
      </div>

      {importResult && (
        <div className={`rounded-xl p-4 ${importResult.errors?.length ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800' : 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'}`}>
          <p className="text-sm font-medium">
            Importados: <span className="font-bold">{importResult.imported}</span>
            {importResult.errors?.length > 0 && (
              <span className="ml-2 text-amber-700 dark:text-amber-400">Errores: {importResult.errors.length}</span>
            )}
          </p>
          {importResult.errors?.length > 0 && (
            <ul className="mt-2 text-xs text-amber-600 dark:text-amber-400 space-y-1">
              {importResult.errors.slice(0, 5).map((err, i) => <li key={i}>{err}</li>)}
            </ul>
          )}
          <button onClick={() => setImportResult(null)} className="text-xs text-gray-500 mt-2 hover:underline">Cerrar</button>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="flex items-center gap-2 flex-1">
            <Search size={18} className="text-gray-400" />
            <input type="text" placeholder="Buscar por nombre o SKU..." value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="flex-1 outline-none text-sm bg-transparent dark:text-gray-200" />
          </div>
          <select value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none bg-white dark:bg-gray-700 dark:text-gray-300">
            <option value="">Todas las categorías</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={Package} title="No hay productos" description="Crea tu primer producto para comenzar" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Imagen</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">SKU</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Nombre</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Categoría</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Proveedor</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Precio</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Stock</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Mínimo</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map(product => (
                  <tr key={product.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="py-3 px-4">
                      {product.image_url ? (
                        <button onClick={() => setImgModal(product)} className="w-10 h-10 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600 hover:border-blue-400 transition-colors">
                          <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                        </button>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                          <ImageIcon size={16} className="text-gray-400" />
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm font-mono text-gray-600 dark:text-gray-400">{product.sku}</td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-800 dark:text-gray-200">{product.name}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{product.category?.name || '-'}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{product.supplier?.name || '-'}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">${Number(product.price).toFixed(2)}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        product.current_stock <= product.min_stock
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      }`}>
                        {product.current_stock}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{product.min_stock}</td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <Link to={`/productos/${product.id}/variantes`}
                        className="text-indigo-600 hover:text-indigo-800 p-1 inline-block" title="Variantes">
                        <Layers size={16} />
                      </Link>
                      <button onClick={() => showQR(product)}
                        className="text-purple-600 hover:text-purple-800 p-1" title="Ver QR">
                        <QrCode size={16} />
                      </button>
                      <button onClick={() => showLabel(product)}
                        className="text-blue-600 hover:text-blue-800 p-1" title="Imprimir etiqueta">
                        <Printer size={16} />
                      </button>
                      <Link to={`/productos/${product.id}/editar`}
                        className="text-blue-600 hover:text-blue-800 p-1 inline-block"><Edit size={16} /></Link>
                      <button onClick={() => setDeleteId(product.id)}
                        className="text-red-600 hover:text-red-800 p-1"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={filtered.length} itemsPerPage={ITEMS_PER_PAGE} />
          </div>
        )}
      </div>

      {qrProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={closeQR}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold dark:text-gray-100">Código QR</h3>
              <button onClick={closeQR} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X size={20} /></button>
            </div>
            <div className="text-center">
              {qrUrl ? (
                <img src={qrUrl} alt={`QR ${qrProduct.sku}`} className="mx-auto mb-4" />
              ) : (
                <div className="py-12"><Spinner /></div>
              )}
              <h4 className="font-medium text-gray-800 dark:text-gray-200">{qrProduct.name}</h4>
              <p className="text-sm text-gray-500 dark:text-gray-400">SKU: {qrProduct.sku}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Precio: ${Number(qrProduct.price).toFixed(2)}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Stock: {qrProduct.current_stock}</p>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={downloadQR}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2">
                <Package size={16} /> Descargar
              </button>
              <button onClick={printQR}
                className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center justify-center gap-2">
                <Printer size={16} /> Imprimir
              </button>
            </div>
          </div>
        </div>
      )}

      {imgModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={() => setImgModal(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-lg" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold dark:text-gray-100">{imgModal.name}</h3>
              <button onClick={() => setImgModal(null)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"><X size={20} /></button>
            </div>
            <img src={imgModal.image_url} alt={imgModal.name} className="w-full rounded-lg" />
          </div>
        </div>
      )}

      {labelProduct && (
        <PrintLabel
          product={labelProduct}
          qrUrl={labelProduct._qrUrl}
          onClose={closeLabel}
        />
      )}

      <ConfirmDialog isOpen={!!deleteId} title="Eliminar producto"
        message="¿Estás seguro? Esta acción no se puede deshacer."
        onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
