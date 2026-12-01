# UHome - Frontend

Plataforma web para consultar propiedades y encontrar opciones de alojamiento cerca del campus universitario.

## Enlaces del proyecto
- Repositorio: https://github.com/Jero812/front-uhome
- Aplicación desplegada: https://front-uhome-seven.vercel.app/
- Backend: https://uhome-3e5i.onrender.com
- Figma: https://www.figma.com/design/MtIOGwrs2Us1Nbd4Em2HZj/UHome---Jero?node-id=0-1
- Jira: https://linamacaicedo.atlassian.net/jira/software/projects/UH4/summary

## Tecnologías
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS y CSS Modules
- Zustand
- Leaflet y React Leaflet
- Playwright (pruebas E2E)

## Requisitos
- Node.js
- npm
- Backend de UHome en ejecución o desplegado.

## Instalación
Desde la carpeta del proyecto:
```bash
npm install
```

## Variables de entorno
Configura el archivo `.env.local` (no lo subas a GitHub):

| Variable | Uso | Ejemplo |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | URL base del backend consumido por `apiRequest` (`src/services/api.ts`) | Local: `http://localhost:3001` · Producción: `https://uhome-3e5i.onrender.com` |

Para las pruebas E2E se usa un archivo local `.env.e2e` (ignorado por Git), basado en `.env.e2e.example`.

## Ejecución local
npm run dev

Abre http://localhost:3000

## Compilación
npm run build

## Backend
- Local: http://localhost:3001
- Producción: https://uhome-3e5i.onrender.com

## Despliegue en Vercel
1. Importa el repositorio desde GitHub.
2. Configura frontend como Root Directory.
3. Agrega NEXT_PUBLIC_API_URL con la URL del backend de producción.
4. Despliega y verifica que se puedan consultar las propiedades.

## Estructura
- `src/app`: rutas y layouts de Next.js.
- `src/components`: componentes de UI y vistas por módulo (`auth`, `layout`, `properties`, `profile`, `landlord`, `admin`, `ui`).
- `src/hooks`: hooks personalizados (`useAsync`, `useFavorites`).
- `src/lib`: utilidades de negocio (`propertyFilters.ts`, `roleRoutes.ts`).
- `src/services`: clientes HTTP y manejo de sesión (`api.ts`, `auth.ts`, `session.ts`, `properties.ts`, `favorites.ts`, `studentProfile.ts`, `landlordProperties.ts`, `adminUsers.ts`, `adminCatalogs.ts`).
- `src/stores`: stores globales de Zustand (`useSessionStore.ts`, `useNotificationStore.ts`).
- `src/styles`: tokens y estilos base.
- `e2e`: pruebas automatizadas con Playwright y sus helpers.
- `public`: recursos estáticos.

## Gestión del estado (Zustand)
Zustand es la solución principal para manejar el estado global de la aplicación mediante dos stores en `src/stores`:

- **`useSessionStore` (`src/stores/useSessionStore.ts`):** gestiona el estado de autenticación (`status`: `loading`, `authenticated` o `anonymous`), `token`, `user` y `role` (`student`, `landlord` o `admin`), junto con las acciones `hydrate`, `login` y `logout`. Se hidrata al abrir la aplicación mediante `SessionInitializer` (`src/components/auth/SessionInitializer.tsx`) y se mantiene sincronizado con `localStorage` a través de `onSessionChange` (`src/services/session.ts`), incluyendo cierres de sesión por respuestas `401` o cambios en otra pestaña.
- **`useNotificationStore` (`src/stores/useNotificationStore.ts`):** administra la lista de notificaciones globales (`notifications`, con tipos `success`, `error` e `info` y un máximo de 3 visibles sin duplicar mensajes idénticos) mediante `show`, `dismiss` y el atajo `notify`. Las notificaciones se muestran desde `Notifications` (`src/components/ui/Notifications.tsx`).

