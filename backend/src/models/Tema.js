const { Schema, model } = require('mongoose');

const respuestaSchema = new Schema(
  {
    autor: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
    texto: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

const temaSchema = new Schema(
  {
    titulo: { type: String, required: true, trim: true, maxlength: 120 },
    mensaje: { type: String, required: true, trim: true, maxlength: 2000 },
    huerta: { type: Schema.Types.ObjectId, ref: 'Huerta', required: true },
    autor: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
    respuestas: [respuestaSchema],
  },
  { timestamps: true }
);

module.exports = model('Tema', temaSchema);