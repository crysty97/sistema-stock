import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Spinner } from '../components/ui/UIComponents';
import { Package, AlertTriangle, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid } from 'recharts';

const COLORS = ['#2563EB', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444', '#EC4899', '#06B6D4', '#84CC16'];

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [topProducts, setTopProducts] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [movementsTrend, setMovementsTrend] = useState([]);
  const [currencySymbol, setCurrencySymbol] = useState('$');

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api.get('/reports/dashboard', { signal: controller.signal }),
      api.get('/alerts/low-stock', { signal: controller.signal }),
      api.get('/reports/inventory', { signal: controller.signal }),
      api.get('/movements/', { signal: controller.signal }),
      api.get('/settings/', { signal: controller.signal }),
    ]).then(([summaryRes, lowStockRes, inventoryRes, movementsRes, settingsRes]) => {
      setSummary(summaryRes.data);
      setLowStock(lowStockRes.data);
      if (settingsRes.data?.currency_symbol) setCurrencySymbol(settingsRes.data.currency_symbol);

      const inventory = inventoryRes.data?.items || inventoryRes.data;
      if (Array.isArray(inventory) && inventory.length > 0) {
        const sorted = [...inventory].sort((a, b) => (b.current_stock || 0) - (a.current_stock || 0));
        setTopProducts(sorted.slice(0, 5).map(p => ({ name: p.name?.length > 20 ? p.name.slice(0, 20) + '...' : p.name, stock: p.current_stock || 0 })));

        const catMap = {};
        inventory.forEach(p => {
          const cat = p.category?.name || 'Sin categoría';
          catMap[cat] = (catMap[cat] || 0) + 1;
        });
        setCategoryData(Object.entries(catMap).map(([name, value]) => ({ name, value })));
      }

      const movements = movementsRes.data?.items || [];
      if (movements.length > 0) {
        const now = new Date();
        const days = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now);
          d.setDate(d.getDate() - i);
          const key = d.toISOString().slice(0, 10);
          const label = d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
          const dayMovements = movements.filter(m => m.date && m.date.slice(0, 10) === key);
          days.push({
            date: label,
            entradas: dayMovements.filter(m => m.type === 'entrada').length,
            salidas: dayMovements.filter(m => m.type === 'salida').length,
          });
        }
        setMovementsTrend(days);
      }
    }).catch(() => {}).finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (loading) return <Spinner />;
  if (!summary) return <div className="text-center py-12 text-gray-500 dark:text-gray-400">Error al cargar datos</div>;

  const cards = [
    { label: 'Productos', value: summary.total_products, icon: Package, color: 'blue' },
    { label: 'Stock Total', value: summary.total_stock, icon: TrendingUp, color: 'green' },
    { label: 'Movimientos', value: summary.total_movements, icon: TrendingDown, color: 'purple' },
    { label: 'Valor Inventario', value: `${currencySymbol}${summary.inventory_value.toFixed(2)}`, icon: DollarSign, color: 'amber' },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Dashboard</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{card.label}</p>
                <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{card.value}</p>
              </div>
              <div className={`p-3 rounded-lg bg-${card.color}-50 dark:bg-${card.color}-900/30`}>
                <card.icon className={`text-${card.color}-600 dark:text-${card.color}-400`} size={24} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {lowStock.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="text-amber-600 dark:text-amber-400" size={20} />
            <h3 className="font-semibold text-amber-800 dark:text-amber-300">Alertas de Stock Bajo ({lowStock.length})</h3>
          </div>
          <div className="grid gap-2">
            {lowStock.map(product => (
              <div key={product.id} className="flex justify-between items-center text-sm bg-white/50 dark:bg-black/20 rounded-lg px-3 py-2">
                <span className="text-gray-700 dark:text-gray-300">{product.name} <span className="text-gray-400 dark:text-gray-500">({product.sku})</span></span>
                <span className="font-medium text-red-600 dark:text-red-400">{product.current_stock} / {product.min_stock}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Top 5 Productos por Stock</h3>
          {topProducts.length === 0 ? (
            <p className="text-center text-gray-400 dark:text-gray-500 py-8 text-sm">No hay datos</p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={topProducts} layout="vertical" margin={{ left: 10, right: 20 }}>
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="stock" fill="#2563EB" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Distribución por Categoría</h3>
          {categoryData.length === 0 ? (
            <p className="text-center text-gray-400 dark:text-gray-500 py-8 text-sm">No hay datos</p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                  {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-5">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Tendencia de Movimientos (Últimos 7 días)</h3>
        {movementsTrend.length === 0 ? (
          <p className="text-center text-gray-400 dark:text-gray-500 py-8 text-sm">No hay datos</p>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={movementsTrend} margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="entradas" stroke="#10B981" strokeWidth={2} name="Entradas" />
              <Line type="monotone" dataKey="salidas" stroke="#EF4444" strokeWidth={2} name="Salidas" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="flex gap-3">
        <Link to="/productos/nuevo" className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors">
          <Package size={18} /> Nuevo Producto
        </Link>
        <Link to="/movimientos/nuevo" className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-green-700 transition-colors">
          <TrendingUp size={18} /> Nuevo Movimiento
        </Link>
      </div>
    </div>
  );
}
