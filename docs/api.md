# API REST

**Base:** `http://localhost:3000/api` · Formato: JSON.

## Convenciones

- **Autenticación:** las rutas protegidas exigen la cabecera `Authorization: Bearer <token>`. El token se obtiene en `/auth/registro` o `/auth/login` y dura 1 hora.
- **Errores:** siempre llegan como `{ "mensaje": "..." }` con un código HTTP coherente.

| Código | Cuándo ocurre |
|---|---|
| 200 | Operación correcta |
| 201 | Recurso creado |
| 400 | Datos inválidos o identificador mal formado |
| 401 | Sin token, token inválido o vencido, o credenciales incorrectas |
| 403 | Sesión válida, pero el rol no tiene permiso |
| 404 | El recurso no existe |
| 409 | Duplicado (correo ya registrado, nombre de huerta repetido) |
| 429 | Demasiados intentos de login o registro |
| 500 | Error del servidor |

**Roles:** `V` vecino · `C` coordinador · `O` organizador. "Sesión" = cualquier usuario autenticado.

## Autenticación (`/api/auth`)

| Método | Ruta | Autenticación | Roles | Descripción | Respuestas |
|---|---|---|---|---|---|
| POST | `/auth/registro` | No | — | Registra un usuario (siempre como vecino) | 201, 400, 409, 429 |
| POST | `/auth/login` | No | — | Inicia sesión y entrega el token | 200, 400, 401, 429 |
| GET | `/auth/perfil` | Sí | Sesión | Datos del usuario autenticado | 200, 401 |
| POST | `/auth/renovar` | Sí | Sesión | Entrega un token nuevo (extiende la sesión) | 200, 401 |

**Ejemplo: registro**

```http
POST /api/auth/registro
Content-Type: application/json

{ "nombre": "Camila Rodríguez", "email": "camila@correo.com", "password": "Clave1234" }
```

```json
201 Created
{
  "usuario": { "id": "6b05...", "nombre": "Camila Rodríguez", "email": "camila@correo.com", "rol": "vecino" },
  "token": "eyJhbGciOi..."
}
```

Aunque se envíe `"rol": "organizador"` en el cuerpo, el servidor lo ignora y la cuenta queda como `vecino`.

**Ejemplo: login con clave incorrecta**

```json
401 Unauthorized
{ "mensaje": "Credenciales inválidas" }
```

## Actividades (`/api/actividades`)

| Método | Ruta | Autenticación | Roles | Descripción | Respuestas |
|---|---|---|---|---|---|
| GET | `/actividades` | Sí | Sesión | Lista las actividades | 200, 401 |
| GET | `/actividades/:id` | Sí | Sesión | Detalle de una actividad | 200, 400, 401, 404 |
| POST | `/actividades` | Sí | C, O | Crea una actividad | 201, 400, 401, 403 |
| PUT | `/actividades/:id` | Sí | C, O | Modifica los campos enviados | 200, 400, 401, 403, 404 |
| DELETE | `/actividades/:id` | Sí | C, O | Elimina una actividad | 200, 400, 401, 403, 404 |
| POST | `/actividades/:id/asistir` | Sí | Sesión | Confirma la asistencia del usuario del token | 200, 400, 401, 404 |
| DELETE | `/actividades/:id/asistir` | Sí | Sesión | Quita la asistencia del usuario del token | 200, 400, 401, 404 |

**Ejemplo: crear una actividad**

```http
POST /api/actividades
Authorization: Bearer <token de coordinador u organizador>
Content-Type: application/json

{ "tipo": "Siembra", "descripcion": "Se sembraron 40 plántulas de lechuga", "huerta": "El Jardín de Todos" }
```

```json
201 Created
{
  "id": "6b05...",
  "tipo": "Siembra",
  "fecha": "2026-11-24T07:43:20.036Z",
  "descripcion": "Se sembraron 40 plántulas de lechuga",
  "huerta": "El Jardín de Todos",
  "creadoPor": { "id": "6b05...", "nombre": "Organizador Demo" },
  "asistentes": 0,
  "asistire": false
}
```

`tipo` admite: `Riego`, `Siembra`, `Cosecha`, `Compostaje`, `Mantenimiento`.

**Ejemplo: un vecino intenta crear una actividad**

```json
403 Forbidden
{ "mensaje": "No tiene permisos para realizar esta acción" }
```

**Ejemplo: sin token**

```json
401 Unauthorized
{ "mensaje": "Token no proporcionado" }
```

## Huertas (`/api/huertas`)

