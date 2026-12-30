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
    documentosAutorizaciones: [],
    despachoDesierto: false,
    informesPedidos: [],
    informesSilencio: false,
    ordenDelDia: [],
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

export function createDefaultInformesTypes() {
  return [
    { id: "pasar-grado-superior", name: "Pasar a grado superior" },
    { id: "lectura-tema", name: "Lectura de un tema" },
    { id: "informe", name: "Informe" },
    { id: "pedido", name: "Pedido" },
  ];
}

export function createDefaultInformesGrados() {
  return [
    { id: "grado-companero", name: "Compañero" },
    { id: "grado-maestro", name: "Maestro" },
  ];
}

export function createDefaultInformesActividades() {
  return [
    { id: "act-trazado", name: "Trazado" },
    { id: "act-trabajo-1", name: "Trabajo 1" },
    { id: "act-trabajo-2", name: "Trabajo 2" },
  ];
}

export function createDefaultAttendanceSettings() {
  return {
    aa: { label: "En la Col∴ de AA∴:", visible: true },
    cc: { label: "En la Col∴ de CC∴:", visible: true },
    mm: { label: "En la Col∴ de MM∴:", visible: true },
    oriente: { label: "En el Or∴:", visible: true },
  };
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

    informesTypes: createDefaultInformesTypes(),
    informesGrados: createDefaultInformesGrados(),
    informesActividades: createDefaultInformesActividades(),
    defaultTenidaData: { tipo: "", gradoTrabajo: "" },
    attendanceSettings: createDefaultAttendanceSettings(),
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
      ? {
          documentsTitle:
            typeof nextState.dispatchSettings.documentsTitle === "string"
              ? nextState.dispatchSettings.documentsTitle
              : "DECRETOS Y RESOLUCIONES DE GLP",
          normativaTitle:
            typeof nextState.dispatchSettings.normativaTitle === "string"
              ? nextState.dispatchSettings.normativaTitle
              : "Normativa, Disposiciones y Ordenamientos de la G∴L∴P∴",
          autorizacionesTitle:
            typeof nextState.dispatchSettings.autorizacionesTitle === "string"
              ? nextState.dispatchSettings.autorizacionesTitle
              : "Autorizaciones, Ceses y Quites",
          plansTitle:
            typeof nextState.dispatchSettings.plansTitle === "string"
              ? nextState.dispatchSettings.plansTitle
              : "PLANCHAS",
          documentsVisible: nextState.dispatchSettings.documentsVisible !== false,
          normativaVisible: nextState.dispatchSettings.normativaVisible !== false,
          autorizacionesVisible: nextState.dispatchSettings.autorizacionesVisible !== false,
        }
      : {
          documentsTitle: "DECRETOS Y RESOLUCIONES DE GLP",
          normativaTitle: "Normativa, Disposiciones y Ordenamientos de la G∴L∴P∴",
          autorizacionesTitle: "Autorizaciones, Ceses y Quites",
          plansTitle: "PLANCHAS",
          documentsVisible: true,
          normativaVisible: true,
          autorizacionesVisible: true,
        };
  state.documentTypes = Array.isArray(nextState.documentTypes)
    ? nextState.documentTypes
    : undefined;
  state.normativaTypes = Array.isArray(nextState.normativaTypes)
    ? nextState.normativaTypes
    : undefined;
  state.autorizacionesTypes = Array.isArray(nextState.autorizacionesTypes)
    ? nextState.autorizacionesTypes
    : undefined;
  state.informesTypes =
    Array.isArray(nextState.informesTypes) && nextState.informesTypes.length > 0
      ? nextState.informesTypes
      : createDefaultInformesTypes();
  state.informesGrados =
    Array.isArray(nextState.informesGrados) && nextState.informesGrados.length > 0
      ? nextState.informesGrados
      : createDefaultInformesGrados();
  state.informesActividades =
    Array.isArray(nextState.informesActividades) && nextState.informesActividades.length > 0
      ? nextState.informesActividades
      : createDefaultInformesActividades();
  state.defaultTenidaData =
    nextState.defaultTenidaData && typeof nextState.defaultTenidaData === "object"
      ? {
          tipo: typeof nextState.defaultTenidaData.tipo === "string" ? nextState.defaultTenidaData.tipo : "",
          gradoTrabajo: typeof nextState.defaultTenidaData.gradoTrabajo === "string" ? nextState.defaultTenidaData.gradoTrabajo : "",
        }
      : { tipo: "", gradoTrabajo: "" };
  state.attendanceSettings =
    nextState.attendanceSettings && typeof nextState.attendanceSettings === "object"
      ? { ...createDefaultAttendanceSettings(), ...nextState.attendanceSettings }
      : createDefaultAttendanceSettings();
}

export function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return "p_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
}
