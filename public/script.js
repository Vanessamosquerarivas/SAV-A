

const API = '/api';

// Datos que vienen del backend (PostgreSQL)
let usuarios = [];
let proyectos = [];
let tareasTodas = [];   // tareas del usuario (para el resumen)
let tareasVista = [];   // tareas con los filtros aplicados
let usuarioActual = ''; // id del usuario seleccionado

// ---------- Elementos de la página ----------
const selectUsuario = document.getElementById('selectUsuario');
const filtroProyecto = document.getElementById('filtroProyecto');
const filtroEstado = document.getElementById('filtroEstado');
const filtroPrioridad = document.getElementById('filtroPrioridad');
const listaProyectos = document.getElementById('listaProyectos');
const listaTareas = document.getElementById('listaTareas');

const dlgUsuario = document.getElementById('dlgUsuario');
const dlgProyecto = document.getElementById('dlgProyecto');
const dlgTarea = document.getElementById('dlgTarea');

// ---------- Funciones de ayuda ----------

// Hace una petición al backend y devuelve la respuesta en JSON
async function pedir(ruta, opciones = {}) {
  const respuesta = await fetch(API + ruta, {
    headers: { 'Content-Type': 'application/json' },
    ...opciones
  });
  const datos = await respuesta.json();
  if (!respuesta.ok) {
    throw new Error(datos.error || 'Ocurrió un error');
  }
  return datos;
}

// Evita que el texto escrito por el usuario se interprete como HTML
function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// Fecha de tipo DATE ("2026-12-15") -> "15/12/2026"
function fechaVencimiento(texto) {
  if (!texto) return 'Sin fecha';
  const [anio, mes, dia] = texto.slice(0, 10).split('-');
  return `${dia}/${mes}/${anio}`;
}

// Fecha de tipo TIMESTAMP -> "01/12/2026"
function fechaCreacion(texto) {
  return new Date(texto).toLocaleDateString('es-CO');
}

// Muestra un mensaje flotante
let temporizadorAviso;
function avisar(mensaje, tipo = 'ok') {
  const aviso = document.getElementById('aviso');
  aviso.textContent = mensaje;
  aviso.className = 'aviso visible' + (tipo === 'error' ? ' error' : '');
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.remove('visible'), 3500);
}

// ---------- Cargar datos desde el backend ----------

async function cargarUsuarios() {
  usuarios = await pedir('/usuarios');

  const existe = usuarios.some((u) => String(u.id) === usuarioActual);
  if (!existe) {
    usuarioActual = usuarios.length > 0 ? String(usuarios[0].id) : '';
  }
  pintarUsuarios();
}

async function cargarProyectos() {
  const consulta = usuarioActual ? `?usuario_id=${usuarioActual}` : '';
  proyectos = await pedir('/proyectos' + consulta);
  pintarSelectsProyecto();
  pintarProyectos();
}

async function cargarTareas() {
  const idsProyectos = proyectos.map((p) => p.id);

  // Todas las tareas del usuario (para el resumen del panel)
  const todas = await pedir('/tareas');
  tareasTodas = todas.filter((t) => idsProyectos.includes(t.proyecto_id));

  // Tareas con filtros: el filtrado lo hace el backend
  const parametros = new URLSearchParams();
  if (filtroProyecto.value) parametros.append('proyecto_id', filtroProyecto.value);
  if (filtroEstado.value) parametros.append('estado', filtroEstado.value);
  if (filtroPrioridad.value) parametros.append('prioridad', filtroPrioridad.value);

  const filtradas = await pedir('/tareas?' + parametros.toString());
  tareasVista = filtradas.filter((t) => idsProyectos.includes(t.proyecto_id));

  pintarTareas();
  pintarPanel();
}

async function refrescar() {
  try {
    await cargarProyectos();
    await cargarTareas();
  } catch (error) {
    avisar('Error: ' + error.message, 'error');
  }
}

// ---------- Mostrar datos en la página ----------

