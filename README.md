# SAVÉA - Gestor de tareas y proyectos

Aplicación web Full-Stack para organizar proyectos y tareas de forma sencilla,
visual y ordenada. Proyecto de la formación Tecnología en Análisis y Desarrollo
de Software (ADSO) del SENA.

## Tecnologías utilizadas

- **Frontend:** HTML5, CSS3, JavaScript y Fetch API
- **Backend:** Node.js, Express y la librería pg
- **Base de datos:** PostgreSQL
- **Despliegue:** Git, GitHub, Neon y Render

## Funcionalidades

- Registrar usuarios
- Crear, consultar, editar y eliminar proyectos
- Crear, consultar, editar y eliminar tareas
- Cambiar el estado (pendiente, en progreso, completada) y la prioridad (baja, media, alta)
- Filtrar tareas por proyecto, estado y prioridad
- Panel con resumen de proyectos y tareas

## Estructura de carpetas

```
savea/
├── database/
│   └── schema.sql        # Script de creación de las tablas
├── public/
│   ├── index.html        # Interfaz
│   ├── styles.css        # Estilos
│   └── script.js         # Lógica del frontend (fetch)
├── src/
│   ├── db.js             # Conexión a PostgreSQL
│   └── routes/
│       ├── usuarios.js
│       ├── proyectos.js
│       └── tareas.js
├── .env.example          # Ejemplo de variables de entorno
├── .gitignore
├── package.json
└── server.js             # Servidor Express
```

## Instalación

1. Clonar el repositorio:
   ```bash
   git clone https://github.com/TU_USUARIO/savea.git
   cd savea
   ```
2. Instalar las dependencias:
   ```bash
   npm install
   ```
3. Crear una base de datos en PostgreSQL y ejecutar `database/schema.sql`.

## Variables de entorno

Crear un archivo `.env` en la raíz (basado en `.env.example`):

```
PORT=3000
DATABASE_URL=postgresql://usuario:contraseña@localhost:5432/savea
```

## Ejecución

```bash
node server.js
```

Abrir en el navegador: http://localhost:3000

## Autora

Vanessa - Aprendiz SENA, ADSO