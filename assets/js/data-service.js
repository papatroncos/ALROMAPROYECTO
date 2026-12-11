/**
 * Capa de acceso a datos (Data Service).
 *
 * Actualmente actúa como intermediario hacia storage.js (localStorage).
 * En la futura integración con Supabase, este módulo será el punto de
 * sustitución para reemplazar las operaciones locales por llamadas asíncronas
 * a Supabase sin modificar la capa de interfaz (ui.js).
 */

import { GRADOS_TRABAJO, ROLES, TENIDA_TIPOS } from "./config.js";
import { createId, state } from "./state.js";
import { loadState, saveState } from "./storage.js";
import { isValidDateYYYYMMDD, validatePersonName } from "./validation.js";

/**
 * Inicializa y carga el estado guardado de la aplicación.
 * Contrato futuro: async -> obtener tenida, personas, roles y participantes desde Supabase.
 */
export function initializeData() {
  loadState();
  return state;
}

/**
 * Devuelve la referencia al estado compartido de la aplicación.
 */
export function getAppState() {
  return state;
}

/**
 * Persiste el estado actual de la aplicación.
 * Contrato futuro: sincronizar cambios con Supabase.
 */
export function persistAppState() {
  saveState();
}

/**
 * Obtiene la lista maestra de personas registradas.
 * Contrato futuro: SELECT sobre tabla `personas`.
 */
export function getPeople() {
  return state.registered;
}

/**
 * Obtiene el catálogo de roles disponibles.
 * Contrato futuro: SELECT sobre tabla `roles`.
 */
export function getRoles() {
  return ROLES;
}

/**
 * Obtiene el catálogo de tipos de tenida.
 */
export function getTenidaTipos() {
  return TENIDA_TIPOS;
}

/**
 * Obtiene el catálogo de grados de trabajo.
 */
export function getGradosTrabajo() {
  return GRADOS_TRABAJO;
}

/**
 * Registra una nueva persona tras validar su nombre.
 * Contrato futuro: INSERT sobre tabla `personas`.
 */
export function savePerson(rawName) {
  const result = validatePersonName(rawName, state.registered, null);
  if (!result.ok) {
    return { ok: false, message: result.message };
  }
  const newPerson = {
    id: createId(),
    name: result.name,
  };
  state.registered.push(newPerson);
  saveState();
  return { ok: true, person: newPerson };
}

/**
 * Actualiza el nombre de una persona existente tras validar su nuevo nombre.
 * Contrato futuro: UPDATE sobre tabla `personas`.
 */
export function updatePerson(personId, rawName) {
  const result = validatePersonName(rawName, state.registered, personId);
  if (!result.ok) {
    return { ok: false, message: result.message };
  }
  const person = state.registered.find((p) => p.id === personId);
  if (!person) {
    return { ok: false, message: "Persona no encontrada." };
  }
  person.name = result.name;
  saveState();
  return { ok: true, person };
}

/**
 * Obtiene los datos actuales de la tenida.
 * Contrato futuro: SELECT sobre tabla `tenidas`.
 */
export function getTenidas() {
  return state.tenida;
}

/**
 * Valida y actualiza un campo de la tenida y lo persiste.
 * Contrato futuro: UPSERT / UPDATE sobre tabla `tenidas`.
 */
export function saveTenida(field, value) {
  if (field === "tipo") {
    state.tenida.tipo = TENIDA_TIPOS.includes(value) ? value : "";
  } else if (field === "fecha") {
    state.tenida.fecha = isValidDateYYYYMMDD(value) ? value : "";
  } else if (field === "gradoTrabajo") {
    state.tenida.gradoTrabajo = GRADOS_TRABAJO.includes(value) ? value : "";
  }
  saveState();
  return state.tenida;
}
