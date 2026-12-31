# Dinas Cin — Tienda y panel de stock

Tienda online de maquillaje, skincare y accesorios, con un panel de administración para manejar productos y stock. Se puede pagar con Mercado Pago o enviar el pedido por WhatsApp.

## Funciones

### Tienda (`/tienda/`)

- Página principal con carrusel de banners, accesos rápidos, marcas, categorías con fotos y cuatro destacados con stock. Las marcas y las fotos se eligen en `backend/src/public/tienda/js/config.js` (`marcas` y `vidriera`); lo que falte se completa solo.
- Sección Tienda con filtros por precio (barra de dos manijas), marca, categoría y disponibilidad; buscador (no distingue tildes), orden, cantidad por tanda (9, 12, 18 o 24), vista en lista o en 3 y 4 columnas, detalle de cada producto y botón flotante de pedidos por WhatsApp.
- Stock visible en el detalle ("Quedan 3 unidades", "¡Última unidad!", "Sin stock") y cantidad limitada a lo que hay. Sin stock no se puede comprar, pero se puede consultar por WhatsApp.
- Productos con colores: círculo y nombre, hay que elegir uno, y cada color tiene su stock. El color aparece en el carrito, el mensaje de WhatsApp y los pedidos.
- Carrito guardado en el navegador, con hasta 99 unidades por producto.
- "Pedir por WhatsApp" abre WhatsApp con la lista y el total.
- "Pagar con Mercado Pago" pide nombre, teléfono y email, y lleva a Checkout Pro (ver [Mercado Pago](#mercado-pago)).
- Enlaces a WhatsApp, Instagram y TikTok.
- Los datos de contacto y el texto de aviso se cambian en `backend/src/public/tienda/js/config.js`.

Los productos sin foto muestran un dibujo según la categoría.

### Panel (`/panel.html`)

- Ingreso con contraseña, con un máximo de 5 intentos fallidos cada 15 minutos.
- Alta, edición, duplicado y eliminación de productos, con categoría y descripción.
- Stock por talle o color, con entradas y salidas. En "Colores" se agregan, editan y quitan colores, cada uno con su cantidad; el total es la suma. El color del círculo sale del nombre o se elige a mano.
- Una foto por producto (JPG, PNG o WebP, hasta 12 MB), que el servidor achica a 1000 px y convierte a WebP.
- Estados "Disponible", "Stock bajo" (2 unidades o menos) y "Sin stock", con avisos.
- Búsqueda, filtro por disponibilidad y orden por nombre, cantidad o precio.
- Importación desde `.xlsx` o `.csv` (hasta 10 MB). Necesita las columnas "Producto" y "Precio", admite "Talle o color", "Cantidad" y "Descripción", y no modifica lo ya cargado. No importa la categoría.
- Exportación a `.csv`.
- Pedidos hechos con Mercado Pago: estado, total, productos y datos del comprador, con filtro por estado y aviso cuando se cobró sin stock suficiente. Es solo para consultar.

Las secciones Inicio, Proveedores, Reportes y Configuración figuran como "Próximamente".

## Tecnologías

- Node.js y Express 5
- PostgreSQL 17 (`pg`)
- `express-session`, `express-rate-limit`, `dotenv`
- Mercado Pago Checkout Pro con la API de Orders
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
| `MP_ACCESS_TOKEN` | Para cobrar | Access Token de Mercado Pago |
| `MP_WEBHOOK_SECRET` | Para cobrar | Firma secreta de los Webhooks |
| `PUBLIC_URL` | Para cobrar | Dirección pública con https |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `MAIL_AVISOS` | No | Correo de aviso por cada compra pagada: cuenta que envía, su contraseña de aplicación y casilla que recibe. Se prueban con `node scripts/probar-correo.js` |
| `NODE_ENV` | En el servidor | `production` para exigir https en la cookie |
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
docker compose --env-file backend/.env exec db psql -U postgres -d dinascin -v ON_ERROR_STOP=1 -f /scripts/pedidos.sql
docker compose --env-file backend/.env exec db psql -U postgres -d dinascin -v ON_ERROR_STOP=1 -f /scripts/fotos.sql
docker compose --env-file backend/.env exec db psql -U postgres -d dinascin -v ON_ERROR_STOP=1 -f /scripts/colores.sql
docker compose --env-file backend/.env exec db psql -U postgres -d dinascin -v ON_ERROR_STOP=1 -f /scripts/rostro.sql
```

- `schema.sql` crea `productos` y carga dos productos de ejemplo. Corrélo una sola vez: cada ejecución los vuelve a agregar.
- `stock.sql` crea `variantes` (talles y colores con su stock).
- `categorias.sql` agrega la columna `categoria`. También asigna categorías por `id` al catálogo original del negocio.
- `pedidos.sql` crea `pedidos` y `pedido_items`. No borra datos y se puede repetir.
- `rostro.sql` suma la categoría "Rostro" a las que acepta la base. No toca productos y se puede repetir.
- `colores.sql` agrega el color de cada variante y el color comprado en cada pedido. Solo agrega columnas y se puede repetir.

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
| `GET /productos` | No | Lista los productos, con su `stock`, `disponible` y `colores` (nombre, color y unidades de cada uno) |
| `GET /productos/:id` | No | Devuelve un producto |
| `POST /productos` | Sí | Crea un producto (`nombre`, `precio`, `descripcion`, `categoria`) |
| `PUT /productos/:id` | Sí | Edita un producto |
| `DELETE /productos/:id` | Sí | Elimina un producto y su stock |
| `GET /stock` | Sí | Lista productos con sus variantes y stock |
| `POST /stock` | Sí | Agrega una variante (`productoId`, `nombre`, `stock`) |
| `PATCH /stock/:id` | Sí | Suma o resta unidades a una variante (`cambio`) |
| `PUT /stock/:id` | Sí | Cambia nombre, color y cantidad (`nombre`, `color`, `stock`, `stockAnterior`) |
| `DELETE /stock/:id` | Sí | Quita una variante y su stock |
| `GET /pagos/disponible` | No | Indica si el pago online está configurado |
| `POST /pagos/ordenes` | No | Crea la orden (`nombre`, `telefono`, `email`, `items: [{id, cantidad}]`) y devuelve la `url` de pago. Máximo 10 cada 15 minutos |
| `POST /pagos/webhook` | Firma | Aviso de Mercado Pago |
| `GET /pedidos?estado=` | Sí | Lista los últimos 200 pedidos, del más nuevo al más viejo |

Los precios son enteros, en pesos argentinos.

## Mercado Pago

1. En [Tus integraciones](https://www.mercadopago.com.ar/developers/panel/app), creá una aplicación y copiá el Access Token.
2. En la aplicación, configurá los Webhooks con la URL `https://tu-dominio.com/pagos/webhook` y el evento **Order (Mercado Pago)**. Copiá la firma secreta.
3. Cargá `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` y `PUBLIC_URL`.

El servidor calcula los precios desde la base y revisa el stock antes de crear la orden. Un pedido pasa a `pagado` solo cuando llega el aviso firmado y la consulta a Mercado Pago lo confirma; ahí se descuenta el stock, una sola vez. Las páginas de retorno son informativas.

El stock no se reserva mientras la persona paga. Se descuenta del color comprado; si ya no alcanza o se quitó, el pedido queda marcado para revisar. Las devoluciones no reponen stock.

Los pedidos se ven en el panel, en la sección Pedidos. También se pueden consultar en la base:

```sql
SELECT id, creado_en, estado, sin_stock, nombre, telefono, total FROM pedidos ORDER BY id DESC LIMIT 20;
```

## Fotos y respaldos

Las fotos se guardan en `FOTOS_DIR` (por defecto, `dinacin-fotos` al lado del proyecto) y la base guarda solo su dirección.

```bash
bash backend/scripts/backup.sh
```

Respalda la base y las fotos en `dinacin-respaldos`, al lado del proyecto. Necesita `pg_dump`; si la base corre en Docker, usá `CONTENEDOR_DB=nombre-del-contenedor`. Conviene copiar los respaldos a otra máquina.

| Método y ruta | Sesión | Qué hace |
|---|---|---|
| `PUT /productos/:id/foto` | Sí | Sube o reemplaza la foto (el archivo en el cuerpo) |
| `DELETE /productos/:id/foto` | Sí | Quita la foto |

## Pendientes

- **Sesiones:** se guardan en la memoria del servidor, así que al reiniciar hay que volver a ingresar.
- **Tests:** no hay pruebas automáticas.
