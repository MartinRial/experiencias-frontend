# Experiencias UY – Frontend

Frontend de una **aplicación web full stack** para la gestión y reserva de experiencias turísticas y culturales en Uruguay, desarrollada con **React**.

La aplicación permite conectar **creadores de experiencias** con **usuarios finales**, ofreciendo flujos diferenciados según el rol, paneles de control específicos y visualización de información en tiempo real.

> Proyecto académico desarrollado en el marco del curso **Desarrollo Full Stack** (2025).  
> Este repositorio corresponde a la **versión frontend del sistema**, utilizada con fines de presentación profesional y portfolio.

---

##  Descripción

**Experiencias UY** es una plataforma web que permite:

- A **usuarios** explorar experiencias disponibles, realizar reservas y consultar su historial.
- A **creadores** publicar, administrar y analizar el desempeño de sus experiencias mediante un dashboard dedicado.

El frontend consume una **API REST desarrollada en Node.js**, manteniendo una separación clara de responsabilidades entre interfaz, estado global y lógica de comunicación con el backend.

---

## Backend

La aplicación usa una única URL base por compilación, definida mediante `VITE_API_URL`.

Repositorio del backend:
> https://github.com/MartinRial/experiencias-uy

---

##  Funcionalidades

###  Autenticación y Autorización
- Registro e inicio de sesión con roles diferenciados (`user` / `creator`)
- Rutas protegidas con redirección automática según rol
- Manejo de sesión desde estado global
- Validación de formularios con **Formik + Yup**
- Internacionalización de mensajes con **i18next** (ES)

---

###  Funcionalidades para Usuarios
- Exploración del catálogo de experiencias disponibles
- Reserva de una plaza por operación y cancelación desde Mis reservas
- Visualización de reservas confirmadas
- Estadísticas rápidas:
  - total de experiencias disponibles
  - experiencias con cupos activos

---

###  Funcionalidades para Creadores (Dashboard)
- Publicación de nuevas experiencias (imágenes, precio, categoría, ubicación)
- Edición y eliminación de experiencias propias
- **Mapa interactivo** con geolocalización de experiencias (Leaflet)
- **Gráficos estadísticos**:
  - distribución de experiencias por categoría
  - ingresos estimados por período
- Filtrado de experiencias por rango de fechas
- Panel de **upgrade de plan** para desbloqueo de funcionalidades premium
- Reporte de uso del plan activo

---

###  Mapa de Experiencias
- Visualización geográfica de experiencias en un mapa de Uruguay
- Marcadores con información contextual (categoría, precio)

---

##  Arquitectura y Stack Tecnológico
| Categoría | Tecnología |
|---|---|
| Framework UI | React 19 + Vite 7 |
| Estilos | CSS Modules · Bootstrap 5 · Tailwind CSS · MUI |
| Estado global | Redux Toolkit 2 + React-Redux 9 |
| Routing | React Router DOM 7 |
| Formularios | Formik 2 + Yup |
| Cliente HTTP | Axios |
| Mapas | React Leaflet 5 |
| Gráficos | Chart.js 4 · react-chartjs-2 · Recharts 3 |
| Internacionalización | i18next · react-i18next |
| Notificaciones | React Toastify |
| Testing | node:test · Testing Library · JSDOM |
| Linting | ESLint 9 |
| Deploy | Azure Static Web Apps |
---

##  Estructura del Proyecto
```text
src/
├── assets/ # Recursos estáticos
├── components/ # Componentes de la UI
├── config/
│ └── api.js # Configuración de la URL base de la API
├── constants/ # Constantes globales
├── redux/
│ ├── store.js # Configuración del store
│ └── features/ # Slices y thunks por dominio
│ ├── user/
│ ├── experiences/
│ ├── bookings/
│ └── categories/
├── routes/ # Definición de rutas y protección por rol
├── schemas/ # Validaciones (Yup)
├── services/ # Comunicación con la API
├── styles/ # Estilos por componente
├── utils/ # Utilidades y datos auxiliares
└── i18n.js # Configuración de internacionalización
```

---

##  Rutas de la Aplicación

| Ruta | Acceso | Rol |
|---|---|---|
| `/login` | Público | — |
| `/register` | Público | — |
| `/home` | Privado | user |
| `/mis-reservas` | Privado | user |
| `/dashboard` | Privado | creator |
| `/` | Redirección automática | según rol |

---

## Instalación y uso local