function pintarUsuarios() {
  let html = '<option value="">Todos los usuarios</option>';
  usuarios.forEach((u) => {
    html += `<option value="${u.id}">${esc(u.nombre)}</option>`;
  });
  selectUsuario.innerHTML = html;
  selectUsuario.value = usuarioActual;
}

function pintarSelectsProyecto() {
  // Filtro de proyectos (conserva la selección si todavía existe)
  const seleccionado = filtroProyecto.value;
  let html = '<option value="">Todos</option>';
  proyectos.forEach((p) => {
    html += `<option value="${p.id}">${esc(p.nombre)}</option>`;
  });
  filtroProyecto.innerHTML = html;
  filtroProyecto.value = proyectos.some((p) => String(p.id) === seleccionado) ? seleccionado : '';

  // Lista de proyectos dentro del formulario de tareas
  document.getElementById('tareaProyecto').innerHTML = proyectos
    .map((p) => `<option value="${p.id}">${esc(p.nombre)}</option>`)
    .join('');
}

function pintarPanel() {
  const usuario = usuarios.find((u) => String(u.id) === usuarioActual);
  document.getElementById('saludo').textContent = usuario
    ? `Hola, ${usuario.nombre}`
    : 'Bienvenida a SAVÉA';

  const contar = (estado) => tareasTodas.filter((t) => t.estado === estado).length;

  document.getElementById('totalProyectos').textContent = proyectos.length;
  document.getElementById('totalTareas').textContent = tareasTodas.length;
  document.getElementById('totalPendientes').textContent = contar('pendiente');
  document.getElementById('totalProgreso').textContent = contar('en progreso');
  document.getElementById('totalCompletadas').textContent = contar('completada');
}

function pintarProyectos() {
  if (proyectos.length === 0) {
    listaProyectos.innerHTML = `<div class="vacio">
      ${usuarios.length === 0
        ? 'Aún no hay usuarios. Presiona "+ Usuario" para registrarte.'
        : 'No hay proyectos todavía. Crea el primero con "+ Nuevo proyecto".'}
    </div>`;
    return;
  }

  listaProyectos.innerHTML = proyectos.map((p) => `
    <article class="tarjeta">
      <h3>${esc(p.nombre)}</h3>
      <p class="tarjeta__texto">${esc(p.descripcion) || 'Sin descripción'}</p>
      <p class="tarjeta__dato">Creado: ${fechaCreacion(p.fecha_creacion)} · ${p.total_tareas} tarea(s)</p>
      <div class="tarjeta__botones">
        <button class="btn btn--pequeno" data-accion="ver" data-id="${p.id}">Ver tareas</button>
        <button class="btn btn--secundario btn--pequeno" data-accion="editar" data-id="${p.id}">Editar</button>
        <button class="btn btn--peligro btn--pequeno" data-accion="eliminar" data-id="${p.id}">Eliminar</button>
      </div>
    </article>
  `).join('');
}

function pintarTareas() {
  if (tareasVista.length === 0) {
    listaTareas.innerHTML = '<div class="vacio">No hay tareas para mostrar.</div>';
    return;
  }

  const opcion = (valor, actual, texto) =>
    `<option value="${valor}" ${valor === actual ? 'selected' : ''}>${texto}</option>`;

  listaTareas.innerHTML = tareasVista.map((t) => `
    <article class="tarea">
      <div>
        <p class="tarea__proyecto">${esc(t.proyecto_nombre)}</p>
        <h3>${esc(t.nombre)}</h3>
        <p class="tarjeta__texto">${esc(t.descripcion) || 'Sin descripción'}</p>
        <p class="tarjeta__dato">
          Vence: ${fechaVencimiento(t.fecha_vencimiento)}
          <span class="insignia estado-${t.estado.replace(' ', '-')}">${t.estado}</span>
          <span class="insignia prioridad-${t.prioridad}">${t.prioridad}</span>
        </p>
      </div>
      <div class="tarea__controles">
        <select data-campo="estado" data-id="${t.id}" title="Cambiar estado">
          ${opcion('pendiente', t.estado, 'Pendiente')}
          ${opcion('en progreso', t.estado, 'En progreso')}
          ${opcion('completada', t.estado, 'Completada')}
        </select>
        <select data-campo="prioridad" data-id="${t.id}" title="Cambiar prioridad">
          ${opcion('baja', t.prioridad, 'Baja')}
          ${opcion('media', t.prioridad, 'Media')}
          ${opcion('alta', t.prioridad, 'Alta')}
        </select>
        <button class="btn btn--secundario btn--pequeno" data-accion="editar" data-id="${t.id}">Editar</button>
        <button class="btn btn--peligro btn--pequeno" data-accion="eliminar" data-id="${t.id}">Eliminar</button>
      </div>
    </article>
  `).join('');
}

