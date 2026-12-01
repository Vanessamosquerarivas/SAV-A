const express = require('express');
const pool = require('../db');
const router = express.Router();

// GET /api/proyectos -> consultar proyectos (opcional: ?usuario_id=1)
router.get('/', async (req, res) => {
  const { usuario_id } = req.query;

  try {
    let sql = `
      SELECT p.id, p.nombre, p.descripcion, p.usuario_id,
             u.nombre AS usuario_nombre, p.fecha_creacion,
             (SELECT COUNT(*) FROM tareas t WHERE t.proyecto_id = p.id)::int AS total_tareas
      FROM proyectos p
      JOIN usuarios u ON u.id = p.usuario_id`;
    const valores = [];

    if (usuario_id) {
      valores.push(usuario_id);
      sql += ' WHERE p.usuario_id = $1';
    }
    sql += ' ORDER BY p.id DESC';

    const resultado = await pool.query(sql, valores);
    res.json(resultado.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar los proyectos' });
  }
});

// POST /api/proyectos -> crear un proyecto
router.post('/', async (req, res) => {
  const { nombre, descripcion, usuario_id } = req.body || {};

  if (!nombre || !usuario_id) {
    return res.status(400).json({ error: 'El nombre y el usuario_id son obligatorios' });
  }

  try {
    const resultado = await pool.query(
      'INSERT INTO proyectos (nombre, descripcion, usuario_id) VALUES ($1, $2, $3) RETURNING *',
      [nombre, descripcion || null, usuario_id]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (error) {
    // 23503 = el usuario no existe (llave foránea)
    if (error.code === '23503') {
      return res.status(400).json({ error: 'El usuario indicado no existe' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al crear el proyecto' });
  }
});

// PUT /api/proyectos/:id -> actualizar un proyecto
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion } = req.body || {};

  if (isNaN(id)) {
    return res.status(400).json({ error: 'El id debe ser un número' });
  }
  if (!nombre) {
    return res.status(400).json({ error: 'El nombre es obligatorio' });
  }

  try {
    const resultado = await pool.query(
      'UPDATE proyectos SET nombre = $1, descripcion = $2 WHERE id = $3 RETURNING *',
      [nombre, descripcion || null, id]
    );
    if (resultado.rowCount === 0) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    res.json(resultado.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar el proyecto' });
  }
});

// DELETE /api/proyectos/:id -> eliminar un proyecto (y sus tareas)
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({ error: 'El id debe ser un número' });
  }

  try {
    const resultado = await pool.query('DELETE FROM proyectos WHERE id = $1 RETURNING *', [id]);
    if (resultado.rowCount === 0) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    res.json({ mensaje: 'Proyecto eliminado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar el proyecto' });
  }
});

module.exports = router;