| Método | Ruta | Autenticación | Roles | Descripción | Respuestas |
|---|---|---|---|---|---|
| GET | `/huertas` | Sí | Sesión | Lista las huertas | 200, 401 |
| GET | `/huertas/:id` | Sí | Sesión | Detalle de una huerta | 200, 400, 401, 404 |
| POST | `/huertas` | Sí | C, O | Crea una huerta (`nombre`, `localidad`, `tipos[]`) | 201, 400, 401, 403, 409 |
| PUT | `/huertas/:id` | Sí | C, O | Modifica `nombre`, `localidad`, `tipos`, `estado` o `integrantes` | 200, 400, 401, 403, 404, 409 |
| DELETE | `/huertas/:id` | Sí | C, O | Elimina una huerta | 200, 400, 401, 403, 404 |

`estado` admite `Activa` o `En revisión`.

## Eventos del calendario (`/api/eventos`)

| Método | Ruta | Autenticación | Roles | Descripción | Respuestas |
|---|---|---|---|---|---|
| GET | `/eventos?mes=AAAA-MM&huerta=<id>` | Sí | Sesión | Eventos de un mes (ambos filtros son opcionales) | 200, 400, 401 |
| POST | `/eventos` | Sí | C, O | Crea un evento: `tipo` (`Siembra` o `Cosecha`), `cultivo`, `fecha` (`AAAA-MM-DD`), `lote`, `huerta` (id) | 201, 400, 401, 403, 404 |
| PUT | `/eventos/:id` | Sí | C, O | Modifica `tipo`, `cultivo`, `fecha` o `lote` | 200, 400, 401, 403, 404 |
| DELETE | `/eventos/:id` | Sí | C, O | Elimina un evento | 200, 400, 401, 403, 404 |

## Foro (`/api/temas`)

| Método | Ruta | Autenticación | Roles | Descripción | Respuestas |
|---|---|---|---|---|---|
| GET | `/temas` | Sí | Sesión | Lista los temas (el de actividad más reciente primero) | 200, 401 |
| GET | `/temas/:id` | Sí | Sesión | Tema con su mensaje y sus respuestas | 200, 400, 401, 404 |
| POST | `/temas` | Sí | Sesión | Crea un tema: `titulo`, `mensaje`, `huerta` (id) | 201, 400, 401, 404 |
| POST | `/temas/:id/respuestas` | Sí | Sesión | Responde un tema: `texto` | 201, 400, 401, 404 |
| DELETE | `/temas/:id` | Sí | C, O | Elimina un tema | 200, 400, 401, 403, 404 |
| DELETE | `/temas/:id/respuestas/:rid` | Sí | C, O | Elimina una respuesta | 200, 400, 401, 403, 404 |

## Usuarios (`/api/usuarios`)

| Método | Ruta | Autenticación | Roles | Descripción | Respuestas |
|---|---|---|---|---|---|
| GET | `/usuarios` | Sí | C, O | Lista los usuarios (sin contraseñas) | 200, 401, 403 |
| POST | `/usuarios` | Sí | C, O | Crea un usuario (`nombre`, `email`, `password`); siempre vecino | 201, 400, 401, 403, 409 |
| PUT | `/usuarios/:id` | Sí | C, O | Modifica `nombre` y `email`; nadie puede modificar al organizador | 200, 400, 401, 403, 404, 409 |
| DELETE | `/usuarios/:id` | Sí | C, O | Elimina un usuario; no se puede eliminar al organizador ni a uno mismo | 200, 400, 401, 403, 404 |
| PUT | `/usuarios/:id/rol` | Sí | **O** | Cambia el rol a `vecino` o `coordinador` | 200, 400, 401, 403, 404 |

**Ejemplo: ascender a coordinador**

```http
PUT /api/usuarios/6b05.../rol
Authorization: Bearer <token del organizador>
Content-Type: application/json

{ "rol": "coordinador" }
```

```json
200 OK
{ "id": "6b05...", "nombre": "Vecino Demo", "email": "vecino@demo.com", "rol": "coordinador", "creado": "2026-11-24T06:52:27.861Z" }
```

Un intento de enviar `{ "rol": "organizador" }` responde `400` con `El rol debe ser 'vecino' o 'coordinador'`.

## Probar con curl

```bash
# Iniciar sesión y guardar el token
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"organizador@demo.com","password":"Demo12345"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).token")

# Ruta protegida
curl -i http://localhost:3000/api/auth/perfil -H "Authorization: Bearer $TOKEN"
```
