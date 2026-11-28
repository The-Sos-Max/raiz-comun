const { Schema, model } = require('mongoose');
const bcrypt = require('bcryptjs');

const usuarioSchema = new Schema(
  {
    nombre: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // select: false evita que el hash viaje en las consultas por defecto
    password: { type: String, required: true, minlength: 8, select: false },
    rol: {
      type: String,
      enum: ['vecino', 'coordinador', 'organizador'],
      default: 'vecino',
    },
  },
  { timestamps: true }
);

// Hash automático antes de guardar
usuarioSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

usuarioSchema.methods.compararPassword = function (passwordPlano) {
  return bcrypt.compare(passwordPlano, this.password);
};

module.exports = model('Usuario', usuarioSchema);