// ---------- Usuarios ----------

selectUsuario.addEventListener('change', () => {
  usuarioActual = selectUsuario.value;
  filtroProyecto.value = '';
  refrescar();
});

document.getElementById('btnNuevoUsuario').addEventListener('click', () => {
  document.getElementById('formUsuario').reset();
  dlgUsuario.showModal();
});

document.getElementById('formUsuario').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const nuevo = await pedir('/usuarios', {
      method: 'POST',
      body: JSON.stringify({
        nombre: document.getElementById('usuarioNombre').value.trim(),
        correo: document.getElementById('usuarioCorreo').value.trim()
      })
    });
    dlgUsuario.close();
    usuarioActual = String(nuevo.id);
    await cargarUsuarios();
    await refrescar();
    avisar('Usuario registrado correctamente');
  } catch (error) {
    avisar(error.message, 'error');
  }
});

// ---------- Proyectos ----------

document.getElementById('btnNuevoProyecto').addEventListener('click', () => {
  if (!usuarioActual) {
    avisar('Primero selecciona o registra un usuario', 'error');
    return;
  }
  document.getElementById('formProyecto').reset();
  document.getElementById('proyectoId').value = '';
  document.getElementById('tituloFormProyecto').textContent = 'Nuevo proyecto';
  dlgProyecto.showModal();
});

document.getElementById('formProyecto').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('proyectoId').value;
  const datos = {
    nombre: document.getElementById('proyectoNombre').value.trim(),
    descripcion: document.getElementById('proyectoDescripcion').value.trim()
  };

  try {
    if (id) {
      await pedir(`/proyectos/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
    } else {
      datos.usuario_id = Number(usuarioActual);
      await pedir('/proyectos', { method: 'POST', body: JSON.stringify(datos) });
    }
    dlgProyecto.close();
    await refrescar();
    avisar(id ? 'Proyecto actualizado' : 'Proyecto creado');
  } catch (error) {
    avisar(error.message, 'error');
  }
});

listaProyectos.addEventListener('click', async (e) => {
  const boton = e.target.closest('button[data-accion]');
  if (!boton) return;

  const id = boton.dataset.id;
  const proyecto = proyectos.find((p) => String(p.id) === id);

  if (boton.dataset.accion === 'ver') {
    filtroProyecto.value = id;
    await cargarTareas();
    document.getElementById('tareas').scrollIntoView();
  }

  if (boton.dataset.accion === 'editar') {
    document.getElementById('proyectoId').value = proyecto.id;
    document.getElementById('proyectoNombre').value = proyecto.nombre;
    document.getElementById('proyectoDescripcion').value = proyecto.descripcion || '';
    document.getElementById('tituloFormProyecto').textContent = 'Editar proyecto';
    dlgProyecto.showModal();
  }

  if (boton.dataset.accion === 'eliminar') {
    if (!confirm(`¿Eliminar el proyecto "${proyecto.nombre}"? También se eliminarán sus tareas.`)) return;
    try {
      await pedir(`/proyectos/${id}`, { method: 'DELETE' });
      await refrescar();
      avisar('Proyecto eliminado');
    } catch (error) {
      avisar(error.message, 'error');
    }
  }
});

// ---------- Tareas ----------

document.getElementById('btnNuevaTarea').addEventListener('click', () => {
  if (proyectos.length === 0) {
    avisar('Primero crea un proyecto', 'error');
    return;
  }
  document.getElementById('formTarea').reset();
  document.getElementById('tareaId').value = '';
  document.getElementById('tituloFormTarea').textContent = 'Nueva tarea';
  dlgTarea.showModal();
});

document.getElementById('formTarea').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('tareaId').value;
  const datos = {
    nombre: document.getElementById('tareaNombre').value.trim(),
    descripcion: document.getElementById('tareaDescripcion').value.trim(),
    proyecto_id: Number(document.getElementById('tareaProyecto').value),
    estado: document.getElementById('tareaEstado').value,
    prioridad: document.getElementById('tareaPrioridad').value,
    fecha_vencimiento: document.getElementById('tareaFecha').value || null
  };

  try {
    if (id) {
      await pedir(`/tareas/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
    } else {
      await pedir('/tareas', { method: 'POST', body: JSON.stringify(datos) });
    }
    dlgTarea.close();
    await refrescar();
    avisar(id ? 'Tarea actualizada' : 'Tarea creada');
  } catch (error) {
    avisar(error.message, 'error');
  }
});

