const mongoose = require('mongoose');
const Tema = require('../models/Tema');
const Huerta = require('../models/Huerta');

// Qué datos se traen de los usuarios y la huerta
const POBLAR = [
  { path: 'autor', select: 'nombre' },
  { path: 'huerta', select: 'nombre' },
  { path: 'respuestas.autor', select: 'nombre' },
];

const persona = (u) => (u ? { id: u._id, nombre: u.nombre } : null);

const resumen = (t) => ({
  id: t._id,
  titulo: t.titulo,
  huerta: t.huerta ? { id: t.huerta._id, nombre: t.huerta.nombre } : null,
  autor: persona(t.autor),
  numRespuestas: t.respuestas.length,
  creado: t.createdAt,
  actividad: t.updatedAt,
});

const detalle = (t) => ({
  ...resumen(t),
  mensaje: t.mensaje,
  respuestas: t.respuestas.map((r) => ({
    id: r._id,
    autor: persona(r.autor),
    texto: r.texto,
    creado: r.createdAt,
  })),
});

const manejarError = (res, error) => {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({
      mensaje: 'Datos inválidos: el título admite 120 caracteres, el mensaje 2000 y las respuestas 1000',
    });
  }
  console.error(error);
  res.status(500).json({ mensaje: 'Error en el servidor' });
};

const idValido = (id, res) => {
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
    res.status(400).json({ mensaje: 'Identificador inválido' });
    return false;
  }
  return true;
};

// Lista de temas, el de actividad más reciente primero
exports.listar = async (req, res) => {
  try {
    const temas = await Tema.find().sort({ updatedAt: -1 }).populate(POBLAR);
    res.json(temas.map(resumen));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.obtener = async (req, res) => {
  try {
    if (!idValido(req.params.id, res)) return;
    const tema = await Tema.findById(req.params.id).populate(POBLAR);
    if (!tema) {
      return res.status(404).json({ mensaje: 'Tema no encontrado' });
    }
    res.json(detalle(tema));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.crear = async (req, res) => {
  try {
    const { titulo, mensaje, huerta } = req.body;
    if (!titulo || !mensaje || !huerta) {
      return res
        .status(400)
        .json({ mensaje: 'Título, mensaje y huerta son obligatorios' });
    }
    if (!idValido(huerta, res)) return;
    if (!(await Huerta.exists({ _id: huerta }))) {
      return res.status(404).json({ mensaje: 'Huerta no encontrada' });
    }

    const tema = await Tema.create({ titulo, mensaje, huerta, autor: req.usuario.id });
    await tema.populate(POBLAR);
    res.status(201).json(detalle(tema));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.responder = async (req, res) => {
  try {
    if (!idValido(req.params.id, res)) return;
    const { texto } = req.body;
    if (!texto || typeof texto !== 'string' || !texto.trim()) {
      return res.status(400).json({ mensaje: 'La respuesta no puede estar vacía' });
    }

    const tema = await Tema.findById(req.params.id);
    if (!tema) {
      return res.status(404).json({ mensaje: 'Tema no encontrado' });
    }

    tema.respuestas.push({ autor: req.usuario.id, texto });
    await tema.save();
    await tema.populate(POBLAR);
    res.status(201).json(detalle(tema));
  } catch (error) {
    manejarError(res, error);
  }
};

// Moderación: solo coordinadores y organizador
exports.eliminar = async (req, res) => {
  try {
    if (!idValido(req.params.id, res)) return;
    const tema = await Tema.findByIdAndDelete(req.params.id);
    if (!tema) {
      return res.status(404).json({ mensaje: 'Tema no encontrado' });
    }
    res.json({ mensaje: 'Tema eliminado' });
  } catch (error) {
    manejarError(res, error);
  }
};

exports.eliminarRespuesta = async (req, res) => {
  try {
    if (!idValido(req.params.id, res) || !idValido(req.params.rid, res)) return;
    const tema = await Tema.findById(req.params.id);
    if (!tema) {
      return res.status(404).json({ mensaje: 'Tema no encontrado' });
    }
    const respuesta = tema.respuestas.id(req.params.rid);
    if (!respuesta) {
      return res.status(404).json({ mensaje: 'Respuesta no encontrada' });
    }
    respuesta.deleteOne();
    await tema.save();
    res.json({ mensaje: 'Respuesta eliminada' });
  } catch (error) {
    manejarError(res, error);
  }
};