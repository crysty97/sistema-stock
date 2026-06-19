import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Search, Package, FolderOpen, Truck, X } from 'lucide-react';

export default function GlobalSearch({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ products: [], suppliers: [], categories: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults({ products: [], suppliers: [], categories: [] });
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({ products: [], suppliers: [], categories: [] });
      return;
    }
    const timer = setTimeout(() => search(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const search = async (q) => {
    setLoading(true);
    try {
      const [prodRes, suppRes, catRes] = await Promise.all([
        api.get('/products/', { params: { search: q, limit: 5 } }).catch(() => ({ data: { items: [] } })),
        api.get('/suppliers/', { params: { search: q } }).catch(() => ({ data: { items: [] } })),
        api.get('/products/categories/').catch(() => ({ data: [] })),
      ]);
      const catFiltered = (catRes.data || []).filter(c => c.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5);
      setResults({
        products: prodRes.data.items || [],
        suppliers: suppRes.data.items || [],
        categories: catFiltered,
      });
    } catch (err) { console.error(err); } finally {
      setLoading(false);
    }
  };

  const navigateTo = (type, item) => {
    onClose();
    if (type === 'product') navigate(`/productos/${item.id}/editar`);
    else if (type === 'supplier') navigate('/proveedores');
    else if (type === 'category') navigate('/categorias');
  };

  const hasResults = results.products.length || results.suppliers.length || results.categories.length;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-[70] pt-[15vh] p-4" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-xl w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 p-4 border-b border-gray-200 dark:border-gray-700">
          <Search size={20} className="text-gray-400" />
          <input ref={inputRef} type="text" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Buscar productos, proveedores, categorías..." className="flex-1 bg-transparent outline-none text-sm dark:text-gray-100" />
          <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            <X size={18} className="text-gray-400" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {loading && <p className="text-center text-sm text-gray-400 py-4">Buscando...</p>}
          {!loading && !hasResults && query.trim() && (
            <p className="text-center text-sm text-gray-400 py-4">No hay resultados para "{query}"</p>
          )}
          {!loading && !query.trim() && (
            <p className="text-center text-sm text-gray-400 py-4">Escribe para buscar...</p>
          )}
          {results.products.length > 0 && (
            <div className="mb-2">
              <p className="text-xs font-medium text-gray-400 dark:text-gray-500 px-3 py-1 uppercase">Productos</p>
              {results.products.map(p => (
                <button key={p.id} onClick={() => navigateTo('product', p)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-left">
                  <Package size={16} className="text-blue-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{p.name}</p>
                    <p className="text-xs text-gray-400">{p.sku}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {results.suppliers.length > 0 && (
            <div className="mb-2">
              <p className="text-xs font-medium text-gray-400 dark:text-gray-500 px-3 py-1 uppercase">Proveedores</p>
              {results.suppliers.map(s => (
                <button key={s.id} onClick={() => navigateTo('supplier', s)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-left">
                  <Truck size={16} className="text-green-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{s.name}</p>
                    {s.email && <p className="text-xs text-gray-400">{s.email}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
          {results.categories.length > 0 && (
            <div className="mb-2">
              <p className="text-xs font-medium text-gray-400 dark:text-gray-500 px-3 py-1 uppercase">Categorías</p>
              {results.categories.map(c => (
                <button key={c.id} onClick={() => navigateTo('category', c)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-left">
                  <FolderOpen size={16} className="text-purple-500" />
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{c.name}</p>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-2 flex justify-between text-xs text-gray-400">
          <span><kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-[10px]">↑↓</kbd> navegar</span>
          <span><kbd className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-[10px]">Esc</kbd> cerrar</span>
        </div>
      </div>
    </div>
  );
}
