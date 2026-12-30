

export const STORAGE_KEY = "alroma_personas_state_v1";

export const TENIDA_TIPOS = [
  "Ordinaria",
  "Extraordinaria",
  "Instalación",
  "Adelanto",
];

export const GRADOS_TRABAJO = [
  "MM.MM.M.MM.E.R.A",
];

export const ROLES = [
  "P.Z.",
  "P.H.",
  "P.J.",
  "Past Z.",
  "E.E.",
  "E.N.",
  "Tes.",
  "P.M.",
  "S.M.",
  "T.M.",
  "C.V.E.",
  "C.V.P.",
  "C.V.A.",
];

export const MAX_S1_BOXES = ROLES.length;

export const DESIERTO_ID = "__DESIERTO__";
export const DESIERTO_LABEL = "Desierto";

export const ATTENDANCE_GROUPS = [
  {
    key: "aa",
    label: "En la Col∴ de AA∴:",
    ariaLabel: "Columna de AA",
    addAriaLabel: "Añadir persona a la Columna de AA",
  },
  {
    key: "cc",
    label: "En la Col∴ de CC∴:",
    ariaLabel: "Columna de CC",
    addAriaLabel: "Añadir persona a la Columna de CC",
  },
  {
    key: "mm",
    label: "En la Col∴ de MM∴:",
    ariaLabel: "Columna de MM",
    addAriaLabel: "Añadir persona a la Columna de MM",
  },
  {
    key: "oriente",
    label: "En el Or∴:",
    ariaLabel: "Oriente",
    addAriaLabel: "Añadir persona al Oriente",
  },
];

export const VALID_NAME_REGEX = /^[\p{L}\p{N}.:°∴_-]+(?:\s+[\p{L}\p{N}.:°∴_-]+)*$/u;
export const INVALID_CHAR_REGEX = /[^\p{L}\p{N}\s.:°∴_-]/u;

export const VALID_TENIDA_TIPO_REGEX = /^\p{L}+(?:\s+\p{L}+)*$/u;
export const INVALID_TENIDA_TIPO_CHAR_REGEX = /[^\p{L}\s]/u;

export const VALID_GRADO_REGEX = /^[\p{L}\p{N}._:°∴-]+(?:\s+[\p{L}\p{N}._:°∴-]+)*$/u;
export const INVALID_GRADO_CHAR_REGEX = /[^\p{L}\p{N}\s._:°∴-]/u;

export const MAX_TRAZADOS_ANTERIORES = 4;

export const MIN_TEMPLATE_SLOTS = 1;
export const MAX_TEMPLATE_SLOTS = 18;
