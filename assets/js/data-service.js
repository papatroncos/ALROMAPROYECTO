/**
 * Capa de acceso a datos (Data Service).
 *
 * Actualmente actúa como intermediario hacia storage.js (localStorage).
 * En la futura integración con Supabase, este módulo será el punto de
 * sustitución para reemplazar las operaciones locales por llamadas asíncronas
 * a Supabase sin modificar la capa de interfaz (ui.js).
 */

import { DESIERTO_ID, DESIERTO_LABEL, ROLES } from "./config.js";
import { createDefaultTenida, createId, state } from "./state.js";
import { loadState, saveState } from "./storage.js";
import {
  isValidDateYYYYMMDD,
  normalizeCatalogKey,
  sortCatalog,
  validateGradoTrabajo,
  validateNumeroAsamblea,
  validatePersonName,
  validateTenidaTipo,
} from "./validation.js";

/**
 * Inicializa y carga el estado guardado de la aplicación.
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
 */
export function persistAppState() {
  saveState();
}

/**
 * Obtiene la lista maestra de personas registradas.
 */
export function getPeople() {
  return state.registered;
}

/**
 * Obtiene el catálogo de roles disponibles.
 */
export function getRoles() {
  return ROLES;
}

/**
 * Obtiene el catálogo actual de tipos de tenida ordenado alfabéticamente.
 */
export function getTenidaTipos() {
  return state.catalogos.tiposTenida;
}

/**
 * Añade un nuevo tipo de tenida al catálogo, lo selecciona y lo persiste.
 */
export function addTenidaTipo(nombre) {
  const result = validateTenidaTipo(nombre, state.catalogos.tiposTenida, null);
  if (!result.ok) {
    return result;
  }
  state.catalogos.tiposTenida = sortCatalog([...state.catalogos.tiposTenida, result.name]);
  state.tenida.tipo = result.name;
  saveState();
  return { ok: true, value: result.name };
}

/**
 * Actualiza un tipo de tenida existente en el catálogo y en la tenida actual si estaba seleccionado.
 */
export function updateTenidaTipo(nombreAnterior, nombreNuevo) {
  const result = validateTenidaTipo(nombreNuevo, state.catalogos.tiposTenida, nombreAnterior);
  if (!result.ok) {
    return result;
  }
  const prevKey = normalizeCatalogKey(nombreAnterior);
  state.catalogos.tiposTenida = sortCatalog(
    state.catalogos.tiposTenida.map((item) =>
      normalizeCatalogKey(item) === prevKey ? result.name : item
    )
  );
  if (normalizeCatalogKey(state.tenida.tipo) === prevKey) {
    state.tenida.tipo = result.name;
  }
  saveState();
  return { ok: true, value: result.name };
}

/**
 * Obtiene el catálogo actual de grados de trabajo ordenado alfabéticamente.
 */
export function getGradosTrabajo() {
  return state.catalogos.gradosTrabajo;
}

/**
 * Añade un nuevo grado de trabajo al catálogo, lo selecciona y lo persiste.
 */
export function addGradoTrabajo(nombre) {
  const result = validateGradoTrabajo(nombre, state.catalogos.gradosTrabajo, null);
  if (!result.ok) {
    return result;
  }
  state.catalogos.gradosTrabajo = sortCatalog([...state.catalogos.gradosTrabajo, result.name]);
  state.tenida.gradoTrabajo = result.name;
  saveState();
  return { ok: true, value: result.name };
}

/**
 * Actualiza un grado de trabajo existente en el catálogo y en la tenida actual si estaba seleccionado.
 */
export function updateGradoTrabajo(nombreAnterior, nombreNuevo) {
  const result = validateGradoTrabajo(nombreNuevo, state.catalogos.gradosTrabajo, nombreAnterior);
  if (!result.ok) {
    return result;
  }
  const prevKey = normalizeCatalogKey(nombreAnterior);
  state.catalogos.gradosTrabajo = sortCatalog(
    state.catalogos.gradosTrabajo.map((item) =>
      normalizeCatalogKey(item) === prevKey ? result.name : item
    )
  );
  if (normalizeCatalogKey(state.tenida.gradoTrabajo) === prevKey) {
    state.tenida.gradoTrabajo = result.name;
  }
  saveState();
  return { ok: true, value: result.name };
}

