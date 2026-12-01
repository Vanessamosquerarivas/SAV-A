const express = require('express');
const pool = require('../db');
const router = express.Router();

// GET /api/usuarios -> consultar todos los usuarios
router.get('/', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT * FROM usuarios ORDER BY id');
    res.json(resultado.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar los usuarios' });
  }
});

// POST /api/usuarios -> registrar un usuario
router.post('/', async (req, res) => {
  const { nombre, correo } = req.body || {};

  if (!nombre || !correo) {
    return res.status(400).json({ error: 'El nombre y el correo son obligatorios' });
  }

  try {
    const resultado = await pool.query(
      'INSERT INTO usuarios (nombre, correo) VALUES ($1, $2) RETURNING *',
      [nombre, correo]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (error) {
    // 23505 = el correo ya existe (UNIQUE)
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Ya existe un usuario con ese correo' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al registrar el usuario' });
  }
});

module.exports = router;