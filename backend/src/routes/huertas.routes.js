const router = require('express').Router();
const huertas = require('../controllers/huertas.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

router.use(verificarToken);

const gestion = permitirRoles('coordinador', 'organizador');

// Cualquier usuario con sesión puede ver las huertas
router.get('/', huertas.listar);

// Solo coordinadores y organizador gestionan
router.post('/', gestion, huertas.crear);
router.put('/:id', gestion, huertas.actualizar);
router.delete('/:id', gestion, huertas.eliminar);

module.exports = router;