const router = require('express').Router();
const usuarios = require('../controllers/usuarios.controller');
const { verificarToken, permitirRoles } = require('../middlewares/auth.middleware');

// Todas las rutas de este archivo exigen estar autenticado
router.use(verificarToken);

const gestion = permitirRoles('coordinador', 'organizador');

router.get('/', gestion, usuarios.listar);
router.post('/', gestion, usuarios.crear);
router.put('/:id', gestion, usuarios.actualizar);
router.delete('/:id', gestion, usuarios.eliminar);

// Solo el organizador decide quién es coordinador
router.put('/:id/rol', permitirRoles('organizador'), usuarios.cambiarRol);

module.exports = router;