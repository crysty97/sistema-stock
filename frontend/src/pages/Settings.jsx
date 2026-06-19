import { useState, useEffect } from 'react';
import api from '../services/api';
import { Spinner, showSuccess, showError } from '../components/ui/UIComponents';
import { Settings as SettingsIcon, Save, Bell, Package, Building2, Mail } from 'lucide-react';

const SETTING_GROUPS = [
  {
    title: 'Alertas',
    icon: Bell,
    description: 'Configuracion de alertas y notificaciones',
    settings: [
      { key: 'low_stock_alert_enabled', label: 'Mostrar alertas de stock bajo', type: 'toggle' },
      { key: 'low_stock_threshold', label: 'Umbral de stock bajo global', type: 'number', hint: 'Productos con stock igual o menor se marcaran como bajo', suffix: 'unidades' },
    ]
  },
  {
    title: 'Productos',
    icon: Package,
    description: 'Configuracion por defecto para productos nuevos',
    settings: [
      { key: 'default_min_stock', label: 'Stock minimo por defecto', type: 'number', hint: 'Valor asignado al crear productos nuevos', suffix: 'unidades' },
      { key: 'auto_generate_sku', label: 'Generar SKU automaticamente', type: 'toggle' },
      { key: 'sku_prefix', label: 'Prefijo para SKU auto-generado', type: 'text', hint: 'Ej: PROD, ART, etc.' },
    ]
  },
  {
    title: 'General',
    icon: Building2,
    description: 'Configuracion general del sistema',
    settings: [
      { key: 'company_name', label: 'Nombre de la empresa', type: 'text', hint: 'Aparecera en reportes y etiquetas' },
      { key: 'currency_symbol', label: 'Simbolo de moneda', type: 'text', hint: 'Ej: $, €, S/', maxLength: 5 },
      { key: 'show_stock_column', label: 'Mostrar columna de stock en tablas', type: 'toggle' },
    ]
  },
  {
    title: 'Email - Alertas por correo',
    icon: Mail,
    description: 'Configurar envio de alertas de stock bajo por email',
    settings: [
      { key: 'email_alerts_enabled', label: 'Enviar alertas por email', type: 'toggle' },
      { key: 'smtp_host', label: 'Servidor SMTP', type: 'text', hint: 'Ej: smtp.gmail.com' },
      { key: 'smtp_port', label: 'Puerto SMTP', type: 'number', hint: 'Ej: 587' },
      { key: 'smtp_user', label: 'Usuario SMTP (correo)', type: 'text', hint: 'Ej: tu@gmail.com' },
      { key: 'smtp_password', label: 'Contrasena SMTP', type: 'password', hint: 'Contrasena de aplicacion si usas Gmail' },
      { key: 'email_recipients', label: 'Correos destinatarios', type: 'text', hint: 'Separados por coma: email1@ej.com, email2@ej.com' },
    ]
  },
];

export default function Settings() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await api.get('/settings/');
      const map = {};
      res.data.forEach(s => { map[s.key] = s.value; });
      setSettings(map);
    } catch {
      showError('Error al cargar configuracion');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updates = Object.entries(settings).map(([key, value]) => ({ key, value: String(value) }));
      await api.put('/settings/', updates);
      showSuccess('Configuracion guardada');
    } catch (err) {
      showError(err.response?.data?.detail || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SettingsIcon className="text-gray-600 dark:text-gray-400" size={24} />
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Configuracion</h2>
        </div>
        <button onClick={handleSave} disabled={saving}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 disabled:opacity-50 transition-colors">
          <Save size={18} />
          {saving ? 'Guardando...' : 'Guardar'}
        </button>
      </div>

      {SETTING_GROUPS.map((group) => (
        <div key={group.title} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center gap-3">
            <group.icon className="text-blue-600" size={20} />
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-gray-200">{group.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{group.description}</p>
            </div>
          </div>
          <div className="divide-y divide-gray-50 dark:divide-gray-700">
            {group.settings.map((item) => (
              <div key={item.key} className="px-6 py-4 flex items-center justify-between gap-4">
                <div className="flex-1">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{item.label}</label>
                  {item.hint && <p className="text-xs text-gray-400 mt-0.5">{item.hint}</p>}
                </div>
                {item.type === 'toggle' ? (
                  <button onClick={() => handleChange(item.key, settings[item.key] === 'true' ? 'false' : 'true')}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      settings[item.key] === 'true' ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
                    }`}>
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform shadow ${
                      settings[item.key] === 'true' ? 'translate-x-5' : ''
                    }`} />
                  </button>
                ) : item.type === 'password' ? (
                  <input type="password" value={settings[item.key] || ''}
                    onChange={e => handleChange(item.key, e.target.value)}
                    className="w-64 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-200" />
                ) : item.type === 'number' ? (
                  <div className="flex items-center gap-2">
                    <input type="number" min="0" value={settings[item.key] || ''}
                      onChange={e => handleChange(item.key, e.target.value)}
                      className="w-24 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-200" />
                    {item.suffix && <span className="text-sm text-gray-500 dark:text-gray-400">{item.suffix}</span>}
                  </div>
                ) : (
                  <input type="text" value={settings[item.key] || ''}
                    onChange={e => handleChange(item.key, e.target.value)}
                    maxLength={item.maxLength || 200}
                    className="w-64 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 dark:text-gray-200" />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