## Autenticación y autorización
- **Inicio de sesión y sesión guardada:** `/login` autentica contra `POST /auth/login` (`src/services/auth.ts`) a través de `useSessionStore.login`. `saveSession` (`src/services/session.ts`) guarda `uhome_token` y `uhome_user` en `localStorage` (y el correo recordado cuando se marca *Recordarme*). El registro (`/register`) consume `POST /users` y la recuperación de contraseña (`/forgot-password` y `/reset-password`) usa `POST /auth/forgot-password` y `POST /auth/reset-password`.
- **Uso del JWT en las peticiones:** `apiRequest` (`src/services/api.ts`) obtiene el token con `getToken()` y envía el encabezado `Authorization: Bearer <token>` en cada petición al backend. Si una petición responde `401`, limpia la sesión local y redirige a `/login`.
- **Protección de rutas:** `ProtectedRoute` (`src/components/auth/ProtectedRoute.tsx`) protege los layouts privados. Redirige a `/login` si no hay sesión activa y redirige a la página inicial del rol (`getHomeForRole` en `src/lib/roleRoutes.ts`) si el usuario intenta acceder a una ruta no permitida para su rol. La validación definitiva de permisos la realiza el backend en cada endpoint.
- **Acceso según rol:**

| Rol | Inicio tras login | Rutas permitidas | Rutas restringidas |
| --- | --- | --- | --- |
| `student` | `/properties` | `/properties`, `/properties/[id]`, `/favorites`, `/profile` | `/landlord`, `/admin` |
| `landlord` | `/landlord` | `/landlord`, `/landlord/new`, `/landlord/[id]/edit`, `/properties`, `/properties/[id]`, `/profile` | `/admin`, `/favorites` |
| `admin` | `/admin` | `/admin`, `/properties`, `/properties/[id]`, `/favorites`, `/profile` | `/landlord` |

## Validación de funcionalidades
- **Landing y guía visual:** página principal (`/`) y catálogo de componentes (`/design-system`).
- **Autenticación:** registro (`/register`), inicio de sesión (`/login`), cierre de sesión y recuperación de contraseña (`/forgot-password`, `/reset-password`).
- **Módulo Student:** listado de propiedades con búsqueda, filtros y paginación (`/properties`), detalle de propiedad con mapa, analizador de ambiente y creación de reseñas (`/properties/[id]`), favoritos (`/favorites`) y perfil con preferencias de búsqueda (`/profile`).
- **Módulo Landlord:** panel con métricas y propiedades propias (`/landlord`), publicación (`/landlord/new`), edición (`/landlord/[id]/edit`), cambio de disponibilidad y eliminación con confirmación inline.
- **Módulo Admin:** panel administrativo (`/admin`) con resumen de usuarios por rol, búsqueda y filtro de usuarios, cambio de rol y activación/desactivación (sin afectar la cuenta propia), gestión CRUD de amenidades y tipos de vivienda, y vista de permisos por rol.

## Feed de propiedades (`/properties`)
Ruta protegida (requiere sesión). Muestra las propiedades reales del backend en tarjetas con nombre, tipo, disponibilidad, dirección, calificación promedio de reseñas (si existen), descripción, amenidades, precio mensual y distancia al campus. Cada tarjeta lleva al detalle (`/properties/:id`) y tiene un botón para agregar o quitar favoritos.

El backend no guarda imágenes de las propiedades, por eso la tarjeta muestra un espacio ilustrativo en lugar de una foto.

### Búsqueda y filtros
El estado de la búsqueda, los filtros y la página se guarda en la URL (`?q=&type=&lifestyle=&maxPrice=&maxDistance=&page=`), así que se puede compartir el enlace y volver atrás sin perder la búsqueda.

| Filtro | Dónde se aplica | Detalle |
| --- | --- | --- |
| Precio máximo | Backend | `GET /properties?maxPrice=` |
| Distancia al campus | Backend | `GET /properties?maxDistance=` (en metros) |
| Tipo de vivienda | Frontend | Opciones de `GET /property-types`; filtra por `propertyTypeId` |
| Estilo de vida | Frontend | Usa `GET /vibe-analysis`: una propiedad cumple el estilo si el indicador correspondiente es ≥ 4 (escala 1-5). Las propiedades sin análisis no aparecen con este filtro activo |
| Búsqueda | Frontend | Busca cada palabra en nombre, descripción, dirección, tipo y amenidades, sin distinguir mayúsculas ni tildes |

