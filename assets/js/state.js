import { GRADOS_TRABAJO, ROLES, TENIDA_TIPOS } from "./config.js";

export function createDefaultTenida() {
  return {
    tipo: "",
    fecha: "",
    gradoTrabajo: "",
  };
}

export function createDefaultCatalogs() {
  return {
    tiposTenida: [...TENIDA_TIPOS].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" })),
    gradosTrabajo: [...GRADOS_TRABAJO].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" })),
  };
}

export function createDefaultSlots() {
  return ROLES.map((role) => ({ role, personId: null }));
}

export function createInitialState() {
  return {
    tenida: createDefaultTenida(),
    catalogos: createDefaultCatalogs(),
    // { id: string, name: string }
    registered: [],
    // 13 cuadros fijos en el Paso 1: { role: string, personId: string | null }
    slots: createDefaultSlots(),
    // Lista seleccionada en el Paso 1
    s1SelectedIds: [],
    // Lista seleccionada en el Paso 2
    selectedIds: [],
  };
}

/**
 * Única fuente de estado compartida en la aplicación.
 */
export const state = createInitialState();

export function replaceState(nextState) {
  state.tenida = nextState.tenida ?? createDefaultTenida();
  state.catalogos = nextState.catalogos ?? createDefaultCatalogs();
  state.registered = nextState.registered ?? [];
  state.slots = nextState.slots ?? createDefaultSlots();
  state.s1SelectedIds = nextState.s1SelectedIds ?? [];
  state.selectedIds = nextState.selectedIds ?? [];
}

export function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return "p_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
}
