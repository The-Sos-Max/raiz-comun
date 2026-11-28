# Roles y permisos

## Roles

| Rol | Cómo se obtiene |
|---|---|
| **Vecino** | Automático al registrarse. El registro ignora cualquier rol que llegue en la petición. |
| **Coordinador** | Solo si el organizador asciende a un vecino desde el Panel administrativo. |
| **Organizador** | Es único. Se asigna a mano en la base de datos (o con `npm run seed`). Ninguna ruta de la API puede otorgarlo. |

## Matriz de permisos por operación

✅ permitido · ❌ 401 sin sesión · ⛔ 403 con sesión pero sin permiso

| Operación | Anónimo | Vecino | Coordinador | Organizador |
|---|---|---|---|---|
| Registrarse e iniciar sesión | ✅ | ✅ | ✅ | ✅ |
| Ver el propio perfil y renovar la sesión | ❌ | ✅ | ✅ | ✅ |
| Ver huertas, actividades, calendario y foro | ❌ | ✅ | ✅ | ✅ |
| Confirmar o cancelar la propia asistencia | ❌ | ✅ | ✅ | ✅ |
| Crear temas y responder en el foro | ❌ | ✅ | ✅ | ✅ |
| Crear, modificar y eliminar actividades | ❌ | ⛔ | ✅ | ✅ |
| Crear, modificar y eliminar huertas | ❌ | ⛔ | ✅ | ✅ |
| Crear, modificar y eliminar eventos del calendario | ❌ | ⛔ | ✅ | ✅ |
| Eliminar temas y respuestas (moderar) | ❌ | ⛔ | ✅ | ✅ |
| Listar, crear, modificar y eliminar usuarios | ❌ | ⛔ | ✅ | ✅ |
| Cambiar el rol de un usuario | ❌ | ⛔ | ⛔ | ✅ |

## Reglas adicionales

- Nadie puede modificar ni eliminar la cuenta del organizador (solo el propio organizador puede editar sus datos).
- Nadie puede eliminar su propia cuenta desde el panel.
- El organizador solo puede asignar los roles `vecino` y `coordinador`.
- Cada usuario solo puede marcar o quitar **su propia** asistencia: el servidor toma el id del token, nunca de lo que envíe el cliente.

## Cómo se aplica en el código

- **Autenticación:** el middleware `verificarToken` (`backend/src/middlewares/auth.middleware.js`) lee `Authorization: Bearer <token>`, verifica la firma y la expiración, y deja `req.usuario = { id, rol }`. Si falla responde **401**.
- **Autorización:** el middleware `permitirRoles(...)` del mismo archivo compara `req.usuario.rol` con la lista permitida. Si no está, responde **403**.
- **En las rutas:** el orden es siempre primero autenticar y después autorizar, por ejemplo `router.post('/', permitirRoles('coordinador', 'organizador'), actividades.crear)`, con `router.use(verificarToken)` al inicio del archivo.
- **En el cliente:** `aplicarRol()` y `esCoordinador()` (`frontend/js/script.js`) muestran u ocultan menú y botones. Es solo comodidad: la seguridad real está en el servidor.

## Limitación conocida

El rol viaja dentro del token. Si el organizador cambia el rol de un usuario, el cambio se nota cuando ese usuario inicia sesión de nuevo (o renueva la sesión); el token anterior sigue siendo válido hasta que venza (1 hora).
