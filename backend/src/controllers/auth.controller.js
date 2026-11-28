const Usuario = require('../models/Usuario');
const { generarToken } = require('../utils/jwt');

const datosPublicos = (u) => ({
  id: u._id,
  nombre: u.nombre,
  email: u.email,
  rol: u.rol,
});

exports.registrar = async (req, res) => {
  try {
    const { nombre, email, password } = req.body;

    if (!nombre || !email || !password) {
      return res
        .status(400)
        .json({ mensaje: 'Nombre, email y contraseña son obligatorios' });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ mensaje: 'La contraseña debe tener al menos 8 caracteres' });
    }

    const existe = await Usuario.findOne({ email });
    if (existe) {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    // El rol NO se toma del body: de lo contrario cualquiera se haría admin
    const usuario = await Usuario.create({ nombre, email, password });

    res.status(201).json({
      usuario: datosPublicos(usuario),
      token: generarToken(usuario),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ mensaje: 'Email y contraseña son obligatorios' });
    }

    // select('+password') porque el campo está oculto por defecto
    const usuario = await Usuario.findOne({ email }).select('+password');

    // Mensaje genérico: no revela si falló el correo o la contraseña
    const valido = usuario && (await usuario.compararPassword(password));
    if (!valido) {
      return res.status(401).json({ mensaje: 'Credenciales inválidas' });
    }

    res.json({
      usuario: datosPublicos(usuario),
      token: generarToken(usuario),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

exports.perfil = async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuario.id);
    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }
    res.json(datosPublicos(usuario));
  } catch (error) {
    res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

// Renueva el token mientras la sesión sigue vigente (permite extender el tiempo)
exports.renovar = async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuario.id);
    if (!usuario) {
      return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    }
    res.json({ usuario: datosPublicos(usuario), token: generarToken(usuario) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};