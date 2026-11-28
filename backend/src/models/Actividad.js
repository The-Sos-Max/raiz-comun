const { Schema, model } = require('mongoose');

const actividadSchema = new Schema(
  {
    tipo: {
      type: String,
      enum: ['Riego', 'Siembra', 'Cosecha', 'Compostaje', 'Mantenimiento'],
      required: true,
    },
    fecha: { type: Date, default: Date.now },
    descripcion: { type: String, required: true, trim: true, maxlength: 500 },
    huerta: { type: String, trim: true, default: '' },
    creadoPor: { type: Schema.Types.ObjectId, ref: 'Usuario', required: true },
    // Usuarios que confirmaron que van a asistir
    asistentes: [{ type: Schema.Types.ObjectId, ref: 'Usuario' }],
  },
  { timestamps: true }
);

module.exports = model('Actividad', actividadSchema);