/**
 * Registra una nueva persona tras validar su nombre.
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
 * Elimina permanentemente una persona del registro maestro, de los 13 cuadros y de ambas listas.
 * Contrato futuro: DELETE sobre tabla `personas`.
 */
export function deletePerson(personId) {
  const exists = state.registered.some((p) => p.id === personId);
  if (!exists) {
    return { ok: false, reason: "not_found" };
  }
  state.registered = state.registered.filter((p) => p.id !== personId);
  state.slots.forEach((slot) => {
    if (slot.personId === personId) {
      slot.personId = null;
    }
  });
  state.s1SelectedIds = state.s1SelectedIds.filter((id) => id !== personId);
  delete state.cargoAssignments[personId];
  state.selectedIds = state.selectedIds.filter((id) => id !== personId);
  saveState();
  return { ok: true };
}

/**
 * Elimina permanentemente un tipo de tenida del catálogo y limpia la selección si estaba activo.
 * Contrato futuro: DELETE sobre catálogo `tipos_tenida`.
 */
export function deleteTenidaTipo(nombre) {
  const targetKey = normalizeCatalogKey(nombre);
  const exists = state.catalogos.tiposTenida.some(
    (item) => normalizeCatalogKey(item) === targetKey
  );
  if (!exists) {
    return { ok: false, reason: "not_found" };
  }
  state.catalogos.tiposTenida = state.catalogos.tiposTenida.filter(
    (item) => normalizeCatalogKey(item) !== targetKey
  );
  if (normalizeCatalogKey(state.tenida.tipo) === targetKey) {
    state.tenida.tipo = "";
  }
  saveState();
  return { ok: true };
}

/**
 * Elimina permanentemente un grado de trabajo del catálogo y limpia la selección si estaba activo.
 * Contrato futuro: DELETE sobre catálogo `grados_trabajo`.
 */
export function deleteGradoTrabajo(nombre) {
  const targetKey = normalizeCatalogKey(nombre);
  const exists = state.catalogos.gradosTrabajo.some(
    (item) => normalizeCatalogKey(item) === targetKey
  );
  if (!exists) {
    return { ok: false, reason: "not_found" };
  }
  state.catalogos.gradosTrabajo = state.catalogos.gradosTrabajo.filter(
    (item) => normalizeCatalogKey(item) !== targetKey
  );
  if (normalizeCatalogKey(state.tenida.gradoTrabajo) === targetKey) {
    state.tenida.gradoTrabajo = "";
  }
  saveState();
  return { ok: true };
}

/**
 * Obtiene los datos actuales de la tenida.
 */
export function getTenidas() {
  return state.tenida;
}

/**
 * Valida y actualiza un campo de la tenida y lo persiste.
 */
export function updateTenidaField(campo, valor) {
  if (campo === "numeroAsamblea") {
    const res = validateNumeroAsamblea(valor);
    if (!res.ok) {
      return res;
    }
    state.tenida.numeroAsamblea = res.value;
    saveState();
    return { ok: true, value: res.value };
  }
  if (campo === "tipo") {
    const key = normalizeCatalogKey(valor || "");
    const match = state.catalogos.tiposTenida.find((t) => normalizeCatalogKey(t) === key);
    state.tenida.tipo = match || "";
  } else if (campo === "fecha") {
    state.tenida.fecha = isValidDateYYYYMMDD(valor) ? valor : "";
  } else if (campo === "gradoTrabajo") {
    const key = normalizeCatalogKey(valor || "");
    const match = state.catalogos.gradosTrabajo.find((g) => normalizeCatalogKey(g) === key);
    state.tenida.gradoTrabajo = match || "";
  } else if (campo === "apertura") {
    state.tenida.apertura = typeof valor === "string" ? valor : "";
  }
  saveState();
  return { ok: true, tenida: state.tenida };
}

export const saveTenida = updateTenidaField;

