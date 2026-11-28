const { Schema, model } = require('mongoose');

const huertaSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true, unique: true },
    localidad: { type: String, required: true, trim: true },
    tipos: [{ type: String, trim: true }],
    estado: { type: String, enum: ['Activa', 'En revisión'], default: 'Activa' },
    integrantes: { type: Number, min: 0, default: 1 },
    creadoPor: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
  },
  { timestamps: true }
);

module.exports = model('Huerta', huertaSchema);