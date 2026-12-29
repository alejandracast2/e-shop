# E-Shop

Plataforma de comercio electrónico multi-tenant. El repositorio incluye una API en NestJS, PostgreSQL y varias interfaces para clientes, administradores y operadores de plataforma.

## Estado actual

- Catálogo con categorías, atributos, tipos de producto, variantes, imágenes e inventario.
- Storefront público con banners, carrito, checkout, consulta de pedidos y pagos offline.
- Registro e inicio de sesión de clientes mediante contraseña, código por correo o Google.
- Sesión customer mediante cookie `HttpOnly`; el token y los datos sensibles no se guardan en `localStorage`.
- Panel administrativo para productos, categorías, atributos, pedidos, pagos, clientes y banners.
- Panel de plataforma para administrar tenants, stores y usuarios.
- Aislamiento por tenant y store en una única base PostgreSQL.

## Aplicaciones

| Directorio | Tecnología | Propósito | Puerto habitual |
| --- | --- | --- | --- |
| `backend` | NestJS 11 + TypeORM | API y lógica de negocio | `4000` |
| `frontend-drink` | Vue 3 + Vite + Pinia | Storefront principal de la vertical de bebidas | `5173` |
| `frontend-admin2` | Vue 3 + Vite + Pinia | Panel administrativo actual | `5173` |
| `frontend-platform` | Vue 3 + Vite + Pinia | Administración global de tenants y usuarios | `5173` |
| `frontend-customer` | Nuxt 4 | Storefront de referencia | `3000` |
| `frontend-admin` | Nuxt 4 | Panel administrativo de referencia | `3000` |
| `frontend-vue` | Vue 3 + Vite | Storefront básico/legado | `5173` |

`frontend-admin2` reemplaza funcionalmente al panel Nuxt `frontend-admin`. Docker Compose inicia las tres interfaces actuales. La tabla indica los puertos habituales al ejecutar cada aplicación fuera de Docker.

## Inicio rápido con Docker

Con Docker Desktop en ejecución, abre una terminal en la raíz del repositorio. Si aún no tienes un archivo `.env`, copia `.env.example` a `.env` y cambia `DB_PASS` y `JWT_SECRET` por valores privados. Conserva la contraseña original si ya existe un volumen de PostgreSQL.

```bash
docker compose up -d --build
docker compose logs -f backend
```

Cuando NestJS termine de iniciar, pulsa Ctrl+C para salir de los logs. Elige la tienda que quieres cargar en la sección de datos de demostración.

| Servicio | Dirección |
| --- | --- |
| Tienda de bebidas | http://localhost:3000 |
| Panel administrativo | http://localhost:3001 |
| Panel de plataforma | http://localhost:3002 |
| API | http://localhost:4000 |
| PostgreSQL | localhost:5432 |

Para incluir también las interfaces anteriores, ejecuta `docker compose --profile legacy up -d --build`. La tienda Nuxt usa el puerto 3010, el administrador Nuxt usa el 3011 y la tienda Vue anterior usa el 3012.

Para detener todos los servicios y conservar la base de datos, ejecuta `docker compose --profile legacy down`.

## Desarrollo local

Necesitas Node.js 20.19+ o 22.12+, npm y PostgreSQL 16. Instala y ejecuta cada aplicación en una terminal diferente:

```bash
cd backend
npm install
npm run start:dev
```

```bash
cd frontend-drink
npm install
npm run dev
```

Para usar otro frontend, sustituye `frontend-drink` por su directorio. Consulta su README para conocer sus variables y cobertura funcional.

### Base de datos

El backend usa `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS` y `DB_NAME`. En desarrollo, TypeORM sincroniza las entidades automáticamente. En producción, la sincronización está desactivada y deben ejecutarse las migraciones:

```bash
cd backend
npm run migration:run
```

Las migraciones actuales agregan la autenticación de clientes y el sistema de banners.

### Datos de demostración

#### La Cantina

En el `.env` de la raíz agrega `VITE_STORE_SLUG=la-cantina` y conserva `DEFAULT_STORE_SLUG=default` para el catálogo de café. Aplica la configuración con `docker compose up -d --build`. Cuando NestJS termine de iniciar, ejecuta desde la raíz

```bash
docker compose exec backend npm run seed:licorera
```

La tienda de Floridablanca incluye precios en COP, 14 productos, 21 presentaciones, existencias y cuatro pedidos ficticios. Incluye 8 categorías y 14 subcategorías. El comando configura Nequi y actualiza los datos de ejemplo del local y la recogida. Si `la-cantina` ya existe, repite el comando para añadir las subcategorías y reclasificar solo los productos de muestra que siguen en su categoría original. Se conservan los pedidos, los precios y el inventario. Para volver al catálogo de café, quita `VITE_STORE_SLUG` y ejecuta `docker compose up -d`.

Las cuentas de desarrollo son `admin@lacantina.example`, `owner@lacantina.example`, `staff@lacantina.example` y `platform@lacantina.example`. Todas usan `admin123`. Para ejecutar Vite fuera de Docker, define `VITE_STORE_SLUG=la-cantina` en los archivos `.env` de las interfaces.

#### Café de Origen

```bash
cd backend
npm run seed
```

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Platform admin | `platform@eshop.com` | `admin123` |
| Tenant owner | `owner@cafedeorigen.com` | `admin123` |
| Store admin | `admin@cafedeorigen.com` | `admin123` |
| Store staff | `staff@cafedeorigen.com` | `admin123` |

Estas credenciales son únicamente para desarrollo.

## Configuración

La plantilla raíz [.env.example](.env.example) contiene la configuración compartida. El backend añade opciones para Google y SMTP en [backend/.env.example](backend/.env.example). Los frontends Vite usan sus propias variables `VITE_*`; por ejemplo, [frontend-drink/.env.example](frontend-drink/.env.example).

Variables importantes:

- `CORS_ORIGIN`: lista de orígenes permitidos, separada por comas.
- `DEFAULT_STORE_SLUG`: store usado como fallback para tráfico público general.
- `GOOGLE_CLIENT_ID`: habilita Google Sign-In en el backend.
- `SMTP_*`: permite enviar códigos de acceso y recuperación. Sin SMTP, en desarrollo el código se muestra en la consola del backend.

Los flujos de autenticación customer requieren un contexto explícito mediante `x-store-slug` o `x-store-id`; no usan el store fallback.

## Autenticación

Hay dos mecanismos:

- Administración y plataforma: `POST /auth/login` devuelve un JWT, enviado como `Authorization: Bearer <token>`.
- Clientes: los endpoints `/auth/customer/*` crean una cookie de sesión `HttpOnly`, `SameSite=Lax` y `Secure` en producción. El frontend debe usar `credentials: 'include'`.

## Scripts útiles del backend

```bash
npm run build
npm run test
npm run test:e2e
npm run lint
npm run migration:run
npm run seed
npm run seed:clothes
npm run db:backup
```

## Documentación

- [Índice de documentación](docs/README.md)
- [API backend](docs/api-backend.md)
- [Modelo de datos](docs/database-models.md)
- [Storefront Nuxt](docs/frontend-customer.md)
- [Panel admin Nuxt](docs/frontend-admin.md)
- [Storefront principal de bebidas](frontend-drink/README.md)
- [Panel admin actual](frontend-admin2/README.md)
- [Panel de plataforma](frontend-platform/README.md)

La lista de endpoints de [docs/api-backend.md](docs/api-backend.md) se deriva de los controladores actuales. Para detalles de payloads y validaciones, consulta los DTOs de `backend/src`.
