# raiz-comun# Raíz Común — Huertas urbanas colaborativas

Sitio web con **API REST** (Node.js + Express + MongoDB), **autenticación con JWT** y **autorización por roles**, más un cliente web (HTML, CSS y JavaScript) que consume la API con `fetch` y adapta la interfaz a la sesión y al rol.

Proyecto final de **Programación Web** (grupo POW03).

## Integrantes y rol en el equipo

| Integrante | Rol en el equipo |

| esteban Felipe Soscue Guetio| Desarrollo full-stack: configuración de MongoDB Atlas y del servidor, pruebas de la API con curl y en la interfaz, diseño de roles y permisos (vecino, coordinador, organizador), integración del cliente web con la API, accesibilidad y documentación|

## Herramientas de apoyo

Para desarrollar el proyecto se usó un asistente de inteligencia artificial (Claude, de Anthropic) como apoyo para escribir y explicar código y documentación. Las decisiones de diseño (roles y permisos, reglas del foro, modelo de datos), la configuración del entorno, la ejecución y las pruebas las realizó el equipo, y cada integrante puede explicar y modificar cualquier parte del código.

## ¿Qué hace la aplicación?

- Los **vecinos** se registran, ven las actividades de las huertas, confirman si asistirán, consultan el calendario, las huertas y la biblioteca, y participan en el foro (crean temas y responden).
- Los **coordinadores** además crean, editan y eliminan actividades, huertas y eventos del calendario, gestionan usuarios y moderan el foro.
- El **organizador** (único) además decide quién es coordinador. Nadie puede volverse coordinador por su cuenta.

## Tecnologías

- **Back-end:** Node.js 18+, Express 5, Mongoose (MongoDB), bcryptjs, jsonwebtoken, cors, helmet, express-rate-limit, dotenv.
- **Base de datos:** MongoDB Atlas (también funciona con un MongoDB local).
- **Front-end:** HTML5, CSS y JavaScript sin frameworks.

## Estructura del repositorio

```
/
├── README.md
├── .gitignore                 # excluye node_modules y .env
├── docs/
│   ├── lista-de-caracteristicas.md
│   ├── modelo-general.md
│   ├── roles-y-permisos.md
│   └── api.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js
│       ├── seed.js
│       ├── controllers/
│       ├── middlewares/
│       ├── models/
│       ├── routes/
│       └── utils/
└── frontend/
    ├── index.html
    ├── css/styles.css
    ├── js/script.js
    └── assets/
```

## Requisitos

