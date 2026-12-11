import {
  GRADOS_TRABAJO,
  TENIDA_TIPOS,
  VALID_NAME_REGEX,
} from "./config.js";

/**
 * Normaliza espacios en blanco al inicio, final y entre palabras.
 */
export function normalizeDisplay(value) {
  return value.trim().replace(/\s+/g, " ");
}

/**
 * Normaliza un nombre para comparación exacta de duplicados (insensible a mayúsculas).
 */
export function normalizeKey(value) {
  return normalizeDisplay(value).toLocaleLowerCase("es");
}

/**
 * Normaliza texto para búsqueda (insensible a mayúsculas y tildes).
 */
export function normalizeSearch(value) {
  return normalizeDisplay(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/**
 * Valida nombre y apellidos contra formato permitido, reserva "Desierto" y duplicados.
 */
export function validatePersonName(rawValue, registeredList, excludeId = null) {
  const cleanName = normalizeDisplay(rawValue);
  if (!cleanName) {
    return {
      ok: false,
      message: excludeId
        ? "El nombre no puede quedar vacío."
        : "Por favor, ingresa el nombre y los apellidos.",
    };
  }
  if (!VALID_NAME_REGEX.test(cleanName)) {
    return {
      ok: false,
      message: "Solo se permiten letras y espacios (sin números ni símbolos).",
    };
  }
  const key = normalizeKey(cleanName);
  if (key === "desierto") {
    return {
      ok: false,
      message: '"Desierto" está reservado para el menú desplegable.',
    };
  }
  const duplicate = registeredList.some(
    (p) => p.id !== excludeId && normalizeKey(p.name) === key
  );
  if (duplicate) {
    return {
      ok: false,
      message: excludeId
        ? "Ya existe otra persona con ese nombre."
        : "Esta persona ya fue añadida.",
    };
  }
  return { ok: true, name: cleanName };
}

/**
 * Verifica que una fecha cumpla YYYY-MM-DD y sea válida en el calendario.
 */
export function isValidDateYYYYMMDD(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parts = value.split("-").map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day
  );
}

/**
 * Valida y sanea los datos de la tenida.
 */
export function sanitizeTenida(rawTenida) {
  const defaults = { tipo: "", fecha: "", gradoTrabajo: "" };
  if (!rawTenida || typeof rawTenida !== "object") {
    return { data: defaults, changed: false };
  }
  let changed = false;

  const tipo =
    typeof rawTenida.tipo === "string" && TENIDA_TIPOS.includes(rawTenida.tipo)
      ? rawTenida.tipo
      : "";
  if (rawTenida.tipo && tipo !== rawTenida.tipo) changed = true;

  const fecha =
    typeof rawTenida.fecha === "string" && isValidDateYYYYMMDD(rawTenida.fecha)
      ? rawTenida.fecha
      : "";
  if (rawTenida.fecha && fecha !== rawTenida.fecha) changed = true;

  const gradoTrabajo =
    typeof rawTenida.gradoTrabajo === "string" && GRADOS_TRABAJO.includes(rawTenida.gradoTrabajo)
      ? rawTenida.gradoTrabajo
      : "";
  if (rawTenida.gradoTrabajo && gradoTrabajo !== rawTenida.gradoTrabajo) changed = true;

  return {
    data: { tipo, fecha, gradoTrabajo },
    changed,
  };
}
