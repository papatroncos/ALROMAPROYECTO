import { GRADOS_TRABAJO, ROLES, TENIDA_TIPOS } from "./config.js";

export function createDefaultSackCirculation() {
  return {
    beneficenciaChecked: false,
    beneficenciaAmount: "",
    proSackChecked: false,
    proSackAmount: "",
  };
}

export function createDefaultPlancha() {
  return {
    sinNumero: false,
    numero: "",
    tipoRemitente: "",
    remitenteId: "",
    contenido: "",
  };
}

export function createDefaultDecretosGlp() {
  return {
    referencia: "",
    descripcion: "",
  };
}

export function createDefaultTenida() {
  return {
    numeroAsamblea: "",
    tipo: "",
    fecha: "",
    gradoTrabajo: "",
    apertura: "",
    conclusion: "",
    sackCirculation: createDefaultSackCirculation(),
    decretosGlp: createDefaultDecretosGlp(),
    documentosGlp: [],
    documentosNormativa: [],
    despachoDesierto: false,
    plancha: createDefaultPlancha(),
    planchas: [],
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

export function createDefaultTemplateRoles() {
  return ROLES.map((label, index) => ({
    id: "role-base-" + index,
    label,
  }));
}

export function createDefaultAttendanceDistribution() {
  return { aa: [], cc: [], mm: [], oriente: [] };
}

export function createDefaultTrazadosAnteriores() {
  return [{ id: createId(), fecha: "", aprobacion: "" }];
}

export function createInitialState() {
  return {
    tenida: createDefaultTenida(),
    catalogos: createDefaultCatalogs(),

    registered: [],
    customRoles: [],
    templateRoles: createDefaultTemplateRoles(),

    slots: createDefaultSlots(),

    s1SelectedIds: [],

    cargoAssignments: {},
    masterDesiertoRoles: [],
    proTemporeText: "",
    sackCirculationTitle: "CIRCULACIÓN DE LOS SACOS",
    proSackLabel: "Logia",
    institutions: [],
    attendanceDistribution: createDefaultAttendanceDistribution(),
    cargoLabelOverrides: {},
    extraTenidaSlots: [],
    trazadosAnteriores: [],
    bajoMallete: true,

    selectedIds: [],

    historialTenidas: [],
  };
}


export const state = createInitialState();

export function replaceState(nextState) {
  state.tenida = nextState.tenida ?? createDefaultTenida();
  state.catalogos = nextState.catalogos ?? createDefaultCatalogs();
  state.registered = nextState.registered ?? [];
  state.customRoles = nextState.customRoles ?? [];
  state.templateRoles =
    Array.isArray(nextState.templateRoles) && nextState.templateRoles.length > 0
      ? nextState.templateRoles
      : createDefaultTemplateRoles();
  state.slots = nextState.slots ?? createDefaultSlots();
  state.s1SelectedIds = nextState.s1SelectedIds ?? [];
  state.cargoAssignments = nextState.cargoAssignments ?? {};
  state.masterDesiertoRoles = nextState.masterDesiertoRoles ?? [];
  state.proTemporeText =
    typeof nextState.proTemporeText === "string" ? nextState.proTemporeText : "";
  state.sackCirculationTitle =
    typeof nextState.sackCirculationTitle === "string"
      ? nextState.sackCirculationTitle
      : "CIRCULACIÓN DE LOS SACOS";
  state.proSackLabel =
    typeof nextState.proSackLabel === "string"
      ? nextState.proSackLabel
      : "Logia";
  state.institutions = Array.isArray(nextState.institutions)
    ? nextState.institutions
    : [];
  state.attendanceDistribution = nextState.attendanceDistribution ?? createDefaultAttendanceDistribution();
  state.cargoLabelOverrides =
    nextState.cargoLabelOverrides && typeof nextState.cargoLabelOverrides === "object"
      ? { ...nextState.cargoLabelOverrides }
      : {};
  state.extraTenidaSlots = Array.isArray(nextState.extraTenidaSlots)
    ? nextState.extraTenidaSlots
    : [];
  state.trazadosAnteriores = Array.isArray(nextState.trazadosAnteriores)
    ? nextState.trazadosAnteriores
    : [];
  state.bajoMallete =
    typeof nextState.bajoMallete === "boolean"
      ? nextState.bajoMallete
      : state.trazadosAnteriores.length === 0;
  state.selectedIds = nextState.selectedIds ?? [];
  state.historialTenidas = nextState.historialTenidas ?? [];
  state.dispatchSettings =
    nextState.dispatchSettings && typeof nextState.dispatchSettings === "object"
      ? { ...nextState.dispatchSettings }
      : {
          documentsTitle: "DECRETOS Y RESOLUCIONES DE GLP",
          normativaTitle: "Normativa, Disposiciones y Ordenamientos de la G∴L∴P∴",
          plansTitle: "PLANCHAS",
        };
  state.documentTypes = Array.isArray(nextState.documentTypes)
    ? nextState.documentTypes
    : undefined;
  state.normativaTypes = Array.isArray(nextState.normativaTypes)
    ? nextState.normativaTypes
    : undefined;
}

export function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return "p_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
}
