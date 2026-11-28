const router = require('express').Router();
const eventos = require('../controllers/eventos.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

router.use(verificarToken);

const gestion = permitirRoles('coordinador', 'organizador');

// Cualquier usuario con sesión puede ver el calendario
router.get('/', eventos.listar);

// Solo coordinadores y organizador gestionan
router.post('/', gestion, eventos.crear);
router.put('/:id', gestion, eventos.actualizar);
router.delete('/:id', gestion, eventos.eliminar);

module.exports = router;