/**
 * Construye una instantánea independiente de la hoja actual para historial o futura generación de PDF.
 */
/**
 * Calcula de forma pura la condición en la tenida ("---", "P.T." o "") para un slot.
 */
export function getSlotCondition(slot, cargoAssignments) {
  if (!slot || !slot.personId || slot.personId === DESIERTO_ID) {
    return "";
  }
  const assignment = cargoAssignments && cargoAssignments[slot.personId];
  const cargo = assignment && typeof assignment.cargo === "string" ? assignment.cargo : "";
  if (!cargo) {
    return "P.T.";
  }
  return cargo === slot.role ? "---" : "P.T.";
}

export function buildCurrentTenidaSnapshot() {
  const personById = new Map(state.registered.map((p) => [p.id, p]));
  const nowIso = new Date().toISOString();

  const asignaciones = state.slots.map((slot) => {
    if (slot.personId === DESIERTO_ID) {
      return {
        role: slot.role,
        estado: "desierto",
        personId: null,
        personName: DESIERTO_LABEL,
        cargoPropio: "",
        condicion: "",
        pinned: false,
      };
    }
    if (slot.personId) {
      const person = personById.get(slot.personId);
      if (person) {
        const assignment = state.cargoAssignments[person.id];
        const cargoPropio = assignment && typeof assignment.cargo === "string" ? assignment.cargo : "";
        const pinned = Boolean(assignment && assignment.pinned);
        return {
          role: slot.role,
          estado: "asignado",
          personId: person.id,
          personName: person.name,
          cargoPropio,
          condicion: getSlotCondition(slot, state.cargoAssignments),
          pinned,
        };
      }
    }
    return {
      role: slot.role,
      estado: "vacante",
      personId: null,
      personName: "",
      cargoPropio: "",
      condicion: "",
      pinned: false,
    };
  });

  const mapSelectedList = (ids) =>
    ids
      .map((id) => personById.get(id))
      .filter(Boolean)
      .map((p) => ({ id: p.id, name: p.name }));

  return {
    id: createId(),
    numeroAsamblea: state.tenida.numeroAsamblea,
    tipo: state.tenida.tipo,
    fecha: state.tenida.fecha,
    gradoTrabajo: state.tenida.gradoTrabajo,
    apertura: state.tenida.apertura,
    asignaciones,
    listaPaso1: mapSelectedList(state.s1SelectedIds),
    listaPaso2: mapSelectedList(state.selectedIds),
    creadoEn: nowIso,
    actualizadoEn: nowIso,
    estado: "borrador",
  };
}

/**
 * Indica si la hoja actual contiene algún dato relevante que amerite archivarse.
 */
export function hasCurrentTenidaData() {
  const t = state.tenida;
  if (
    t.numeroAsamblea !== "" ||
    t.tipo !== "" ||
    t.fecha !== "" ||
    t.gradoTrabajo !== "" ||
    t.apertura.trim() !== ""
  ) {
    return true;
  }
  if (state.slots.some((slot) => slot.personId !== null)) {
    return true;
  }
  return state.s1SelectedIds.length > 0 || state.selectedIds.length > 0;
}

/**
 * Archiva una instantánea de la hoja actual en historialTenidas.
 */
export function archiveCurrentTenida() {
  const snapshot = buildCurrentTenidaSnapshot();
  state.historialTenidas.push(snapshot);
  return snapshot;
}

/**
 * Reinicia únicamente los datos de la hoja actual conservando personas, catálogos, roles e historial.
 */
export function resetCurrentTenida() {
  state.tenida = createDefaultTenida();
  state.slots.forEach((slot) => {
    slot.personId = null;
  });
  state.s1SelectedIds = [];
  state.cargoAssignments = {};
  state.selectedIds = [];
}

/**
 * Crea una nueva tenida archivando la actual si contiene datos relevantes.
 */
export function createNewTenida() {
  const archived = hasCurrentTenidaData();
  if (archived) {
    archiveCurrentTenida();
  }
  resetCurrentTenida();
  saveState();
  return { ok: true, archived };
}
