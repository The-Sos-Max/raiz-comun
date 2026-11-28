require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const app = express();

// Detrás del proxy de Codespaces: necesario para identificar bien la IP de cada visitante
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// Máximo 20 intentos de login o registro por IP cada 15 minutos
const limiteAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: 'Demasiados intentos. Espera 15 minutos e intenta de nuevo.' },
});
app.use('/api/auth/login', limiteAuth);
app.use('/api/auth/registro', limiteAuth);

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/usuarios', require('./routes/usuarios.routes'));
app.use('/api/actividades', require('./routes/actividades.routes'));
app.use('/api/huertas', require('./routes/huertas.routes'));
app.use('/api/eventos', require('./routes/eventos.routes'));
app.use('/api/temas', require('./routes/temas.routes'));

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    app.listen(process.env.PORT, () =>
      console.log(`API en http://localhost:${process.env.PORT}`)
    );
  })
  .catch((err) => console.error('Error de conexión a MongoDB:', err));