El backend solo soporta `maxPrice` y `maxDistance`; los demás filtros se aplican sobre la lista que devuelve.

### Paginación
El backend no pagina `GET /properties`, así que la paginación se hace en el frontend: 6 propiedades por página sobre los resultados ya filtrados. Las propiedades se deduplican por `id` antes de paginar. Al cambiar un filtro se vuelve a la página 1.

## Favoritos (`/favorites`)
Ruta protegida que lista las propiedades guardadas por el usuario autenticado, con las mismas tarjetas del feed. Los favoritos se guardan en el backend:

| Acción | Endpoint |
| --- | --- |
| Consultar | `GET /favorites/user/:userId` |
| Agregar | `POST /favorites` con `{ propertyId }` (el usuario se toma del token JWT) |
| Quitar | `DELETE /favorites/user/:userId/property/:propertyId` |

- Todas las peticiones llevan el token JWT mediante `apiRequest` (`src/services/api.ts`).
- Después de agregar o quitar se vuelve a consultar la lista para que la interfaz refleje el estado real del backend.
- El backend solo permite favoritos a los roles `student` y `admin`. A otros roles no se les muestra el botón de favoritos y `/favorites` muestra un aviso.
- Como `GET /favorites/user/:userId` no incluye el tipo ni las amenidades de la propiedad, esa información se completa con `GET /properties`.
- Hay estados de carga, error con reintento y lista vacía.

## Componentes reutilizables
En `src/components/ui`:
- `Card`, `CardHeader`, `CardBody`, `CardFooter`: contenedor de tarjeta y sus secciones.
- `Badge`: etiqueta con tonos basados en los colores de UHome.
- `RatingStars`: estrellas con decimales, valor y número de reseñas.
- `Pagination`: controles anterior/siguiente, números de página con elipsis e indicador de página actual.
- `EmptyState`: estado vacío o de error con acción opcional.
- `icons.tsx`: íconos SVG usados en el feed.

En `src/components/properties`: `PropertyCard`, `PropertyGrid`, `PropertyFilters`, `FavoriteButton`, `PropertiesFeed` y `FavoritesView`.
Hooks en `src/hooks`: `useFavorites` (favoritos del usuario) y `useAsync` (carga de datos con reintento).

## Pruebas E2E (Playwright)
Las pruebas end-to-end se ejecutan con un único comando:

```bash
npm run test:e2e
```

### Requisitos para ejecutar las pruebas
1. Instalar Chromium una vez:
   ```bash
   npx playwright install chromium
   ```
2. Tener el backend de pruebas en ejecución (recomendado: backend local con base de datos de pruebas en `http://localhost:3001`).
3. Copiar `.env.e2e.example` como `.env.e2e` (ignorado por Git) y completar `E2E_API_URL` y las cuentas de prueba dedicadas (`E2E_STUDENT_*`, `E2E_LANDLORD_*` y `E2E_ADMIN_*`). Si no se define `E2E_BASE_URL`, `playwright.config.ts` levanta Next.js automáticamente en `http://localhost:3000`.

### Escenarios cubiertos
- `e2e/auth.spec.ts`: mensaje de error con credenciales incorrectas, inicio y cierre de sesión, y registro de usuario temporal con limpieza posterior.
- `e2e/route-protection.spec.ts`: redirección a `/login` para usuarios sin sesión y bloqueo de módulos ajenos para `student`, `landlord` y `admin`.
- `e2e/student-favorites.spec.ts`: agregar una propiedad a favoritos desde `/properties`, verificarla en `/favorites` y quitarla.
- `e2e/admin-catalogs.spec.ts`: crear, editar inline y eliminar una amenidad temporal desde `/admin`.
- `e2e/landlord-properties.spec.ts`: publicar una propiedad temporal en `/landlord/new`, cambiar su disponibilidad y eliminarla desde `/landlord`.

En la última ejecución verificada sobre la suite completa (`playwright-report` / `test-results/.last-run.json`), pasaron las 10 pruebas en los 5 archivos (0 fallos).

> En desarrollo, el backend desplegado solo acepta CORS desde los orígenes que tiene configurados (por ejemplo `http://localhost:3000`). Si usas otro puerto, las peticiones fallarán.