// Botones editar y eliminar de las tareas
listaTareas.addEventListener('click', async (e) => {
  const boton = e.target.closest('button[data-accion]');
  if (!boton) return;

  const id = boton.dataset.id;
  const tarea = tareasTodas.find((t) => String(t.id) === id);

  if (boton.dataset.accion === 'editar') {
    document.getElementById('tareaId').value = tarea.id;
    document.getElementById('tareaNombre').value = tarea.nombre;
    document.getElementById('tareaDescripcion').value = tarea.descripcion || '';
    document.getElementById('tareaProyecto').value = tarea.proyecto_id;
    document.getElementById('tareaEstado').value = tarea.estado;
    document.getElementById('tareaPrioridad').value = tarea.prioridad;
    document.getElementById('tareaFecha').value = tarea.fecha_vencimiento || '';
    document.getElementById('tituloFormTarea').textContent = 'Editar tarea';
    dlgTarea.showModal();
  }

  if (boton.dataset.accion === 'eliminar') {
    if (!confirm(`¿Eliminar la tarea "${tarea.nombre}"?`)) return;
    try {
      await pedir(`/tareas/${id}`, { method: 'DELETE' });
      await refrescar();
      avisar('Tarea eliminada');
    } catch (error) {
      avisar(error.message, 'error');
    }
  }
});

// Cambiar estado o prioridad directamente desde la lista
listaTareas.addEventListener('change', async (e) => {
  const selector = e.target.closest('select[data-campo]');
  if (!selector) return;

  const tarea = tareasTodas.find((t) => String(t.id) === selector.dataset.id);
  const datos = {
    nombre: tarea.nombre,
    descripcion: tarea.descripcion,
    proyecto_id: tarea.proyecto_id,
    estado: tarea.estado,
    prioridad: tarea.prioridad,
    fecha_vencimiento: tarea.fecha_vencimiento
  };
  datos[selector.dataset.campo] = selector.value;

  try {
    await pedir(`/tareas/${tarea.id}`, { method: 'PUT', body: JSON.stringify(datos) });
    await cargarTareas();
    avisar('Tarea actualizada');
  } catch (error) {
    avisar(error.message, 'error');
  }
});

// ---------- Filtros ----------

[filtroProyecto, filtroEstado, filtroPrioridad].forEach((filtro) => {
  filtro.addEventListener('change', () => {
    cargarTareas().catch((error) => avisar(error.message, 'error'));
  });
});

document.getElementById('btnLimpiarFiltros').addEventListener('click', () => {
  filtroProyecto.value = '';
  filtroEstado.value = '';
  filtroPrioridad.value = '';
  cargarTareas().catch((error) => avisar(error.message, 'error'));
});

// ---------- Cerrar ventanas con el botón Cancelar ----------

document.querySelectorAll('[data-cerrar]').forEach((boton) => {
  boton.addEventListener('click', () => boton.closest('dialog').close());
});

// ---------- Inicio ----------

async function iniciar() {
  try {
    await cargarUsuarios();
    await refrescar();
  } catch (error) {
    avisar('No se pudo conectar con el servidor: ' + error.message, 'error');
  }
}

iniciar();