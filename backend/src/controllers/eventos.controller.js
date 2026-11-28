const mongoose = require('mongoose');
const Evento = require('../models/Evento');
const Huerta = require('../models/Huerta');

const formato = (e) => ({
  id: e._id,
  tipo: e.tipo,
  cultivo: e.cultivo,
  fecha: e.fecha,
  lote: e.lote,
  huerta: e.huerta ? { id: e.huerta._id, nombre: e.huerta.nombre } : null,
});

// Acepta solo 'AAAA-MM-DD'. Se guarda a mediodía UTC para que la zona horaria no cambie el día
const leerFecha = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return null;
  const d = new Date(s + 'T12:00:00Z');
  return isNaN(d) ? null : d;
};

const manejarError = (res, error) => {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res
      .status(400)
      .json({ mensaje: 'Datos inválidos: revisa tipo, cultivo, fecha y lote' });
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

// GET /api/eventos?mes=2026-11&huerta=<id>
exports.listar = async (req, res) => {
  try {
    const filtro = {};

    if (req.query.mes) {
      const m = /^(\d{4})-(\d{2})$/.exec(String(req.query.mes));
      if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) {
        return res.status(400).json({ mensaje: "El mes debe tener la forma 'AAAA-MM'" });
      }
      const anio = Number(m[1]), mes = Number(m[2]);
      filtro.fecha = {
        $gte: new Date(Date.UTC(anio, mes - 1, 1)),
        $lt: new Date(Date.UTC(anio, mes, 1)),
      };
    }
    if (req.query.huerta) {
      if (!idValido(req.query.huerta, res)) return;
      filtro.huerta = req.query.huerta;
    }

    const eventos = await Evento.find(filtro).sort({ fecha: 1 }).populate('huerta', 'nombre');
    // Si una huerta fue eliminada, sus eventos dejan de mostrarse
    res.json(eventos.filter((e) => e.huerta).map(formato));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.crear = async (req, res) => {
  try {
    const { tipo, cultivo, fecha, lote, huerta } = req.body;
    if (!tipo || !cultivo || !fecha || !huerta) {
      return res
        .status(400)
        .json({ mensaje: 'Tipo, cultivo, fecha y huerta son obligatorios' });
    }
    const dia = leerFecha(fecha);
    if (!dia) {
      return res.status(400).json({ mensaje: "La fecha debe tener la forma 'AAAA-MM-DD'" });
    }
    if (!idValido(huerta, res)) return;
    if (!(await Huerta.exists({ _id: huerta }))) {
      return res.status(404).json({ mensaje: 'Huerta no encontrada' });
    }

    const evento = await Evento.create({
      tipo,
      cultivo,
      fecha: dia,
      lote,
      huerta,
      creadoPor: req.usuario.id,
    });
    await evento.populate('huerta', 'nombre');
    res.status(201).json(formato(evento));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.actualizar = async (req, res) => {
  try {
    if (!idValido(req.params.id, res)) return;
    const evento = await Evento.findById(req.params.id);
    if (!evento) {
      return res.status(404).json({ mensaje: 'Evento no encontrado' });
    }

    const { tipo, cultivo, fecha, lote } = req.body;
    if (tipo) evento.tipo = tipo;
    if (cultivo) evento.cultivo = cultivo;
    if (lote) evento.lote = lote;
    if (fecha) {
      const dia = leerFecha(fecha);
      if (!dia) {
        return res.status(400).json({ mensaje: "La fecha debe tener la forma 'AAAA-MM-DD'" });
      }
      evento.fecha = dia;
    }

    await evento.save();
    await evento.populate('huerta', 'nombre');
    res.json(formato(evento));
  } catch (error) {
    manejarError(res, error);
  }
};

exports.eliminar = async (req, res) => {
  try {
    if (!idValido(req.params.id, res)) return;
    const evento = await Evento.findByIdAndDelete(req.params.id);
    if (!evento) {
      return res.status(404).json({ mensaje: 'Evento no encontrado' });
    }
    res.json({ mensaje: 'Evento eliminado' });
  } catch (error) {
    manejarError(res, error);
  }
};