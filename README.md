# Dinas Cin — Tienda y panel de stock

Tienda online de maquillaje, skincare y accesorios, con un panel de administración para manejar productos y stock. El pedido de la tienda se envía por WhatsApp; la página no cobra.

## Funciones

### Tienda (`/tienda/`)

- Catálogo de productos con filtro por categoría, buscador (no distingue tildes) y orden por nombre o precio.
- Carrito guardado en el navegador, con hasta 99 unidades por producto.
- "Finalizar pedido" abre WhatsApp con la lista y el total.
- Enlaces a WhatsApp, Instagram y TikTok.
- Los datos de contacto y el texto de aviso se cambian en `backend/src/public/tienda/js/config.js`.

Los productos todavía se muestran con una imagen provisoria.

### Panel (`/panel.html`)

- Ingreso con contraseña, con un máximo de 5 intentos fallidos cada 15 minutos.
- Alta, edición, duplicado y eliminación de productos, con categoría y descripción.
- Stock por talle o color, con entradas y salidas.
- Estados "Disponible", "Stock bajo" (2 unidades o menos) y "Sin stock", con avisos.
- Búsqueda, filtro por disponibilidad y orden por nombre, cantidad o precio.
- Importación desde `.xlsx` o `.csv` (hasta 10 MB). Necesita las columnas "Producto" y "Precio", admite "Talle o color", "Cantidad" y "Descripción", y no modifica lo ya cargado. No importa la categoría.
- Exportación a `.csv`.

Las secciones Inicio, Pedidos, Proveedores, Reportes y Configuración figuran como "Próximamente".

## Tecnologías

- Node.js y Express 5
- PostgreSQL 17 (`pg`)
- `express-session`, `express-rate-limit`, `dotenv`
- SDK de Mercado Pago (integración incompleta, ver [Pendientes](#pendientes))
- HTML, CSS y JavaScript sin frameworks ni paso de compilación

## Estructura

```text
.
├── docker-compose.yml       Base de datos para desarrollo
└── backend/
    ├── app.js               Arranque del servidor
    ├── .env.example         Variables de entorno de ejemplo
    ├── db/                  Scripts SQL
    └── src/
        ├── db.js            Conexión a PostgreSQL
        ├── categorias.js    Categorías aceptadas
        ├── middleware/      Sesión y manejo de errores
        ├── routes/          auth, productos, stock, pagos
        └── public/          Login, panel y tienda
```

## Requisitos

- Node.js 22 o superior
- Docker con Docker Compose
- Git

## Cómo levantarlo desde cero

Los comandos sirven en PowerShell y en una terminal de Linux o macOS.

### 1. Descargar e instalar

```bash
git clone https://github.com/ipiseradev/Ecomm-DinaCin.git
cd Ecomm-DinaCin/backend
npm ci
```

### 2. Configurar las variables

```bash
cp .env.example .env
cd ..
```

Editá `backend/.env`:

| Variable | Obligatoria | Para qué sirve |
|---|---|---|
| `ADMIN_PASSWORD` | Sí | Contraseña del panel |
| `SESSION_SECRET` | Sí | Firma de las sesiones |
| `DATABASE_URL` | Sí | Conexión a PostgreSQL |
| `PORT` | No | Puerto web (3000 por defecto) |
| `MP_ACCESS_TOKEN` | No | Token de Mercado Pago |
| `POSTGRES_PASSWORD` | Para Docker | Contraseña de la base |
| `POSTGRES_USER`, `POSTGRES_DB`, `POSTGRES_PORT` | No | Por defecto `postgres`, `dinascin` y `5432` |

`DATABASE_URL` tiene que usar el mismo usuario, contraseña, puerto y base que las variables `POSTGRES_*`.

Para generar un `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Levantar PostgreSQL

```bash
docker compose --env-file backend/.env up -d
```

Si el puerto 5432 está ocupado, cambiá `POSTGRES_PORT` y el puerto de `DATABASE_URL` (por ejemplo, a 5433).

### 4. Crear las tablas

Esperá unos segundos a que la base esté lista y corré los scripts en este orden. Si cambiaste el usuario o el nombre de la base, ajustá `-U` y `-d`.

```bash
docker compose --env-file backend/.env exec db psql -U postgres -d dinascin -v ON_ERROR_STOP=1 -f /scripts/schema.sql
docker compose --env-file backend/.env exec db psql -U postgres -d dinascin -v ON_ERROR_STOP=1 -f /scripts/stock.sql
docker compose --env-file backend/.env exec db psql -U postgres -d dinascin -v ON_ERROR_STOP=1 -f /scripts/categorias.sql
```

- `schema.sql` crea `productos` y carga dos productos de ejemplo. Corrélo una sola vez: cada ejecución los vuelve a agregar.
- `stock.sql` crea `variantes` (talles y colores con su stock).
- `categorias.sql` agrega la columna `categoria`. También asigna categorías por `id` al catálogo original del negocio.

### 5. Arrancar

```bash
cd backend
npm start        # o "npm run dev" para que se reinicie al guardar cambios
```

- Tienda: <http://localhost:3000/tienda/>
- Panel: <http://localhost:3000/panel.html>

## Endpoints

| Método y ruta | Sesión | Qué hace |
|---|---|---|
| `POST /login` | No | Ingresa con el campo de formulario `pass` |
| `POST /logout` | No | Cierra la sesión |
| `GET /` | No | Indica que el servidor está corriendo |
| `GET /productos` | No | Lista los productos |
| `GET /productos/:id` | No | Devuelve un producto |
| `POST /productos` | Sí | Crea un producto (`nombre`, `precio`, `descripcion`, `categoria`) |
| `PUT /productos/:id` | Sí | Edita un producto |
| `DELETE /productos/:id` | Sí | Elimina un producto y su stock |
| `GET /stock` | Sí | Lista productos con sus variantes y stock |
| `POST /stock` | Sí | Agrega una variante (`productoId`, `nombre`, `stock`) |
| `PATCH /stock/:id` | Sí | Suma o resta unidades a una variante (`cambio`) |
| `POST /pagos/preferencia` | No | Crea una preferencia de Mercado Pago (`productoId`, `cantidad`) y devuelve la `url` de pago |

Los precios son enteros, en pesos argentinos.

## Pendientes

- **Mercado Pago:** existe `POST /pagos/preferencia` para un solo producto, pero la tienda no lo usa. Falta conectar el carrito, confirmar los pagos (webhook) y descontar stock.
- **Deploy:** el proyecto está pensado para correr en local. Antes de publicarlo hay que usar HTTPS y cookies `secure`, guardar las sesiones fuera de la memoria del servidor y configurar la base de producción.
- **Tests:** no hay pruebas automáticas.
- **Fotos de productos.**
