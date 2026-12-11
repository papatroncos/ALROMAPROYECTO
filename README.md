# ALROMAPROYECTO — Registro y Lista de Personas

Aplicación web estática construida con **HTML5, CSS3 y JavaScript puro (ES Modules)** sin dependencias externas, diseñada para el registro de datos de la tenida, asignación de 13 roles fijos con opción `"Desierto"`, búsqueda alfabética y gestión de listas seleccionadas.

- **Estado actual:** Persistencia local temporal en `localStorage` (`alroma_personas_state_v1`).
- **Próxima integración:** Conexión asíncrona con **Supabase** a través de `assets/js/data-service.js`.

## Estructura del proyecto

```text
ALROMAPROYECTO/
├── index.html
├── assets/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       ├── app.js
│       ├── config.js
│       ├── state.js
│       ├── validation.js
│       ├── storage.js
│       ├── data-service.js
│       └── ui.js
├── supabase/
│   └── README.md
├── .gitignore
└── README.md
```

## Ejecución local

Debido a que el proyecto utiliza **módulos ES (`<script type="module">`)**, los navegadores bloquean las importaciones si abres `index.html` directamente con el protocolo `file://`. Debes servirlo mediante un servidor HTTP local:

- **Opción 1 — Live Server (VS Code):** clic derecho sobre `index.html` → *Open with Live Server*.
- **Opción 2 — Python:**
  ```bash
  python -m http.server 5500
  ```
- **URL local esperada:** `http://localhost:5500/`

## Publicación en GitHub Pages

El proyecto utiliza rutas relativas (`./assets/css/styles.css` y `./assets/js/app.js`), por lo que es compatible con la publicación desde la rama `main` (carpeta raíz `/`) en:

`https://papatroncos.github.io/ALROMAPROYECTO/`
