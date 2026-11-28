const router = require('express').Router();
const temas = require('../controllers/temas.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

router.use(verificarToken);

const moderacion = permitirRoles('coordinador', 'organizador');

// Cualquier usuario con sesión: leer, crear temas y responder
router.get('/', temas.listar);
router.get('/:id', temas.obtener);
router.post('/', temas.crear);
router.post('/:id/respuestas', temas.responder);

// Solo coordinadores y organizador: moderar
router.delete('/:id', moderacion, temas.eliminar);
router.delete('/:id/respuestas/:rid', moderacion, temas.eliminarRespuesta);

module.exports = router;