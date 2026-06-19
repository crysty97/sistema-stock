import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Spinner, EmptyState } from '../components/ui/UIComponents';
import Pagination from '../components/ui/Pagination';
import { Plus, Search, FileText } from 'lucide-react';

const ITEMS_PER_PAGE = 15;

export default function MovementsList() {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => { loadMovements(); }, []);

  const loadMovements = async () => {
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const res = await api.get('/movements/', { params });
      setMovements(res.data.items);
    } catch (err) { console.error(err); } finally {
      setLoading(false);
    }
  };

  const filtered = movements.filter(m => {
    const matchSearch = !search || m.product?.name?.toLowerCase().includes(search.toLowerCase());
    const matchType = !typeFilter || m.type === typeFilter;
    return matchSearch && matchType;
  });

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedMovements = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Movimientos ({movements.length})</h2>
        <Link to="/movimientos/nuevo" className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-green-700 transition-colors">
          <Plus size={18} /> Nuevo Movimiento
        </Link>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="flex items-center gap-2 flex-1">
            <Search size={18} className="text-gray-400" />
            <input type="text" placeholder="Buscar por producto..." value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              className="flex-1 outline-none text-sm bg-transparent dark:text-gray-200" />
          </div>
          <select value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none bg-white dark:bg-gray-700 dark:text-gray-300">
            <option value="">Todos los tipos</option>
            <option value="entrada">Entradas</option>
            <option value="salida">Salidas</option>
            <option value="transferencia">Transferencias</option>
          </select>
          <input type="date" value={startDate} onChange={e => { setStartDate(e.target.value); setPage(1); }}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none bg-white dark:bg-gray-700 dark:text-gray-300" placeholder="Fecha inicio" />
          <input type="date" value={endDate} onChange={e => { setEndDate(e.target.value); setPage(1); }}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none bg-white dark:bg-gray-700 dark:text-gray-300" placeholder="Fecha fin" />
          <button onClick={() => { setSearch(''); setTypeFilter(''); setStartDate(''); setEndDate(''); setPage(1); }}
            className="px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg border border-gray-300 dark:border-gray-600">
            Limpiar filtros
          </button>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={FileText} title={movements.length === 0 ? "No hay movimientos" : "No se encontraron movimientos"} description={movements.length === 0 ? "Registra tu primer movimiento de stock" : "No se encontraron movimientos con estos filtros"} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Fecha</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Producto</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Tipo</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Cantidad</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Usuario</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">Notas</th>
                </tr>
              </thead>
              <tbody>
                {paginatedMovements.map(movement => (
                  <tr key={movement.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{new Date(movement.date).toLocaleString('es-ES')}</td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-800 dark:text-gray-200">{movement.product?.name || '-'}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        movement.type === 'entrada' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                        movement.type === 'transferencia' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                        'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                      }`}>
                        {movement.type === 'entrada' ? 'Entrada' : movement.type === 'transferencia' ? 'Transferencia' : 'Salida'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">{movement.quantity}</td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">{movement.user?.username || '-'}</td>
                    <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">{movement.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} totalItems={filtered.length} itemsPerPage={ITEMS_PER_PAGE} />
          </div>
        )}
      </div>
    </div>
  );
}
