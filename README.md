# Stock Control - Sistema de Inventario v2.0

Aplicación web y móvil para control de stock de almacén con autenticación, productos, movimientos, reportes, escaneo de códigos de barras, proveedores, almacenes, órdenes de compra/venta, variantes, kits, lotes, modo oscuro y configuración avanzada.

---

## Requisitos Previos

- [Python 3.11+](https://www.python.org/)
- [Node.js 18+](https://nodejs.org/)
- [Docker](https://www.docker.com/) (opcional, para PostgreSQL)

## Instalación Rápida

```bash
# Ejecutar script de instalación (Windows)
setup.bat
```

## Instalación Manual

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

> La DB se crea automáticamente al iniciar el servidor. El usuario admin se crea con el script de setup o manualmente.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

## Accesos

| Servicio | URL |
|----------|-----|
| Frontend | http://localhost:5173 |
| API Docs | http://localhost:8000/docs |
| PgAdmin (Docker) | http://localhost:5050 |

## Credenciales

| Usuario | Contraseña | Rol |
|---------|-----------|-----|
| admin | admin123 | Administrador |

---

## Estructura del Proyecto

```
SISTEMA STOCK/
├── backend/
│   ├── app/
│   │   ├── main.py              # Entry point FastAPI
│   │   ├── config.py            # Configuración (secret key, DB)
│   │   ├── database.py          # Conexión SQLite/PostgreSQL
│   │   ├── models/              # Modelos SQLAlchemy (12 modelos)
│   │   │   ├── user.py          # Usuarios con roles
│   │   │   ├── product.py       # Productos con categorías y proveedores
│   │   │   ├── category.py      # Categorías
│   │   │   ├── movement.py      # Movimientos (entrada/salida/transferencia)
│   │   │   ├── setting.py       # Configuraciones del sistema
│   │   │   ├── supplier.py      # Proveedores
│   │   │   ├── warehouse.py     # Almacenes
│   │   │   ├── product_stock.py # Stock por almacén
│   │   │   ├── purchase_order.py # Órdenes de compra
│   │   │   ├── sale_order.py    # Órdenes de venta
│   │   │   ├── variant.py       # Variantes de producto
│   │   │   ├── kit.py           # Kits/Embalajes (BOM)
│   │   │   ├── lot.py           # Lotes/Serialización
│   │   │   └── audit_log.py     # Log de auditoría
│   │   ├── schemas/             # Schemas Pydantic (validación)
│   │   ├── routers/             # Endpoints API (46 endpoints)
│   │   │   ├── auth.py          # Login, registro, usuarios
│   │   │   ├── products.py      # CRUD productos + QR + imágenes + CSV import
│   │   │   ├── movements.py     # Movimientos de stock + transferencias
│   │   │   ├── reports.py       # Reportes + dashboard + CSV/PDF export
│   │   │   ├── reports_pdf.py   # Generación de reportes PDF
│   │   │   ├── alerts.py        # Alertas stock bajo
│   │   │   ├── settings.py      # Configuración
│   │   │   ├── suppliers.py     # CRUD proveedores
│   │   │   ├── warehouses.py    # CRUD almacenes
│   │   │   ├── purchase_orders.py # Órdenes de compra
│   │   │   ├── sale_orders.py   # Órdenes de venta
│   │   │   ├── variants.py      # Variantes de producto
│   │   │   ├── kits.py          # Kits/Embalajes
│   │   │   ├── lots.py          # Lotes/Serialización
│   │   │   └── audit.py         # Log de auditoría
│   │   ├── services/            # Lógica de negocio
│   │   │   ├── auth.py          # JWT + hash passwords
│   │   │   ├── stock.py         # Actualización stock + por almacén
│   │   │   ├── settings.py      # Defaults configuración (14 settings)
│   │   │   └── email.py         # Alertas por correo electrónico
│   │   └── uploads/             # Imágenes de productos
│   ├── tests/                   # Tests unitarios (10 tests)
│   │   ├── conftest.py          # Fixtures de test
│   │   ├── test_products.py     # Tests de productos
│   │   └── test_movements.py    # Tests de movimientos
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Router principal
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # Estado de autenticación
│   │   ├── services/
│   │   │   └── api.js           # Cliente Axios con JWT
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   └── Layout.jsx   # Sidebar + header + rutas + dark mode + Ctrl+K
│   │   │   └── ui/
│   │   │       ├── UIComponents.jsx    # Spinner, Confirm, Toast
│   │   │       ├── BarcodeScanner.jsx  # Escáner cámara
│   │   │       ├── Pagination.jsx      # Paginación reutilizable
│   │   │       ├── GlobalSearch.jsx    # Búsqueda global Ctrl+K
│   │   │       └── PrintLabel.jsx      # Impresión de etiquetas
│   │   └── pages/               # 15 páginas
│   │       ├── Login.jsx
│   │       ├── Dashboard.jsx    # Dashboard con gráficos (recharts)
│   │       ├── ProductsList.jsx # Lista + QR + imagen + CSV import + etiquetas
│   │       ├── ProductForm.jsx  # Crear/editar + escáner + imagen + proveedor
│   │       ├── ProductVariants.jsx # Variantes de producto
│   │       ├── Categories.jsx
│   │       ├── Suppliers.jsx    # CRUD proveedores
│   │       ├── Warehouses.jsx   # CRUD almacenes + ver stock
│   │       ├── PurchaseOrders.jsx # Órdenes de compra
│   │       ├── MovementsList.jsx # Lista + filtros fecha + paginación
│   │       ├── MovementForm.jsx # Entrada/salida/transferencia + almacén
│   │       ├── Reports.jsx      # Reportes + PDF + CSV + filtros
│   │       ├── Settings.jsx     # 14 configuraciones + email SMTP
│   │       ├── UsersList.jsx    # CRUD usuarios + edición
│   │       └── ScanPage.jsx     # Página de escaneo dedicada
│   │   ├── test/                    # Tests frontend (61 tests)
│   │   │   ├── setup.js             # Setup testing (jest-dom)
│   │   │   ├── api.test.js          # Tests de API service
│   │   │   ├── UIComponents.test.jsx # Tests de componentes UI
│   │   │   ├── Pagination.test.jsx  # Tests de paginación
│   │   │   ├── AuthContext.test.jsx  # Tests de contexto auth
│   │   │   ├── Login.test.jsx       # Tests de página login
│   │   │   ├── GlobalSearch.test.jsx # Tests de búsqueda global
│   │   │   └── PrintLabel.test.jsx  # Tests de impresión etiquetas
│   │   └── package.json
├── docker-compose.yml           # PostgreSQL + PgAdmin
└── setup.bat                    # Instalador Windows
```

---

## Funcionalidades

### Autenticación y Seguridad
- Login con JWT (tokens de 60 minutos)
- Roles: **admin** (acceso total) y **operador** (consulta + movimientos)
- Registro seguro: el rol siempre es "operador" (no se puede auto-asignar admin)
- Secret key generada automáticamente (no hardcoded)
- Headers de seguridad en respuestas

### Gestión de Productos
- **CRUD completo**: crear, listar, editar, eliminar productos
- **SKU auto-generado**: formato personalizable (PROD-0001, ART-0001, etc.)
- **Imágenes**: subir JPG/PNG/WebP/GIF con preview y modal ampliado
- **Categorías**: organización por categorías con CRUD propio
- **Proveedores**: asociar productos a proveedores
- **Import CSV**: carga masiva de productos desde archivo CSV
- **Validaciones**: precio ≥ 0, stock ≥ 0, quantity > 0
- **Protección**: no se puede eliminar producto con movimientos registrados

### Variantes de Producto
- **Variantes**: tallas, colores, tamaños por producto
- **SKU por variante**: cada variante tiene su propio SKU
- **Atributos dinámicos**: clave-valor personalizable (color: Rojo, size: M)
- **Stock por variante**: stock independiente por variante

### Kits / Embalajes (BOM)
- **Productos compuestos**: definir qué componentes forman un kit
- **Cantidades por componente**: cuántas unidades de cada producto
- **Ensamblaje**:Botón para ensamblar kit (descuenta componentes, agrega stock del kit)

### Lotes / Serialización
- **Control por lote**: número de lote, cantidad, fecha de expiración
- **Trazabilidad**: rastrear productos por lote
- **Vencimiento**: control de productos perecederos

### Movimientos de Stock
- **Entradas**: registro de recepción de mercancía
- **Salidas**: registro de ventas o salidas (valida stock disponible)
- **Transferencias**: movimiento entre almacenes (requiere origen y destino)
- **Almacén**: selector de almacén origen/destino
- **Filtros**: por producto, tipo, rango de fechas, almacén
- **Notas opcionales**: descripción del movimiento

### Almacenes
- **CRUD completo**: crear, listar, editar, eliminar almacenes
- **Stock por almacén**: cada almacén tiene stock independiente por producto
- **Vista de stock**: ver qué productos hay en cada almacén
- **Transferencias**: mover stock entre almacenes

### Proveedores
- **CRUD completo**: nombre, contacto, email, teléfono, dirección, notas
- **Búsqueda**: filtrar proveedores por nombre
- **Asociación**: productos vinculados a proveedores
- **Protección**: no se puede eliminar proveedor con productos asociados

### Órdenes de Compra
- **CRUD completo**: crear, ver, editar, cancelar órdenes
- **Proveedor**: asociada a un proveedor
- **Items**: múltiples productos por orden con cantidad y precio
- **Estados**: pendiente → recibido / parcial / cancelado
- **Recepción completa**: recibe todos los items y actualiza stock
- **Recepción parcial**: recibe solo items seleccionados
- **Cancelación**: cancelar orden pendiente

### Órdenes de Venta
- **CRUD completo**: crear, ver, completar, cancelar órdenes
- **Cliente**: nombre, email, teléfono del cliente
- **Items**: múltiples productos por orden
- **Estados**: pendiente → completada / cancelada
- **Completar**: descuenta stock y marca como completada

### Lector de Códigos de Barras y QR
- **Escáner integrado**: usa la cámara del dispositivo (web/móvil)
- **Formatos soportados**: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93, ITF, QR, y más
- **Búsqueda automática**: al escanear, busca el producto en la base de datos
- **Crear desde escaneo**: si el código no existe, lo crea como nuevo producto
- **Página dedicada**: menú lateral → "Escanear Código"
- **En formulario de producto**: botón "Escanear" al lado del campo SKU

### Códigos QR de Productos
- **Generación automática**: cada producto tiene su código QR
- **Datos codificados**: SKU, nombre, precio, stock
- **Descargar PNG**: guardar imagen del QR localmente
- **Imprimir etiqueta**: formato optimizado para impresión (100mm x 50mm)

### Dashboard con Gráficos
- **Resumen**: total productos, stock total, movimientos, valor inventario
- **Gráfico de barras**: top 5 productos por stock
- **Gráfico circular**: distribución de stock por categoría
- **Gráfico de líneas**: tendencia de movimientos (últimos 7 días)
- **Alertas de stock bajo**: productos que requieren reposición
- **Accesos rápidos**: botones para crear producto o movimiento

### Reportes
- **Inventario completo**: con filtros de búsqueda y categoría
- **Histórico de movimientos**: con filtros de fecha
- **Stock bajo**: productos por debajo del umbral configurado
- **Stock por almacén**: desglose de stock por ubicación
- **Exportar PDF**: inventario, movimientos, stock bajo (con reportlab)
- **Exportar CSV**: inventario, movimientos, stock bajo
- **Filtros de fecha**: seleccionar rango de fechas para reportes

### Búsqueda Global (Ctrl+K)
- **Atajo de teclado**: Ctrl+K abre búsqueda global
- **Busca en**: productos, proveedores, categorías
- **Navegación**: clic en resultado lleva al item
- **Botón en header**: búsqueda accesible desde cualquier página

### Modo Oscuro
- **Toggle**: botón sol/luna en el header
- **Persistencia**: se guarda preferencia en localStorage
- **Completo**: todas las páginas y componentes soportan modo oscuro

### Impresión de Etiquetas
- **Vista previa**: modal con preview de la etiqueta
- **Formato**: 100mm x 50mm optimizado
- **Contenido**: código QR, SKU, nombre, precio
- **Impresión**: usa diálogo de impresión del navegador

### Configuración del Sistema (14 settings)
- **Alertas**: umbral stock bajo, activar/desactivar alertas
- **Productos**: stock mínimo por defecto, auto-generar SKU, prefijo SKU
- **General**: nombre empresa, símbolo moneda, mostrar columna stock
- **Email SMTP**: servidor, puerto, usuario, contraseña, destinatarios

### Alertas por Email
- **Activación**: configurable desde settings
- **SMTP**: soporta Gmail, Outlook, cualquier servidor SMTP
- **Trigger**: se envía cuando stock baja del mínimo al hacer movimiento
- **HTML profesional**: email con template y datos del producto

### Log de Auditoría
- **Registro**: quién hizo qué, cuándo, en qué entidad
- **Filtros**: por usuario, acción, tipo de entidad, fecha
- **Historial**: trazabilidad completa de cambios

### Gestión de Usuarios
- **Crear usuarios**: con rol admin u operador
- **Editar usuarios**: cambiar nombre, email, rol
- **Eliminar usuarios**: con protección (no puedes eliminarte a ti mismo)
- **Lista de usuarios**: con visualización de roles y búsqueda

### Interfaz de Usuario
- **Responsive**: funciona en desktop, tablet y móvil
- **Sidebar colapsable**: en dispositivos móviles
- **Modo oscuro**: tema claro/oscuro con toggle
- **Paginación**: todas las tablas con paginación (15 items/página)
- **Toast notifications**: mensajes de éxito/error (no alert() del navegador)
- **Confirmaciones con modal**: antes de eliminar registros
- **Estados vacíos**: mensajes informativos cuando no hay datos
- **Spinners de carga**: indicadores visuales de carga
- **Búsqueda en tiempo real**: filtrar tablas al instante
- **Búsqueda global**: Ctrl+K para buscar en todo
- **Impresión de etiquetas**: formato optimizado

---

## API Endpoints (46 endpoints)

### Autenticación
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| POST | `/auth/register` | Registrar usuario | No |
| POST | `/auth/login` | Login (form-urlencoded) | No |
| GET | `/auth/me` | Datos del usuario actual | Sí |
| GET | `/auth/users` | Listar usuarios | Admin |
| PUT | `/auth/users/{id}` | Actualizar usuario | Admin |
| DELETE | `/auth/users/{id}` | Eliminar usuario | Admin |

### Productos
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/products/` | Listar (con filtros) | Sí |
| POST | `/products/` | Crear producto | Sí |
| GET | `/products/{id}` | Obtener producto | Sí |
| PATCH | `/products/{id}` | Actualizar producto | Sí |
| DELETE | `/products/{id}` | Eliminar producto | Sí |
| GET | `/products/{id}/qr` | Generar QR (PNG) | Sí |
| POST | `/products/{id}/image` | Subir imagen | Sí |
| DELETE | `/products/{id}/image` | Eliminar imagen | Sí |
| POST | `/products/import-csv` | Importar productos CSV | Sí |

### Categorías
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/products/categories/` | Listar categorías | Sí |
| POST | `/products/categories/` | Crear categoría | Sí |
| PUT | `/products/categories/{id}` | Actualizar categoría | Sí |
| DELETE | `/products/categories/{id}` | Eliminar categoría | Sí |

### Variantes
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/products/{id}/variants` | Listar variantes | Sí |
| POST | `/products/{id}/variants` | Crear variante | Sí |
| PATCH | `/variants/{id}` | Actualizar variante | Sí |
| DELETE | `/variants/{id}` | Eliminar variante | Sí |

### Kits / Embalajes
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/products/{id}/kits` | Listar componentes | Sí |
| POST | `/products/{id}/kits` | Agregar componente | Sí |
| DELETE | `/kits/{id}` | Eliminar componente | Sí |
| POST | `/products/{id}/kits/assemble` | Ensamblar kit | Sí |

### Lotes
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/products/{id}/lots` | Listar lotes | Sí |
| POST | `/products/{id}/lots` | Crear lote | Sí |
| PATCH | `/lots/{id}` | Actualizar lote | Sí |

### Movimientos
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/movements/` | Listar (con filtros) | Sí |
| POST | `/movements/` | Registrar movimiento | Sí |

### Proveedores
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/suppliers/` | Listar proveedores | Sí |
| POST | `/suppliers/` | Crear proveedor | Sí |
| GET | `/suppliers/{id}` | Obtener proveedor | Sí |
| PATCH | `/suppliers/{id}` | Actualizar proveedor | Sí |
| DELETE | `/suppliers/{id}` | Eliminar proveedor | Sí |

### Almacenes
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/warehouses/` | Listar almacenes | Sí |
| POST | `/warehouses/` | Crear almacén | Sí |
| GET | `/warehouses/{id}` | Obtener almacén | Sí |
| PATCH | `/warehouses/{id}` | Actualizar almacén | Sí |
| DELETE | `/warehouses/{id}` | Eliminar almacén | Sí |

### Órdenes de Compra
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/purchase-orders/` | Listar órdenes | Sí |
| POST | `/purchase-orders/` | Crear orden | Sí |
| GET | `/purchase-orders/{id}` | Obtener orden | Sí |
| PATCH | `/purchase-orders/{id}` | Actualizar orden | Sí |
| POST | `/purchase-orders/{id}/receive` | Recibir (total/parcial) | Sí |
| POST | `/purchase-orders/{id}/cancel` | Cancelar orden | Sí |

### Órdenes de Venta
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/sale-orders/` | Listar órdenes | Sí |
| POST | `/sale-orders/` | Crear orden | Sí |
| GET | `/sale-orders/{id}` | Obtener orden | Sí |
| POST | `/sale-orders/{id}/complete` | Completar (descuenta stock) | Sí |
| POST | `/sale-orders/{id}/cancel` | Cancelar orden | Sí |

### Reportes
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/reports/dashboard` | Resumen del sistema | Sí |
| GET | `/reports/inventory` | Inventario completo | Sí |
| GET | `/reports/inventory/csv` | Exportar inventario CSV | Sí |
| GET | `/reports/inventory/pdf` | Exportar inventario PDF | Sí |
| GET | `/reports/movements` | Histórico movimientos | Sí |
| GET | `/reports/movements/csv` | Exportar movimientos CSV | Sí |
| GET | `/reports/movements/pdf` | Exportar movimientos PDF | Sí |
| GET | `/reports/low-stock` | Productos stock bajo | Sí |
| GET | `/reports/low-stock/pdf` | Exportar stock bajo PDF | Sí |
| GET | `/reports/warehouse-stock` | Stock por almacén | Sí |
| GET | `/alerts/low-stock` | Alertas stock bajo | Sí |

### Configuración
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/settings/` | Listar configuraciones | Sí |
| PUT | `/settings/` | Actualizar configuraciones | Sí |

### Auditoría
| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| GET | `/audit/` | Log de auditoría (con filtros) | Admin |

---

## Base de Datos

### Tablas (14 tablas)

| Tabla | Descripción |
|-------|-------------|
| `users` | Usuarios con roles (admin/operador) |
| `categories` | Categorías de productos |
| `products` | Productos con SKU, precio, stock, imagen, proveedor |
| `movements` | Entradas, salidas y transferencias |
| `settings` | Configuraciones clave-valor (14 settings) |
| `suppliers` | Proveedores |
| `warehouses` | Almacenes |
| `product_stocks` | Stock por almacén (product + warehouse + quantity) |
| `purchase_orders` | Órdenes de compra |
| `purchase_order_items` | Items de órdenes de compra |
| `sale_orders` | Órdenes de venta |
| `sale_order_items` | Items de órdenes de venta |
| `product_variants` | Variantes de producto (talla/color) |
| `kits` | Componentes de kits/embalajes |
| `lots` | Lotes/serialización |
| `audit_logs` | Log de auditoría |

### Configuraciones por Defecto (14)

| Clave | Valor | Descripción |
|-------|-------|-------------|
| `low_stock_threshold` | 10 | Umbral global de stock bajo |
| `low_stock_alert_enabled` | true | Mostrar alertas en dashboard |
| `default_min_stock` | 10 | Stock mínimo al crear productos |
| `auto_generate_sku` | true | Generar SKU automáticamente |
| `sku_prefix` | PROD | Prefijo para SKU auto-generado |
| `company_name` | (vacío) | Nombre de la empresa |
| `currency_symbol` | $ | Símbolo de moneda |
| `show_stock_column` | true | Mostrar columna stock en tablas |
| `email_alerts_enabled` | false | Enviar alertas por email |
| `smtp_host` | (vacío) | Servidor SMTP |
| `smtp_port` | 587 | Puerto SMTP |
| `smtp_user` | (vacío) | Usuario SMTP |
| `smtp_password` | (vacío) | Contraseña SMTP |
| `email_recipients` | (vacío) | Correos destinatarios |

---

## Tests (71 tests totales)

### Backend (pytest) - 10 tests

```bash
cd backend
python -m pytest tests/ -v
```

| Archivo | Tests | Cobertura |
|---------|-------|-----------|
| `test_products.py` | 7 | crear, listar, actualizar, eliminar, SKU duplicado, QR |
| `test_movements.py` | 3 | entrada, salida, stock insuficiente, listar |

### Frontend (vitest) - 61 tests

```bash
cd frontend
npm run test
```

| Archivo | Tests | Cobertura |
|---------|-------|-----------|
| `test/api.test.js` | 8 | Axios instance, baseURL, interceptors request/response |
| `test/UIComponents.test.jsx` | 11 | Spinner, EmptyState, ConfirmDialog, showSuccess, showError |
| `test/Pagination.test.jsx` | 12 | Navegación páginas, rangos, disabled states, onPageChange |
| `test/AuthContext.test.jsx` | 7 | AuthProvider, login, logout, token management, useAuth |
| `test/Login.test.jsx` | 7 | Formulario, validación, loading, error, submit |
| `test/GlobalSearch.test.jsx` | 6 | isOpen, placeholder, close, search input, keyboard hints |
| `test/PrintLabel.test.jsx` | 10 | Producto, QR, categoría (objeto/string/null), precio, impresión |

### Comandos de test

```bash
# Ejecutar todos los tests del frontend
cd frontend && npm run test

# Ejecutar tests en modo watch (re-ejecuta al guardar)
cd frontend && npm run test:watch

# Ejecutar tests del backend
cd backend && python -m pytest tests/ -v
```

---

## Compilación para Android (Capacitor)

La app se puede compilar como APK nativo usando [Capacitor](https://capacitorjs.com/):

```bash
# 1. Instalar Capacitor
cd frontend
npm install @capacitor/core @capacitor/cli @capacitor/android

# 2. Build de producción
npm run build

# 3. Inicializar
npx cap init "Stock Control" "com.stockcontrol.app" --web-dir=dist

# 4. Agregar Android
npx cap add android

# 5. Sincronizar
npx cap sync

# 6. Abrir en Android Studio
npx cap open android
```

### Generar APK
En Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**

### Configuración Android
- `minSdkVersion`: 24 (Android 7+)
- Permisos: cámara (escáner), almacenamiento
- Backend: configurar URL del servidor en la app

---

## Tecnologías

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | FastAPI + SQLAlchemy + Pydantic |
| Base de datos | SQLite (desarrollo) / PostgreSQL (producción) |
| Autenticación | JWT (python-jose) + bcrypt |
| Escáner | html5-qrcode (cámara + códigos de barras) |
| QR Generator | qrcode + Pillow |
| PDF Generator | reportlab |
| Gráficos | recharts |
| Notificaciones | react-hot-toast |
| Íconos | Lucide React |
| Mobile | Capacitor (compilación Android/iOS) |
| Tests | pytest (backend) + vitest (frontend) |

---

## Comparativa con Apps Profesionales

| Función | Nuestra App | inFlow ($186/mes) | Zoho ($29/mes) | Sortly ($49/mes) |
|---------|:-----------:|:-----------------:|:--------------:|:----------------:|
| CRUD Productos + Imágenes | ✅ | ✅ | ✅ | ✅ |
| Variantes de Producto | ✅ | ✅ | ✅ | ❌ |
| Kits/Embalajes (BOM) | ✅ | ✅ | ✅ | ❌ |
| Lotes/Serialización | ✅ | ✅ addon | ✅ | ❌ |
| Stock por Almacén | ✅ | ✅ | ✅ | ✅ |
| Transferencias | ✅ | ✅ | ✅ | ❌ |
| Órdenes de Compra | ✅ | ✅ | ✅ | ✅ |
| Recepción Parcial | ✅ | ✅ | ✅ | ❌ |
| Órdenes de Venta | ✅ | ✅ | ✅ | ✅ |
| Exportar PDF | ✅ | ✅ | ✅ | ✅ |
| Exportar CSV | ✅ | ✅ | ✅ | ✅ |
| Import CSV | ✅ | ✅ | ✅ | ✅ |
| Dashboard con Gráficos | ✅ | ✅ | ✅ | ✅ |
| Búsqueda Global | ✅ | ✅ | ✅ | ✅ |
| Modo Oscuro | ✅ | ❌ | ✅ | ❌ |
| Impresión Etiquetas | ✅ | ✅ | ✅ | ✅ |
| Escáner Cámara | ✅ | ✅ | ✅ | ✅ |
| Alertas Email | ✅ | ✅ | ✅ | ✅ |
| Log de Auditoría | ✅ | ✅ | ✅ | ❌ |
| Tests Unitarios | ✅ | ✅ | ✅ | ✅ |
| API REST | ✅ | ✅ | ✅ | ❌ |
| App Móvil | ✅ | ✅ | ✅ | ✅ |
| **Precio** | **GRATIS** | **$186/mes** | **$29/mes** | **$49/mes** |

**Cobertura: ~80% de features de apps profesionales (GRATIS)**

---

## Credenciales de Acceso

| Servicio | Credenciales |
|----------|-------------|
| App | admin / admin123 |
| PgAdmin | admin@stock.com / admin123 |
