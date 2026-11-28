const mongoose = require('mongoose');
const Usuario = require('../models/Usuario');

const datosPublicos = (u) => ({
  id: u._id,
  nombre: u.nombre,
  email: u.email,
  rol: u.rol,
  creado: u.createdAt,
});

// Busca el usuario del parámetro :id; responde 400 o 404 si no se puede
const buscarUsuario = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ mensaje: 'Identificador inválido' });
    return null;
  }
  const usuario = await Usuario.findById(req.params.id);
  if (!usuario) {
    res.status(404).json({ mensaje: 'Usuario no encontrado' });
    return null;
  }
  return usuario;
};

exports.listar = async (req, res) => {
  try {
    const usuarios = await Usuario.find().sort({ createdAt: -1 });
    res.json(usuarios.map(datosPublicos));
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

exports.crear = async (req, res) => {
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
    if (await Usuario.findOne({ email: email.toLowerCase().trim() })) {
      return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    // El rol no se toma del body: todo usuario nuevo es vecino
    const usuario = await Usuario.create({ nombre, email, password });
    res.status(201).json(datosPublicos(usuario));
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

exports.actualizar = async (req, res) => {
  try {
    const usuario = await buscarUsuario(req, res);
    if (!usuario) return;

    // Solo el propio organizador puede editar su cuenta
    if (usuario.rol === 'organizador' && usuario._id.toString() !== req.usuario.id) {
      return res
        .status(403)
        .json({ mensaje: 'No se puede modificar al organizador' });
    }

    const { nombre, email } = req.body;
    if (nombre) usuario.nombre = nombre;
    if (email) {
      const correo = email.toLowerCase().trim();
      const repetido = await Usuario.findOne({ email: correo, _id: { $ne: usuario._id } });
      if (repetido) {
        return res.status(409).json({ mensaje: 'El correo ya está registrado' });
      }
      usuario.email = correo;
    }

    await usuario.save();
    res.json(datosPublicos(usuario));
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

exports.eliminar = async (req, res) => {
  try {
    const usuario = await buscarUsuario(req, res);
    if (!usuario) return;

    if (usuario.rol === 'organizador') {
      return res
        .status(403)
        .json({ mensaje: 'No se puede eliminar al organizador' });
    }
    if (usuario._id.toString() === req.usuario.id) {
      return res
        .status(400)
        .json({ mensaje: 'No puedes eliminar tu propia cuenta' });
    }

    await usuario.deleteOne();
    res.json({ mensaje: 'Usuario eliminado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

// Solo el organizador: ascender a coordinador o regresar a vecino
exports.cambiarRol = async (req, res) => {
  try {
    const { rol } = req.body;
    if (!['vecino', 'coordinador'].includes(rol)) {
      return res
        .status(400)
        .json({ mensaje: "El rol debe ser 'vecino' o 'coordinador'" });
    }

    const usuario = await buscarUsuario(req, res);
    if (!usuario) return;

    if (usuario.rol === 'organizador') {
      return res
        .status(403)
        .json({ mensaje: 'No se puede cambiar el rol del organizador' });
    }

    usuario.rol = rol;
    await usuario.save();
    res.json(datosPublicos(usuario));
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};