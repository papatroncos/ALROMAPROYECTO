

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


export function initializeData() {
  loadState();
  return state;
}


export function getAppState() {
  return state;
}


export function persistAppState() {
  saveState();
}


export function getPeople() {
  return state.registered;
}


export function getRoles() {
  return ROLES;
}


export function getTenidaTipos() {
  return state.catalogos.tiposTenida;
}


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


export function getGradosTrabajo() {
  return state.catalogos.gradosTrabajo;
}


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


export function getTenidas() {
  return state.tenida;
}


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



export function getSlotCondition(slot, cargoAssignments) {
  if (!slot || !slot.personId || slot.personId === DESIERTO_ID) {
    return "";
  }
  const assignment = cargoAssignments && cargoAssignments[slot.personId];
  if (!assignment || !assignment.cargo || assignment.cargo !== slot.role) {
    return "";
  }
  return assignment.pinned ? "---" : "P.T.";
}

export function buildCurrentTenidaSnapshot() {
  const personById = new Map(state.registered.map((p) => [p.id, p]));
  const nowIso = new Date().toISOString();

  const pinnedByRole = new Map();
  Object.entries(state.cargoAssignments).forEach(([personId, entry]) => {
    if (entry && entry.pinned === true && entry.cargo && personById.has(personId)) {
      pinnedByRole.set(entry.cargo, personById.get(personId));
    }
  });

  const asignaciones = state.slots.map((slot) => {
    const pinnedPerson = pinnedByRole.get(slot.role);
    if (pinnedPerson) {
      return {
        role: slot.role,
        estado: "asignado",
        personId: pinnedPerson.id,
        personName: pinnedPerson.name,
        cargoPropio: slot.role,
        condicion: "---",
        pinned: true,
      };
    }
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


export function archiveCurrentTenida() {
  const snapshot = buildCurrentTenidaSnapshot();
  state.historialTenidas.push(snapshot);
  return snapshot;
}


export function resetCurrentTenida() {
  state.tenida = createDefaultTenida();
  state.slots.forEach((slot) => {
    slot.personId = null;
  });
  state.s1SelectedIds = [];
  state.cargoAssignments = {};
  state.selectedIds = [];
}


export function createNewTenida() {
  const archived = hasCurrentTenidaData();
  if (archived) {
    archiveCurrentTenida();
  }
  resetCurrentTenida();
  saveState();
  return { ok: true, archived };
}
