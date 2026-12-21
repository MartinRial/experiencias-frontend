# Experiencias UY | Frontend

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)
![Redux](https://img.shields.io/badge/Redux-Toolkit-764ABC?logo=redux)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Azure](https://img.shields.io/badge/Azure-Container_Apps-0078D4)

Aplicación web para descubrir, publicar y reservar experiencias 
turísticas, gastronómicas, culturales y de aventura en Uruguay.

Desarrollada inicialmente como proyecto académico de la asignatura 
Desarrollo Full Stack en Universidad ORT Uruguay y ampliada posteriormente 
con mejoras de seguridad, gestión de reservas, pruebas automatizadas 
y despliegue en Microsoft Azure.

## Demo en vivo

| Recurso | Enlace |
|---|---|
| Aplicación web | [Explorar Experiencias UY](https://experiencias-web.calmglacier-a63c956c.chilecentral.azurecontainerapps.io/) |
| API REST | [Consultar estado de la API](https://experiencias-api.calmglacier-a63c956c.chilecentral.azurecontainerapps.io/health) |
| Código del backend | [GitHub – Backend](https://github.com/MartinRial/experiencias-uy) |

> La aplicación utiliza escalado automático en Azure Container Apps. 
> El primer acceso después de un período de inactividad puede demorar 
> algunos segundos.

## Funcionalidades

### Usuarios

- Registro e inicio de sesión.
- Exploración del catálogo de experiencias.
- Consulta de precios, fechas y disponibilidad.
- Reserva de una plaza por operación.
- Consulta y cancelación de reservas personales.
- Identificación de experiencias agotadas y vencidas.

### Creadores

- Publicación, edición y eliminación de experiencias propias.
- Gestión de imágenes mediante Cloudinary.
- Configuración de precios, categorías, fechas y capacidad.
- Visualización geográfica mediante mapas interactivos.
- Dashboard con estadísticas e ingresos potenciales.
- Filtrado de experiencias por fecha.
- Gestión de planes Plus y Premium.

## Arquitectura

El frontend está desarrollado como una Single Page Application (SPA)
que consume una API REST independiente.

La aplicación separa la interfaz de usuario, el estado global, las 
validaciones y la comunicación HTTP.

```mermaid
flowchart TD
    A[Usuario] --> B[React SPA]
    B --> C[Redux Toolkit]
    C --> D[Servicios HTTP - Axios]
    D --> E[API REST - Node.js y Express]
    E --> F[(MongoDB Atlas)]
    E --> G[Cloudinary]
```

## Tecnologías

| Categoría | Tecnologías |
|---|---|
| Lenguaje | JavaScript |
| Interfaz | React 19, Vite 7 |
| Estado global | Redux Toolkit, React Redux |
| Navegación | React Router DOM 7 |
| Comunicación HTTP | Axios |
| Formularios | Formik, Yup |
| Estilos | CSS, Bootstrap, Material UI |
| Mapas | Leaflet, React Leaflet |
| Gráficos | Chart.js, React Chart.js 2 |
| Internacionalización | i18next |
| Notificaciones | React Toastify |
| Pruebas | Node.js Test Runner, Testing Library, JSDOM |
| Calidad de código | ESLint |
| Integración continua | GitHub Actions |
| Contenedores | Docker |
| Infraestructura | Microsoft Azure Container Apps |

## Decisiones técnicas

### Gestión de estado

Redux Toolkit centraliza el estado de autenticación, experiencias,
categorías y reservas.

El catálogo general y las experiencias propias del creador se 
mantienen separados para evitar inconsistencias entre las vistas.

### Disponibilidad y reservas concurrentes

La disponibilidad se calcula en el backend a partir de las reservas
confirmadas.

Cuando dos usuarios intentan reservar el último cupo, el backend 
coordina las operaciones mediante transacciones de MongoDB.

El frontend gestiona los conflictos de disponibilidad y actualiza
la experiencia afectada sin necesidad de recargar todo el catálogo.

### Seguridad y sesiones

- Autenticación mediante JSON Web Tokens (JWT).
- Protección de rutas según el rol del usuario.
- Gestión de sesiones vencidas y respuestas HTTP 401.
- Limpieza del estado global al cerrar sesión.
- Validación de formularios mediante Yup.
- Configuración centralizada de la API.
- Autorización de operaciones validada por el backend.

### Estadísticas

El panel del creador calcula los ingresos potenciales a partir 
del precio y los cupos disponibles de cada experiencia vigente.

También permite consultar la distribución de experiencias por 
categoría y realizar filtros temporales.

## Estructura del proyecto

```text
src/
├── assets/             # Recursos estáticos
├── components/         # Componentes de interfaz
├── config/             # Configuración de la API
├── redux/
│   ├── features/       # Slices y thunks por dominio
│   ├── session.js      # Gestión de sesiones
│   └── store.js        # Configuración del store
├── routes/             # Enrutamiento y control de acceso
├── schemas/            # Validaciones de formularios
├── services/           # Comunicación con la API REST
├── styles/             # Estilos de la aplicación
├── utils/              # Funciones auxiliares
└── main.jsx            # Punto de entrada
```

## Rutas principales

| Ruta | Acceso | Rol |
|---|---|---|
| `/login` | Público | Visitante |
| `/register` | Público | Visitante |
| `/home` | Privado | Usuario |
| `/mis-reservas` | Privado | Usuario |
| `/dashboard` | Privado | Creador |
| `/` | Redirección automática | Según sesión y rol |

## Instalación y ejecución local

### Requisitos

- Node.js 24 LTS, desde la versión 24.2.
- npm 11.
- Git.
- Backend de Experiencias UY en ejecución.

### 1. Clonar el repositorio

```bash
git clone -b feature/production-ready https://github.com/MartinRial/experiencias-frontend.git
cd experiencias-frontend
```

### 2. Instalar dependencias

```bash
npm ci
```

### 3. Configurar las variables de entorno

Crear un archivo `.env.local` en la raíz del proyecto tomando
como referencia `.env.example`.

```env
VITE_API_URL=http://localhost:3100/api/v1
```

Ajustar el puerto según la configuración del backend local.

### 4. Iniciar la aplicación

```bash
npm run dev
```

Abrir en el navegador:

http://localhost:5173

## Pruebas automatizadas

El proyecto incluye pruebas automatizadas con Node.js Test Runner,
Testing Library y JSDOM.

Se verifican escenarios como:

- Creación y cancelación de reservas.
- Actualización de disponibilidad.
- Conflictos por el último cupo disponible.
- Gestión de sesiones vencidas.
- Actualización de planes y tokens.
- Gestión de imágenes.
- Separación de datos entre usuarios.
- Validación de la configuración de producción.

Ejecutar las pruebas:

```bash
npm test
```

Las pruebas del frontend utilizan un entorno DOM simulado y
comunicación HTTP simulada, sin requerir credenciales reales.

## Compilación para producción

Configurar `VITE_API_URL` con la dirección HTTPS de la API desplegada,
incluyendo la ruta `/api/v1`.

```bash
npm run build
```

Los archivos de distribución se generan en el directorio `dist/`.

La URL de la API se incorpora durante la compilación. Las credenciales
y los secretos del backend deben mantenerse fuera del frontend.

## Despliegue en Microsoft Azure

La aplicación se encuentra desplegada mediante contenedores Docker
en Azure Container Apps.

| Componente | Infraestructura |
|---|---|
| Frontend | React, Nginx y Docker |
| Backend | Node.js, Express y Docker |
| Alojamiento | Azure Container Apps |
| Registro de imágenes | Docker Hub |
| Base de datos | MongoDB Atlas |
| Almacenamiento de imágenes | Cloudinary |
| Región de despliegue | Chile Central |

La infraestructura utiliza el perfil Consumption, con escalado
automático de cero a una réplica por aplicación para reducir el
consumo durante períodos de inactividad.

## Integración continua

GitHub Actions ejecuta verificaciones automáticas sobre la rama
`feature/production-ready` que incluyen:

- Instalación reproducible de dependencias.
- Auditoría de dependencias.
- Análisis estático con ESLint.
- Ejecución de pruebas automatizadas.
- Verificación de la compilación de producción.

El despliegue actual en Azure Container Apps se realiza mediante
imágenes Docker y Azure CLI.

## Créditos

Las fotografías del catálogo de demostración cuentan con sus
correspondientes atribuciones.

[Consultar créditos y permisos de las imágenes](https://github.com/MartinRial/experiencias-uy/blob/feature/production-ready/scripts/DEMO.md)

## Autor

**Marcio Huertas**

Estudiante de Analista en Tecnologías de la Información  
Universidad ORT Uruguay

[GitHub](https://github.com/MartinRial)
