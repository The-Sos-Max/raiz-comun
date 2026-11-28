const mongoose = require('mongoose');
const Actividad = require('../models/Actividad');

// Forma en que se entrega una actividad al cliente
const formato = (a, usuarioId) => ({
  id: a._id,
  tipo: a.tipo,
  fecha: a.fecha,
  descripcion: a.descripcion,
  huerta: a.huerta,
  creadoPor: a.creadoPor ? { id: a.creadoPor._id, nombre: a.creadoPor.nombre } : null,
  asistentes: a.asistentes.length,
  asistire: a.asistentes.some((id) => id.toString() === usuarioId),
});

const idValido = (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ mensaje: 'Identificador inválido' });
    return false;
  }
  return true;
};

const manejarError = (res, error) => {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ mensaje: 'Datos inválidos: revisa tipo, fecha y descripción' });
  }
  console.error(error);
  res.status(500).json({ mensaje: 'Error en el servidor' });
};

exports.listar = async (req, res) => {
  try {
    const actividades = await Actividad.find()
      .sort({ fecha: -1 })
      .populate('creadoPor', 'nombre');
    res.json(actividades.map((a) => formato(a, req.usuario.id)));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.crear = async (req, res) => {
  try {
    const { tipo, fecha, descripcion, huerta } = req.body;
    if (!tipo || !descripcion) {
      return res.status(400).json({ mensaje: 'Tipo y descripción son obligatorios' });
    }
    const actividad = await Actividad.create({
      tipo,
      fecha,
      descripcion,
      huerta,
      creadoPor: req.usuario.id,
    });
    await actividad.populate('creadoPor', 'nombre');
    res.status(201).json(formato(actividad, req.usuario.id));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.actualizar = async (req, res) => {
  try {
    if (!idValido(req, res)) return;
    const actividad = await Actividad.findById(req.params.id);
    if (!actividad) {
      return res.status(404).json({ mensaje: 'Actividad no encontrada' });
    }

    const { tipo, fecha, descripcion, huerta } = req.body;
    if (tipo) actividad.tipo = tipo;
    if (fecha) actividad.fecha = fecha;
    if (descripcion) actividad.descripcion = descripcion;
    if (huerta !== undefined) actividad.huerta = huerta;

    await actividad.save();
    await actividad.populate('creadoPor', 'nombre');
    res.json(formato(actividad, req.usuario.id));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.eliminar = async (req, res) => {
  try {
    if (!idValido(req, res)) return;
    const actividad = await Actividad.findByIdAndDelete(req.params.id);
    if (!actividad) {
      return res.status(404).json({ mensaje: 'Actividad no encontrada' });
    }
    res.json({ mensaje: 'Actividad eliminada' });
  } catch (error) {
    manejarError(res, error);
  }
};

// "Sí quiero estar": $addToSet agrega el id solo si no estaba (no se duplica)
exports.asistir = async (req, res) => {
  try {
    if (!idValido(req, res)) return;
    const actividad = await Actividad.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { asistentes: req.usuario.id } },
      { new: true }
    ).populate('creadoPor', 'nombre');
    if (!actividad) {
      return res.status(404).json({ mensaje: 'Actividad no encontrada' });
    }
    res.json(formato(actividad, req.usuario.id));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.cancelarAsistencia = async (req, res) => {
  try {
    if (!idValido(req, res)) return;
    const actividad = await Actividad.findByIdAndUpdate(
      req.params.id,
      { $pull: { asistentes: req.usuario.id } },
      { new: true }
    ).populate('creadoPor', 'nombre');
    if (!actividad) {
      return res.status(404).json({ mensaje: 'Actividad no encontrada' });
    }
    res.json(formato(actividad, req.usuario.id));
  } catch (error) {
    manejarError(res, error);
  }
};