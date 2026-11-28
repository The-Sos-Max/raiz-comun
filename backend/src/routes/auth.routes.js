const router = require('express').Router();
const { registrar, login, perfil } = require('../controllers/auth.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.post('/registro', registrar);
router.post('/login', login);
router.get('/perfil', verificarToken, perfil); // ruta protegida
router.post('/renovar', verificarToken, require('../controllers/auth.controller').renovar); // extender la sesión

module.exports = router;