Usá Node.js 24 LTS desde 24.2 y npm 11. Para desarrollo, creá `.env.local` a partir de [`.env.example`](.env.example) si todavía no existe. El valor local es `VITE_API_URL=http://localhost:3100/api/v1`. Con la API disponible, ejecutá lo siguiente desde la raíz del frontend.

```sh
npm ci
npm test
npm run dev
```

Abrí `http://localhost:5173`. Las pruebas usan React, Redux y un DOM local con transporte HTTP simulado. No requieren credenciales ni un backend en ejecución.

Plus admite diez experiencias y Premium permite experiencias ilimitadas. Las tarjetas muestran los cupos que devuelve el servidor. La estimación de ingresos potenciales multiplica el precio por las plazas todavía reservables. No incluye experiencias vencidas. Si otra sesión ocupa una plaza, los datos se actualizan al consultar de nuevo o al intentar reservar.

## Azure Static Web Apps

1. Configurá en el entorno de compilación la variable pública `VITE_API_URL` con la dirección HTTPS del backend, incluida la ruta `/api/v1`. No uses claves, contraseñas ni tokens en las variables de Vite.
2. Usá Node.js 24 LTS y los comandos `npm ci`, `npm test` y `npm run build`. Si el entorno ya proporciona `VITE_API_URL`, Vite prescinde de los archivos de entorno locales. Un cambio de API requiere volver a compilar.
3. Para una compilación administrada usá la raíz del repositorio como `app_location` y `dist` como `output_location`. Para un paquete precompilado usá directamente el contenido de `dist`. No hace falta una API integrada en Static Web Apps.
4. Confirmá que [`staticwebapp.config.json`](public/staticwebapp.config.json) esté junto a `index.html` en `dist`. El fallback de navegación conserva las rutas de React Router al recargar y excluye recursos estáticos.
5. Agregá el origen HTTPS de Static Web Apps a `CORS_ORIGINS` en App Service. Verificá la recarga directa de `/login`, `/home`, `/dashboard` y `/mis-reservas` con los roles correspondientes.

Para desarrollo con la API local usá `npm run dev`. La compilación de distribución rechaza localhost y dominios de Vercel. Podés inspeccionarla con `npm run preview` sin agregar orígenes locales a la configuración de la API pública. Consultá la [guía de configuración de Static Web Apps](https://learn.microsoft.com/azure/static-web-apps/configuration).

### Publicación con GitHub Actions

El [workflow del frontend](.github/workflows/azure-web.yml) verifica cada push a `feature/production-ready` en el repositorio público. Ejecuta instalación reproducible, auditoría, ESLint, pruebas y una compilación con un dominio reservado de prueba. Esa compilación se descarta. La publicación recompila con la URL de la API real.

1. Comprobá la [cuota del nivel Free](https://learn.microsoft.com/azure/static-web-apps/quotas) y la política regional de la suscripción antes de crear el sitio en `rg-experiencias-uy`. Usá exclusivamente Static Web Apps Free con el dominio HTTPS incluido, rama de producción `feature/production-ready` y sin API integrada. Si no hay región compatible, mantené la publicación desactivada.
2. Configurá una identidad federada de Azure con el sujeto `repo:MartinRial/experiencias-frontend:ref:refs/heads/feature/production-ready`. Limitá el acceso a leer ese sitio y obtener su token de despliegue. Definí los secretos de Actions `AZURE_CLIENT_ID`, `AZURE_TENANT_ID` y `AZURE_SUBSCRIPTION_ID`. El flujo enmascara el token antes de pasarlo al paso de publicación.
3. Definí las variables de Actions `AZURE_STATIC_WEB_APP_NAME` y `VITE_API_URL`. Esta última debe coincidir con el dominio HTTPS asignado a App Service seguido de `/api/v1`. Configurá el dominio del sitio en el CORS del backend y comprobá primero la API.
4. Activá `AZURE_DEPLOY_ENABLED=true` en las variables del repositorio cuando esté listo el entorno. El siguiente push verificará el plan Free, `/health` y CORS. Enviará [`dist` precompilado](https://learn.microsoft.com/azure/static-web-apps/build-configuration) y comprobará las rutas de la SPA. Desactivá la variable para suspender los despliegues.

Los créditos de las fotografías se muestran junto al catálogo y las reservas. Los permisos de las cinco portadas se detallan en el [registro de imágenes de la demo](https://github.com/MartinRial/experiencias-uy/blob/feature/production-ready/scripts/DEMO.md).
