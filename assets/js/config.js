/**
 * Constantes y catálogos globales de la aplicación.
 * En una etapa posterior, los catálogos (roles, tipos de tenida y grados)
 * podrán hidratarse desde Supabase a través de data-service.js.
 */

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

export const VALID_NAME_REGEX = /^\p{L}+(?:\s+\p{L}+)*$/u;
export const INVALID_CHAR_REGEX = /[^\p{L}\s]/u;

export const VALID_TENIDA_TIPO_REGEX = /^\p{L}+(?:\s+\p{L}+)*$/u;
export const INVALID_TENIDA_TIPO_CHAR_REGEX = /[^\p{L}\s]/u;

export const VALID_GRADO_REGEX = /^[\p{L}\p{N}.-]+(?:\s+[\p{L}\p{N}.-]+)*$/u;
export const INVALID_GRADO_CHAR_REGEX = /[^\p{L}\p{N}\s.-]/u;
