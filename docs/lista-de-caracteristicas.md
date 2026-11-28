# Lista de características (FDD)

Cada característica sigue la plantilla de FDD: **acción + resultado + objeto**. El recurso principal es la **actividad** de la huerta; además se implementaron otros conjuntos.

> Antes de entregar: completar la columna **Responsable** con los nombres reales. Las columnas **Rama / commit** deben llenarse solo con ramas y commits que existan en el historial; si no existen, dejar "—".

Estados: **Terminada** (probada de extremo a extremo con `curl` y en la interfaz).

## Conjunto A: Gestión de actividades (recurso principal)

| ID | Característica | Conjunto | Responsable | Estado | Código | Rama / commit |
|---|---|---|---|---|---|---|
| A1 | Listar las actividades | A | _Integrante_ | Terminada | `GET /api/actividades` · `actividades.controller.js` (`listar`) | — |
| A2 | Consultar el detalle de una actividad | A | _Integrante_ | Terminada | `GET /api/actividades/:id` (`obtener`) | — |
| A3 | Crear una actividad | A | _Integrante_ | Terminada | `POST /api/actividades` (`crear`), formulario en `js/script.js` | — |
| A4 | Modificar los datos de una actividad | A | _Integrante_ | Terminada | `PUT /api/actividades/:id` (`actualizar`) | — |
| A5 | Eliminar una actividad | A | _Integrante_ | Terminada | `DELETE /api/actividades/:id` (`eliminar`) | — |

## Conjunto B: Autenticación

| ID | Característica | Conjunto | Responsable | Estado | Código | Rama / commit |
|---|---|---|---|---|---|---|
| B1 | Registrar un usuario | B | _Integrante_ | Terminada | `POST /api/auth/registro` · `auth.controller.js` (`registrar`) | — |
| B2 | Iniciar la sesión de un usuario (JWT) | B | _Integrante_ | Terminada | `POST /api/auth/login` (`login`) · `utils/jwt.js` | — |
| B3 | Consultar el perfil del usuario autenticado | B | _Integrante_ | Terminada | `GET /api/auth/perfil` · `verificarToken` | — |
| B4 | Cerrar la sesión de un usuario | B | _Integrante_ | Terminada | Botón "Cerrar sesión": elimina el token en el cliente (`cerrarSesion` en `js/script.js`) | — |

## Conjunto C: Autorización

| ID | Característica | Conjunto | Responsable | Estado | Código | Rama / commit |
|---|---|---|---|---|---|---|
| C1 | Restringir la creación, modificación y eliminación de actividades a coordinadores y organizador | C | _Integrante_ | Terminada | `permitirRoles('coordinador','organizador')` en `actividades.routes.js` | — |
| C2 | Restringir a cada usuario el acceso a sus propios recursos | C | _Integrante_ | Terminada | La asistencia a una actividad solo afecta al usuario del token (`asistir`, `cancelarAsistencia`) | — |
| C3 | Adaptar las opciones de la interfaz según el rol del usuario | C | _Integrante_ | Terminada | `aplicarRol()` y `esCoordinador()` en `js/script.js` | — |

## Características adicionales

| ID | Característica | Conjunto | Responsable | Estado | Código | Rama / commit |
|---|---|---|---|---|---|---|
| D1 | Listar las huertas | D (Huertas) | _Integrante_ | Terminada | `GET /api/huertas` | — |
| D2 | Consultar el detalle de una huerta | D | _Integrante_ | Terminada | `GET /api/huertas/:id` | — |
| D3 | Crear una huerta | D | _Integrante_ | Terminada | `POST /api/huertas` (coordinador y organizador) | — |
| D4 | Modificar los datos de una huerta | D | _Integrante_ | Terminada | `PUT /api/huertas/:id` | — |
| D5 | Eliminar una huerta | D | _Integrante_ | Terminada | `DELETE /api/huertas/:id` | — |
| E1 | Listar los eventos de siembra y cosecha de un mes | E (Calendario) | _Integrante_ | Terminada | `GET /api/eventos?mes=AAAA-MM&huerta=id` | — |
| E2 | Crear, modificar y eliminar un evento del calendario | E | _Integrante_ | Terminada | `POST`, `PUT`, `DELETE /api/eventos` (coordinador y organizador) | — |
| F1 | Listar y consultar los temas del foro | F (Foro) | _Integrante_ | Terminada | `GET /api/temas`, `GET /api/temas/:id` | — |
| F2 | Crear un tema y responder | F | _Integrante_ | Terminada | `POST /api/temas`, `POST /api/temas/:id/respuestas` (cualquier usuario con sesión) | — |
| F3 | Moderar el foro eliminando temas y respuestas | F | _Integrante_ | Terminada | `DELETE /api/temas/:id` y `/respuestas/:rid` (coordinador y organizador) | — |
| G1 | Listar los usuarios | G (Usuarios) | _Integrante_ | Terminada | `GET /api/usuarios` | — |
| G2 | Crear, modificar y eliminar un usuario | G | _Integrante_ | Terminada | `POST`, `PUT`, `DELETE /api/usuarios` | — |
| G3 | Cambiar el rol de un usuario | G | _Integrante_ | Terminada | `PUT /api/usuarios/:id/rol` (solo organizador) | — |
| H1 | Confirmar y cancelar la asistencia a una actividad | H (Asistencia) | _Integrante_ | Terminada | `POST` y `DELETE /api/actividades/:id/asistir` | — |
| H2 | Renovar la sesión antes de que venza | H | _Integrante_ | Terminada | `POST /api/auth/renovar` y `vigilarSesion()` | — |