- Node.js 18 o superior y npm.
- Una base de datos MongoDB: una cuenta gratuita de [MongoDB Atlas](https://www.mongodb.com/atlas) o MongoDB local. En Atlas, permite el acceso desde tu IP (Network Access) y crea un usuario de base de datos.
- Un navegador y una forma de servir el front-end: la extensión **Live Server** de VS Code, o `npx serve`.

## Instalación y ejecución

### 1. Back-end

```bash
cd backend
npm install
cp .env.example .env      # en Windows (cmd): copy .env.example .env
```

Abre `backend/.env` y completa los valores (ver la tabla de variables más abajo). Después:

```bash
npm run seed              # crea los usuarios de prueba y datos de ejemplo (se puede repetir sin duplicar)
npm start                 # debe mostrar: API en http://localhost:3000
```

### 2. Front-end

Con el back-end encendido, sirve la carpeta `frontend` de una de estas formas:

- **Live Server (VS Code):** clic derecho sobre `frontend/index.html` → *Open with Live Server*. Suele abrir `http://127.0.0.1:5500`.
- **Sin extensión:** desde la raíz del repositorio, `npx serve frontend -l 5500` y abre `http://localhost:5500`.

> **Importante:** el valor de `CLIENT_URL` en `backend/.env` debe ser **exactamente** el origen desde el que abres la página (esquema, host y puerto, sin barra final). `http://127.0.0.1:5500` y `http://localhost:5500` son orígenes distintos. Si no coinciden, el navegador bloquea las peticiones por CORS y la página muestra "No se pudo conectar con el servidor".

El cliente busca la API en `http://localhost:3000`.

### Variables de entorno (`backend/.env`)

| Variable | Para qué sirve | Ejemplo |
|---|---|---|
| `PORT` | Puerto de la API | `3000` |
| `MONGODB_URI` | Cadena de conexión de MongoDB (termina en el nombre de la base) | `mongodb+srv://USUARIO:CLAVE@cluster0.xxxxx.mongodb.net/raiz_comun?retryWrites=true&w=majority` |
| `JWT_SECRET` | Secreto para firmar los tokens | Genera uno con `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Duración del token | `1h` |
| `CLIENT_URL` | Origen permitido por CORS (el del front-end) | `http://127.0.0.1:5500` |

El archivo `.env` **no se sube al repositorio**; solo `.env.example`.

## Usuarios de prueba (uno por rol)

Se crean con `npm run seed`:

| Rol | Correo | Contraseña |
|---|---|---|
| Organizador | `organizador@demo.com` | `Demo12345` |
| Coordinador | `coordinador@demo.com` | `Demo12345` |
| Vecino | `vecino@demo.com` | `Demo12345` |

Son cuentas solo para demostración. Cualquier persona que se registre desde la página entra como **vecino**.

### ¿Cómo se crea el primer organizador?

El registro **ignora el rol** que llegue en la petición (de lo contrario cualquiera se haría administrador). Por eso el organizador se crea de dos formas:

1. Con el script de semilla (`npm run seed`), que crea `organizador@demo.com`.
2. Editando a mano el campo `rol` de un usuario en MongoDB Atlas (*Browse Collections* → `usuarios`) a `"organizador"`. Esa persona debe volver a iniciar sesión para que el token traiga el rol nuevo.

El rol `organizador` no se puede asignar desde la API. Los coordinadores los asciende el organizador desde el **Panel administrativo**.

## Usarlo en GitHub Codespaces

1. Instala y arranca el back-end como arriba (`npm start`).
2. En la pestaña **Puertos**, pon el puerto **3000** en **Público**.
3. Sirve el front-end con Live Server (puerto 5500).
4. En `backend/.env`, `CLIENT_URL` debe ser `https://NOMBRE-DEL-CODESPACE-5500.app.github.dev` (el nombre se ve con `echo $CODESPACE_NAME`). El cliente detecta solo que está en Codespaces y apunta a la URL del puerto 3000.

## Seguridad

- Contraseñas guardadas como hash con bcrypt; el campo no se devuelve en las consultas.
- Tokens JWT firmados (HS256) de corta duración, con aviso y opción de renovar antes de que venzan.
- Autorización en el servidor con el middleware `permitirRoles`; ocultar botones en el cliente es solo comodidad.
- El rol nunca se toma del cuerpo del registro.
- Mensaje genérico "Credenciales inválidas" y límite de intentos de login y registro por IP.
- Validación de datos en cliente y servidor, y códigos HTTP coherentes (400, 401, 403, 404, 409).
- `helmet` para cabeceras de seguridad, CORS restringido al origen del cliente y texto de la API escapado antes de mostrarlo (contra XSS).
- Secretos solo en variables de entorno.

## Accesibilidad

El cliente sigue criterios de WCAG 2.2: navegación completa por teclado, enlace para saltar al contenido, etiquetas y errores en formularios, foco visible, contraste, adaptación a pantallas pequeñas y aviso antes de que venza la sesión.

## Documentación

- [Lista de características (FDD)](docs/lista-de-caracteristicas.md)
- [Modelo general](docs/modelo-general.md)
- [Roles y permisos](docs/roles-y-permisos.md)
- [API REST](docs/api.md)

## Limitaciones conocidas

- La **Biblioteca de guías** muestra contenido de ejemplo, sin base de datos.
- Cerrar sesión elimina el token en el cliente (la API con JWT no guarda sesiones).
- El campo "integrantes" de una huerta se escribe a mano.
- El rol viaja dentro del token: un cambio de rol se nota cuando el usuario vuelve a iniciar sesión (o al renovar la sesión).

## Versión entregada

Etiqueta `v1.0`.