const mongoose = require('mongoose');
const Huerta = require('../models/Huerta');

const formato = (h) => ({
  id: h._id,
  nombre: h.nombre,
  localidad: h.localidad,
  tipos: h.tipos,
  estado: h.estado,
  integrantes: h.integrantes,
  creada: h.createdAt,
});

const limpiarTipos = (tipos) =>
  (Array.isArray(tipos) ? tipos : []).map((t) => String(t).trim()).filter(Boolean);

const manejarError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({ mensaje: 'Ya existe una huerta con ese nombre' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res
      .status(400)
      .json({ mensaje: 'Datos inválidos: revisa nombre, localidad, estado e integrantes' });
  }
  console.error(error);
  res.status(500).json({ mensaje: 'Error en el servidor' });
};

const idValido = (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ mensaje: 'Identificador inválido' });
    return false;
  }
  return true;
};

exports.listar = async (req, res) => {
  try {
    const huertas = await Huerta.find().sort({ createdAt: 1 });
    res.json(huertas.map(formato));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.crear = async (req, res) => {
  try {
    const { nombre, localidad, tipos } = req.body;
    if (!nombre || !localidad) {
      return res.status(400).json({ mensaje: 'Nombre y localidad son obligatorios' });
    }
    const huerta = await Huerta.create({
      nombre,
      localidad,
      tipos: limpiarTipos(tipos),
      creadoPor: req.usuario.id,
    });
    res.status(201).json(formato(huerta));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.actualizar = async (req, res) => {
  try {
    if (!idValido(req, res)) return;
    const huerta = await Huerta.findById(req.params.id);
    if (!huerta) {
      return res.status(404).json({ mensaje: 'Huerta no encontrada' });
    }

    const { nombre, localidad, tipos, estado, integrantes } = req.body;
    if (nombre) huerta.nombre = nombre;
    if (localidad) huerta.localidad = localidad;
    if (tipos !== undefined) huerta.tipos = limpiarTipos(tipos);
    if (estado) huerta.estado = estado;
    if (integrantes !== undefined) huerta.integrantes = integrantes;

    await huerta.save();
    res.json(formato(huerta));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.eliminar = async (req, res) => {
  try {
    if (!idValido(req, res)) return;
    const huerta = await Huerta.findByIdAndDelete(req.params.id);
    if (!huerta) {
      return res.status(404).json({ mensaje: 'Huerta no encontrada' });
    }
    res.json({ mensaje: 'Huerta eliminada' });
  } catch (error) {
    manejarError(res, error);
  }
};