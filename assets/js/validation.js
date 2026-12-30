import {
  GRADOS_TRABAJO,
  TENIDA_TIPOS,
  VALID_GRADO_REGEX,
  VALID_NAME_REGEX,
  VALID_TENIDA_TIPO_REGEX,
} from "./config.js";


export function convertCeremonialSymbols(value) {
  return String(value ?? "").replace(/:\s*\.|\uF05C/g, "∴");
}


export function normalizeDisplay(value) {
  return convertCeremonialSymbols(value).trim().replace(/\s+/g, " ");
}


export function normalizeKey(value) {
  return normalizeDisplay(value)
    .replace(/[.∴]/g, "")
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}


export function normalizeSearch(value) {
  return normalizeDisplay(value)
    .replace(/[.∴]/g, "")
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function normalizeCatalogKey(value) {
  return normalizeSearch(value);
}

export function sortCatalog(list) {
  return [...list].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
}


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
      message: "Solo se permiten letras, números, espacios y los símbolos . : - _ ° ∴",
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


export function validateTenidaTipo(rawValue, existingList, excludeValue = null) {
  const clean = normalizeDisplay(rawValue);
  if (!clean) {
    return {
      ok: false,
      message: excludeValue !== null
        ? "El tipo de tenida no puede quedar vacío."
        : "Por favor, ingresa un tipo de tenida.",
    };
  }
  if (!VALID_TENIDA_TIPO_REGEX.test(clean)) {
    return {
      ok: false,
      message: "Solo se permiten letras, números, espacios y los símbolos . : - _ ° ∴",
    };
  }
  const key = normalizeCatalogKey(clean);
  const excludeKey = excludeValue !== null ? normalizeCatalogKey(excludeValue) : null;
  const existing = existingList.find((item) => {
    const itemKey = normalizeCatalogKey(item);
    return itemKey === key && (excludeKey === null || itemKey !== excludeKey);
  });
  if (existing) {
    return {
      ok: false,
      duplicate: true,
      existing,
      message: excludeValue !== null
        ? "Ya existe otro tipo de tenida con ese nombre."
        : "Este tipo de tenida ya existe.",
    };
  }
  return { ok: true, name: clean };
}


export function validateGradoTrabajo(rawValue, existingList, excludeValue = null) {
  const clean = normalizeDisplay(rawValue);
  if (!clean) {
    return {
      ok: false,
      message: excludeValue !== null
        ? "El grado de los trabajos no puede quedar vacío."
        : "Por favor, ingresa un grado de los trabajos.",
    };
  }
  if (!VALID_GRADO_REGEX.test(clean)) {
    return {
      ok: false,
      message: "Solo se permiten letras, números, espacios y los símbolos ° - _ . : ∴",
    };
  }
  const key = normalizeCatalogKey(clean);
  const excludeKey = excludeValue !== null ? normalizeCatalogKey(excludeValue) : null;
  const existing = existingList.find((item) => {
    const itemKey = normalizeCatalogKey(item);
    return itemKey === key && (excludeKey === null || itemKey !== excludeKey);
  });
  if (existing) {
    return {
      ok: false,
      duplicate: true,
      existing,
      message: excludeValue !== null
        ? "Ya existe otro grado con ese nombre."
        : "Este grado ya existe.",
    };
  }
  return { ok: true, name: clean };
}


export function sanitizeCatalog(rawList, regex) {
  if (!Array.isArray(rawList)) {
    return { list: [], changed: true };
  }
  const seen = new Set();
  const result = [];
  let changed = false;

  rawList.forEach((item) => {
    if (typeof item !== "string") {
      changed = true;
      return;
    }
    const clean = normalizeDisplay(item);
    if (!clean || !regex.test(clean)) {
      changed = true;
      return;
    }
    const key = normalizeCatalogKey(clean);
    if (seen.has(key)) {
      changed = true;
      return;
    }
    if (clean !== item) changed = true;
    seen.add(key);
    result.push(clean);
  });

  return { list: sortCatalog(result), changed };
}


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


export function validateNumeroAsamblea(rawValue) {
  const trimmed = String(rawValue ?? "").trim();
  if (!trimmed) {
    return { ok: true, value: "" };
  }
  if (/^-?\d+[.,]\d+$/.test(trimmed)) {
    return { ok: false, message: "Ingresa un número de asamblea entero." };
  }
  if (!/^-?\d+$/.test(trimmed)) {
    return { ok: false, message: "Ingresa un número de asamblea válido." };
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return { ok: false, message: "El número de asamblea debe ser mayor que cero." };
  }
  return { ok: true, value: String(parsed) };
}


export function sanitizeHistorialTenidas(rawHistorial) {
  if (!Array.isArray(rawHistorial)) {
    return { list: [], changed: rawHistorial !== undefined };
  }
  let changed = false;
  const list = rawHistorial.filter((item) => {
    const valid =
      item &&
      typeof item === "object" &&
      typeof item.id === "string" &&
      Array.isArray(item.asignaciones);
    if (!valid) changed = true;
    return valid;
  });
  return { list, changed };
}


export function sanitizeTenida(rawTenida, tiposList = TENIDA_TIPOS, gradosList = GRADOS_TRABAJO) {
  const defaults = {
    numeroAsamblea: "",
    tipo: "",
    fecha: "",
    gradoTrabajo: "",
    apertura: "",
  };
  if (!rawTenida || typeof rawTenida !== "object") {
    return { data: defaults, changed: false };
  }
  let changed = false;

  const numRes = validateNumeroAsamblea(rawTenida.numeroAsamblea ?? "");
  const numeroAsamblea = numRes.ok ? numRes.value : "";
  if (rawTenida.numeroAsamblea !== undefined && !numRes.ok) changed = true;

  const tipoKey = typeof rawTenida.tipo === "string" ? normalizeCatalogKey(rawTenida.tipo) : "";
  const matchedTipo = tipoKey
    ? tiposList.find((item) => normalizeCatalogKey(item) === tipoKey) || ""
    : "";
  if (rawTenida.tipo && matchedTipo !== rawTenida.tipo) changed = true;

  const fecha =
    typeof rawTenida.fecha === "string" && isValidDateYYYYMMDD(rawTenida.fecha)
      ? rawTenida.fecha
      : "";
  if (rawTenida.fecha && fecha !== rawTenida.fecha) changed = true;

  const gradoKey = typeof rawTenida.gradoTrabajo === "string" ? normalizeCatalogKey(rawTenida.gradoTrabajo) : "";
  const matchedGrado = gradoKey
    ? gradosList.find((item) => normalizeCatalogKey(item) === gradoKey) || ""
    : "";
  if (rawTenida.gradoTrabajo && matchedGrado !== rawTenida.gradoTrabajo) changed = true;

  const apertura = typeof rawTenida.apertura === "string" ? rawTenida.apertura : "";
  if (rawTenida.apertura !== undefined && typeof rawTenida.apertura !== "string") changed = true;

  return {
    data: { numeroAsamblea, tipo: matchedTipo, fecha, gradoTrabajo: matchedGrado, apertura },
    changed,
  };
}
