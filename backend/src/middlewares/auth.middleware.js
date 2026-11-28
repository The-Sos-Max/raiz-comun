const jwt = require('jsonwebtoken');

exports.verificarToken = (req, res, next) => {
  const cabecera = req.headers.authorization || '';
  const [esquema, token] = cabecera.split(' ');

  if (esquema !== 'Bearer' || !token) {
    return res.status(401).json({ mensaje: 'Token no proporcionado' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
    req.usuario = { id: payload.sub, rol: payload.rol };
    next();
  } catch (error) {
    const mensaje =
      error.name === 'TokenExpiredError' ? 'Token expirado' : 'Token inválido';
    return res.status(401).json({ mensaje });
  }
};

// Fábrica de middlewares: permitirRoles('organizador') o permitirRoles('coordinador', 'organizador')
exports.permitirRoles =
  (...rolesPermitidos) =>
  (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({ mensaje: 'No autenticado' });
    }
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res
        .status(403)
        .json({ mensaje: 'No tiene permisos para realizar esta acción' });
    }
    next();
  };