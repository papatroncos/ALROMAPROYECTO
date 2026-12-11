# Preparación para Supabase — ALROMAPROYECTO

Actualmente **no existe ninguna conexión activa** con Supabase. La aplicación funciona de forma local y temporal utilizando `localStorage` a través de `assets/js/storage.js` y `assets/js/data-service.js`.

## Arquitectura prevista para la integración

1. **Tablas futuras (por confirmar antes de crear `schema.sql`):**
   - `personas`: listado maestro de personas registradas.
   - `roles`: catálogo de roles (`P.Z.`, `P.H.`, etc.).
   - `tenidas`: registro de tipo de tenida, fecha y grado de los trabajos.
   - `participantes`: asignación de personas/Desierto y roles por tenida, junto con las listas seleccionadas.

2. **Punto de sustitución en el código:**
   - `assets/js/data-service.js` concentra las operaciones de lectura y escritura (`initializeData`, `getPeople`, `getRoles`, `savePerson`, `updatePerson`, `getTenidas`, `saveTenida`).
   - Al integrar Supabase, únicamente `data-service.js` reemplazará las llamadas síncronas a `storage.js` por llamadas asíncronas al cliente de Supabase, manteniendo desacoplada la capa de interfaz (`ui.js`).

3. **Seguridad y credenciales:**
   - En el frontend público se utilizará únicamente la **publishable key** (clave pública / anon).
   - **Nunca** se debe incluir una **secret key** ni una clave `service_role` en archivos públicos del repositorio ni en el código cliente.
   - Será **obligatorio** configurar políticas de **Row Level Security (RLS)** en todas las tablas antes de habilitar la conexión en producción.
