const { Schema, model } = require('mongoose');

const eventoSchema = new Schema(
  {
    tipo: { type: String, enum: ['Siembra', 'Cosecha'], required: true },
    cultivo: { type: String, required: true, trim: true, maxlength: 60 },
    fecha: { type: Date, required: true },
    lote: { type: String, enum: ['Lote A', 'Lote B', 'Lote C'], default: 'Lote A' },
    huerta: { type: Schema.Types.ObjectId, ref: 'Huerta', required: true },
    creadoPor: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
  },
  { timestamps: true }
);

module.exports = model('Evento', eventoSchema);