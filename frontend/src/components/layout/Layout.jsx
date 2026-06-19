import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Package, Plus, FileText, LogOut, Home, Menu, X, BarChart3, Users, FolderOpen, Settings as SettingsIcon, Scan, Truck, Warehouse, ShoppingCart, Search, Sun, Moon
} from 'lucide-react';
import Dashboard from '../../pages/Dashboard';
import ProductsList from '../../pages/ProductsList';
import ProductForm from '../../pages/ProductForm';
import Categories from '../../pages/Categories';
import MovementsList from '../../pages/MovementsList';
import MovementForm from '../../pages/MovementForm';
import Reports from '../../pages/Reports';
import UsersList from '../../pages/UsersList';
import Settings from '../../pages/Settings';
import ScanPage from '../../pages/ScanPage';
import Suppliers from '../../pages/Suppliers';
import Warehouses from '../../pages/Warehouses';
import PurchaseOrders from '../../pages/PurchaseOrders';
import ProductVariants from '../../pages/ProductVariants';
import GlobalSearch from '../ui/GlobalSearch';

export default function Layout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const menuItems = [
    { path: '/', icon: Home, label: 'Dashboard' },
    { path: '/escanear', icon: Scan, label: 'Escanear Código' },
    { path: '/productos', icon: Package, label: 'Productos' },
    { path: '/productos/nuevo', icon: Plus, label: 'Nuevo Producto' },
    { path: '/categorias', icon: FolderOpen, label: 'Categorías' },
    { path: '/proveedores', icon: Truck, label: 'Proveedores' },
    { path: '/almacenes', icon: Warehouse, label: 'Almacenes' },
    { path: '/ordenes-compra', icon: ShoppingCart, label: 'Órdenes de Compra' },
    { path: '/movimientos', icon: FileText, label: 'Movimientos' },
    { path: '/movimientos/nuevo', icon: Plus, label: 'Nuevo Movimiento' },
    { path: '/reportes', icon: BarChart3, label: 'Reportes' },
  ];

  if (user?.role === 'admin') {
    menuItems.push({ path: '/usuarios', icon: Users, label: 'Usuarios' });
  }

  menuItems.push({ path: '/configuracion', icon: SettingsIcon, label: 'Configuración' });

  const handleLogout = () => {
    logout();
  };

  const childRoutes = ['/productos', '/movimientos'];

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    if (childRoutes.includes(path)) {
      return location.pathname === path || location.pathname.startsWith(path + '/');
    }
    return location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link to="/" className="flex items-center gap-2">
            <Package className="text-blue-600" size={24} />
            <span className="font-bold text-gray-800 dark:text-gray-100">Stock Control</span>
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setSearchOpen(true)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-600 dark:text-gray-400 hidden sm:flex items-center gap-2 text-sm"
            title="Buscar (Ctrl+K)">
            <Search size={18} />
          </button>
          <button onClick={() => setSearchOpen(true)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-600 dark:text-gray-400 sm:hidden"
            title="Buscar">
            <Search size={18} />
          </button>
          <button onClick={() => setDarkMode(!darkMode)}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-600 dark:text-gray-400"
            title={darkMode ? 'Modo claro' : 'Modo oscuro'}>
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <span className="text-sm text-gray-600 dark:text-gray-400 hidden sm:block">{user?.full_name || user?.username}</span>
          <span className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded-full">{user?.role}</span>
          <button onClick={handleLogout} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-600 dark:text-gray-400" title="Cerrar sesión">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <div className="flex">
        {sidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}
        <aside className={`fixed lg:sticky top-[57px] left-0 h-[calc(100vh-57px)] bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 w-64 z-50 transition-transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
          <nav className="p-4 space-y-1">
            {menuItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive(item.path)
                    ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-medium'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <item.icon size={18} />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        </aside>
        <main className="flex-1 p-6 min-w-0 bg-gray-50 dark:bg-gray-900">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/escanear" element={<ScanPage />} />
            <Route path="/productos" element={<ProductsList />} />
            <Route path="/productos/nuevo" element={<ProductForm />} />
            <Route path="/productos/:id/editar" element={<ProductForm />} />
            <Route path="/productos/:productId/variantes" element={<ProductVariants />} />
            <Route path="/categorias" element={<Categories />} />
            <Route path="/proveedores" element={<Suppliers />} />
            <Route path="/almacenes" element={<Warehouses />} />
            <Route path="/ordenes-compra" element={<PurchaseOrders />} />
            <Route path="/movimientos" element={<MovementsList />} />
            <Route path="/movimientos/nuevo" element={<MovementForm />} />
            <Route path="/reportes" element={<Reports />} />
            <Route path="/usuarios" element={<UsersList />} />
            <Route path="/configuracion" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>

      <GlobalSearch isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
