require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./src/db');

const rutasUsuarios = require('./src/routes/usuarios');
const rutasProyectos = require('./src/routes/proyectos');
const rutasTareas = require('./src/routes/tareas');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Ruta de prueba: verifica la conexión con la base de datos
app.get('/api/prueba', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT NOW() AS hora');
    res.json({ mensaje: 'Conexión exitosa con PostgreSQL', hora: resultado.rows[0].hora });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'No se pudo conectar a la base de datos' });
  }
});

// Rutas de la API
app.use('/api/usuarios', rutasUsuarios);
app.use('/api/proyectos', rutasProyectos);
app.use('/api/tareas', rutasTareas);

// Ruta no encontrada
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.listen(PORT, () => {
  console.log(`Servidor SAVÉA corriendo en http://localhost:${PORT}`);
});