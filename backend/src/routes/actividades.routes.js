const router = require('express').Router();
const actividades = require('../controllers/actividades.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

router.use(verificarToken);

const gestion = permitirRoles('coordinador', 'organizador');

// Cualquier usuario con sesión
router.get('/', actividades.listar);
router.post('/:id/asistir', actividades.asistir);
router.delete('/:id/asistir', actividades.cancelarAsistencia);

// Solo coordinadores y organizador
router.post('/', gestion, actividades.crear);
router.put('/:id', gestion, actividades.actualizar);
router.delete('/:id', gestion, actividades.eliminar);

module.exports = router;