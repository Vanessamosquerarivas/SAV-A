const express = require('express');
const pool = require('../db');
const router = express.Router();

const ESTADOS = ['pendiente', 'en progreso', 'completada'];
const PRIORIDADES = ['baja', 'media', 'alta'];

// GET /api/tareas -> consultar tareas
// Filtros opcionales: ?proyecto_id=1&estado=pendiente&prioridad=alta
router.get('/', async (req, res) => {
  const { proyecto_id, estado, prioridad } = req.query;

  try {
    let sql = `
      SELECT t.id, t.nombre, t.descripcion, t.proyecto_id,
             p.nombre AS proyecto_nombre, t.estado, t.prioridad,
             TO_CHAR(t.fecha_vencimiento, 'YYYY-MM-DD') AS fecha_vencimiento,
             t.fecha_creacion
      FROM tareas t
      JOIN proyectos p ON p.id = t.proyecto_id`;
    const condiciones = [];
    const valores = [];

    if (proyecto_id) {
      valores.push(proyecto_id);
      condiciones.push(`t.proyecto_id = $${valores.length}`);
    }
    if (estado) {
      valores.push(estado);
      condiciones.push(`t.estado = $${valores.length}`);
    }
    if (prioridad) {
      valores.push(prioridad);
      condiciones.push(`t.prioridad = $${valores.length}`);
    }

    if (condiciones.length > 0) {
      sql += ' WHERE ' + condiciones.join(' AND ');
    }
    sql += ' ORDER BY t.id DESC';

    const resultado = await pool.query(sql, valores);
    res.json(resultado.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar las tareas' });
  }
});

// POST /api/tareas -> crear una tarea
router.post('/', async (req, res) => {
  const { nombre, descripcion, proyecto_id, estado, prioridad, fecha_vencimiento } = req.body || {};

  if (!nombre || !proyecto_id) {
    return res.status(400).json({ error: 'El nombre y el proyecto_id son obligatorios' });
  }
  if (estado && !ESTADOS.includes(estado)) {
    return res.status(400).json({ error: 'Estado inválido. Use: pendiente, en progreso o completada' });
  }
  if (prioridad && !PRIORIDADES.includes(prioridad)) {
    return res.status(400).json({ error: 'Prioridad inválida. Use: baja, media o alta' });
  }

  try {
    const resultado = await pool.query(
      `INSERT INTO tareas (nombre, descripcion, proyecto_id, estado, prioridad, fecha_vencimiento)
       VALUES ($1, $2, $3, COALESCE($4, 'pendiente'), COALESCE($5, 'media'), $6)
       RETURNING *`,
      [nombre, descripcion || null, proyecto_id, estado || null, prioridad || null, fecha_vencimiento || null]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (error) {
    if (error.code === '23503') {
      return res.status(400).json({ error: 'El proyecto indicado no existe' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al crear la tarea' });
  }
});

// PUT /api/tareas/:id -> actualizar una tarea (se envían todos los campos)
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion, proyecto_id, estado, prioridad, fecha_vencimiento } = req.body || {};

  if (isNaN(id)) {
    return res.status(400).json({ error: 'El id debe ser un número' });
  }
  if (!nombre || !proyecto_id || !estado || !prioridad) {
    return res.status(400).json({ error: 'Nombre, proyecto_id, estado y prioridad son obligatorios' });
  }
  if (!ESTADOS.includes(estado)) {
    return res.status(400).json({ error: 'Estado inválido. Use: pendiente, en progreso o completada' });
  }
  if (!PRIORIDADES.includes(prioridad)) {
    return res.status(400).json({ error: 'Prioridad inválida. Use: baja, media o alta' });
  }

  try {
    const resultado = await pool.query(
      `UPDATE tareas
       SET nombre = $1, descripcion = $2, proyecto_id = $3,
           estado = $4, prioridad = $5, fecha_vencimiento = $6
       WHERE id = $7
       RETURNING *`,
      [nombre, descripcion || null, proyecto_id, estado, prioridad, fecha_vencimiento || null, id]
    );
    if (resultado.rowCount === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    res.json(resultado.rows[0]);
  } catch (error) {
    if (error.code === '23503') {
      return res.status(400).json({ error: 'El proyecto indicado no existe' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar la tarea' });
  }
});

// DELETE /api/tareas/:id -> eliminar una tarea
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({ error: 'El id debe ser un número' });
  }

  try {
    const resultado = await pool.query('DELETE FROM tareas WHERE id = $1 RETURNING *', [id]);
    if (resultado.rowCount === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    res.json({ mensaje: 'Tarea eliminada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar la tarea' });
  }
});

module.exports = router;