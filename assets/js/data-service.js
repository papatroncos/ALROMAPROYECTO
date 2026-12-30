

import { ATTENDANCE_GROUPS, DESIERTO_ID, DESIERTO_LABEL, MAX_TEMPLATE_SLOTS, MAX_TRAZADOS_ANTERIORES, MIN_TEMPLATE_SLOTS, ROLES, VALID_GRADO_REGEX, VALID_NAME_REGEX } from "./config.js";
import { createDefaultAttendanceDistribution, createDefaultPlancha, createDefaultSackCirculation, createDefaultTenida, createDefaultTrazadosAnteriores, createId, state } from "./state.js";
import { loadState, saveState } from "./storage.js";
import {
  isValidDateYYYYMMDD,
  normalizeCatalogKey,
  normalizeDisplay,
  normalizeKey,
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


export function getTemplateRoles() {
  if (!Array.isArray(state.templateRoles) || state.templateRoles.length === 0) {
    state.templateRoles = ROLES.map((label, index) => ({
      id: "role-base-" + index,
      label,
    }));
  }
  return state.templateRoles;
}

export function getRoles() {
  return getTemplateRoles().map((r) => r.label);
}

export function syncCurrentSlotsFromTemplate() {
  const list = getTemplateRoles();
  const prevSlots = Array.isArray(state.slots) ? state.slots : [];
  const prevByTemplateId = new Map();
  const prevByRole = new Map();
  prevSlots.forEach((slot) => {
    if (slot && slot.templateRoleId && !prevByTemplateId.has(slot.templateRoleId)) {
      prevByTemplateId.set(slot.templateRoleId, slot);
    } else if (slot && slot.role && !prevByRole.has(slot.role)) {
      prevByRole.set(slot.role, slot);
    }
  });

  const desiertoSet = new Set(state.masterDesiertoRoles || []);
  const pinnedByRole = new Map();
  Object.entries(state.cargoAssignments || {}).forEach(([personId, entry]) => {
    if (entry && entry.pinned === true && entry.cargo) {
      pinnedByRole.set(entry.cargo, personId);
    }
  });

  state.slots = list.map((templateRole) => {
    const previous =
      prevByTemplateId.get(templateRole.id) ||
      prevByRole.get(templateRole.label) ||
      null;
    if (previous) {
      return {
        ...previous,
        templateRoleId: templateRole.id,
        role: templateRole.label,
      };
    }
    const defaultPersonId = desiertoSet.has(templateRole.label)
      ? DESIERTO_ID
      : pinnedByRole.get(templateRole.label) || null;
    return {
      templateRoleId: templateRole.id,
      role: templateRole.label,
      personId: defaultPersonId,
    };
  });
}

export function addTemplateRole(rawLabel = "") {
  const list = getTemplateRoles();
  if (list.length >= MAX_TEMPLATE_SLOTS) {
    return {
      ok: false,
      reason: "max-slots",
      message: `Solo se permiten hasta ${MAX_TEMPLATE_SLOTS} cargos en la Plantilla maestra.`,
    };
  }
  const cleanLabel = normalizeDisplay(rawLabel || "") || "Nuevo";
  if (cleanLabel.length > 30 || !VALID_NAME_REGEX.test(cleanLabel)) {
    return { ok: false, message: "Nombre de cargo inválido." };
  }
  const roleObj = {
    id: `role-${createId()}`,
    label: cleanLabel,
  };
  list.push(roleObj);
  syncCurrentSlotsFromTemplate();
  saveState();
  return { ok: true, role: roleObj };
}

export function renameTemplateRole(roleId, rawLabel) {
  const list = getTemplateRoles();
  const idx = list.findIndex((r) => r.id === roleId);
  if (idx === -1) {
    return { ok: false, message: "Cargo no encontrado." };
  }
  const cleanLabel = normalizeDisplay(rawLabel || "");
  if (!cleanLabel || cleanLabel.length > 30 || !VALID_NAME_REGEX.test(cleanLabel)) {
    return { ok: false, message: "Nombre de cargo inválido." };
  }
  const oldLabel = list[idx].label;
  list[idx].label = cleanLabel;
  if (oldLabel !== cleanLabel) {
    Object.values(state.cargoAssignments || {}).forEach((entry) => {
      if (entry && entry.cargo === oldLabel) {
        entry.cargo = cleanLabel;
      }
    });
    if (Array.isArray(state.masterDesiertoRoles)) {
      state.masterDesiertoRoles = state.masterDesiertoRoles.map((r) =>
        r === oldLabel ? cleanLabel : r
      );
    }
    if (state.cargoLabelOverrides && typeof state.cargoLabelOverrides === "object") {
      delete state.cargoLabelOverrides[oldLabel];
      delete state.cargoLabelOverrides[cleanLabel];
    }
  }
  syncCurrentSlotsFromTemplate();
  saveState();
  return { ok: true, role: list[idx] };
}

export function removeTemplateRole(roleId) {
  const list = getTemplateRoles();
  if (list.length <= MIN_TEMPLATE_SLOTS) {
    return {
      ok: false,
      reason: "min-slots",
      message: "Debe existir al menos un cargo.",
    };
  }
  const idx = list.findIndex((r) => r.id === roleId);
  if (idx === -1) {
    return { ok: false, reason: "not_found", message: "Cargo no encontrado." };
  }
  const [removed] = list.splice(idx, 1);
  const removedLabel = removed.label;
  Object.keys(state.cargoAssignments || {}).forEach((personId) => {
    const entry = state.cargoAssignments[personId];
    if (entry && entry.cargo === removedLabel) {
      delete state.cargoAssignments[personId];
    }
  });
  if (Array.isArray(state.masterDesiertoRoles)) {
    state.masterDesiertoRoles = state.masterDesiertoRoles.filter((r) => r !== removedLabel);
  }
  if (state.cargoLabelOverrides && Object.hasOwn(state.cargoLabelOverrides, removedLabel)) {
    delete state.cargoLabelOverrides[removedLabel];
  }
  syncCurrentSlotsFromTemplate();
  saveState();
  return { ok: true, removed };
}

export function addCustomRole(rawName) {
  if (getRoles().length >= MAX_TEMPLATE_SLOTS) {
    return {
      ok: false,
      reason: "max-slots",
      message: `Solo se permiten hasta ${MAX_TEMPLATE_SLOTS} cargos en la Plantilla maestra.`,
    };
  }
  const cleanName = normalizeDisplay(rawName);
  if (!cleanName) {
    return { ok: false, message: "El nombre del cargo es obligatorio." };
  }
  if (!VALID_GRADO_REGEX.test(cleanName)) {
    return { ok: false, message: "Utiliza letras, números, espacios, puntos o guiones." };
  }
  const key = normalizeKey(cleanName);
  const exists = getRoles().some((r) => normalizeKey(r) === key);
  if (exists) {
    return { ok: false, message: "Ya existe un cargo con ese nombre." };
  }
  const newRole = {
    id: createId(),
    name: cleanName,
    createdAt: new Date().toISOString(),
  };
  state.customRoles.push(newRole);
  state.slots.push({ role: cleanName, personId: null });
  saveState();
  return { ok: true, role: newRole };
}

export function renameCustomRole(roleId, rawName) {
  const target = state.customRoles.find((r) => r.id === roleId);
  if (!target) {
    return { ok: false, message: "Cargo no encontrado." };
  }
  const cleanName = normalizeDisplay(rawName);
  if (!cleanName) {
    return { ok: false, message: "El nombre del cargo es obligatorio." };
  }
  if (!VALID_GRADO_REGEX.test(cleanName)) {
    return { ok: false, message: "Utiliza letras, números, espacios, puntos o guiones." };
  }
  const key = normalizeKey(cleanName);
  const duplicate = getRoles().some(
    (r) => normalizeKey(r) === key && normalizeKey(r) !== normalizeKey(target.name)
  );
  if (duplicate) {
    return { ok: false, message: "Ya existe otro cargo con ese nombre." };
  }
  const oldName = target.name;
  target.name = cleanName;
  state.slots.forEach((slot) => {
    if (slot.role === oldName) {
      slot.role = cleanName;
    }
  });
  Object.values(state.cargoAssignments).forEach((entry) => {
    if (entry && entry.cargo === oldName) {
      entry.cargo = cleanName;
    }
  });
  state.masterDesiertoRoles = state.masterDesiertoRoles.map((r) => (r === oldName ? cleanName : r));
  saveState();
  return { ok: true, role: target };
}

export function deleteCustomRole(roleId) {
  const idx = state.customRoles.findIndex((r) => r.id === roleId);
  if (idx === -1) {
    return { ok: false, reason: "not_found" };
  }
  const oldName = state.customRoles[idx].name;
  state.customRoles.splice(idx, 1);
  state.slots = state.slots.filter((slot) => slot.role !== oldName);
  state.masterDesiertoRoles = state.masterDesiertoRoles.filter((r) => r !== oldName);
  Object.keys(state.cargoAssignments).forEach((pid) => {
    if (state.cargoAssignments[pid] && state.cargoAssignments[pid].cargo === oldName) {
      delete state.cargoAssignments[pid];
    }
  });
  saveState();
  return { ok: true };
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
  if (state.attendanceDistribution && typeof state.attendanceDistribution === "object") {
    ATTENDANCE_GROUPS.forEach(({ key }) => {
      if (Array.isArray(state.attendanceDistribution[key])) {
        state.attendanceDistribution[key] = state.attendanceDistribution[key].filter(
          (id) => id !== personId
        );
      }
    });
  }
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



export function getSlotCondition(slot, cargoAssignments, displayedRoleLabel = slot?.role) {
  if (!slot || !slot.personId || slot.personId === DESIERTO_ID) {
    return "---";
  }
  const roleWasCustomized =
    normalizeKey(displayedRoleLabel || slot.role) !== normalizeKey(slot.role);
  const entries = cargoAssignments ? Object.entries(cargoAssignments) : [];
  const fixedForRole = entries.find(
    ([, entry]) => entry && entry.pinned === true && entry.cargo === slot.role
  );
  const occupiesOwnFixedRole = Boolean(fixedForRole && fixedForRole[0] === slot.personId);
  if (occupiesOwnFixedRole && !roleWasCustomized) {
    return "---";
  }
  return getProTemporeLabel();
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

  const snapshotDist = {};
  ATTENDANCE_GROUPS.forEach(({ key }) => {
    const rawArr = (state.attendanceDistribution && state.attendanceDistribution[key]) || [];
    snapshotDist[key] = rawArr
      .map((id) => {
        if (id === DESIERTO_ID) {
          return { isDesierto: true, personId: null, personName: DESIERTO_LABEL };
        }
        const p = personById.get(id);
        return p ? { isDesierto: false, personId: p.id, personName: p.name } : null;
      })
      .filter(Boolean);
  });

  return {
    id: createId(),
    numeroAsamblea: state.tenida.numeroAsamblea,
    tipo: state.tenida.tipo,
    fecha: state.tenida.fecha,
    gradoTrabajo: state.tenida.gradoTrabajo,
    apertura: state.tenida.apertura,
    conclusion:
      state.tenida.conclusion === "unanimidad" || state.tenida.conclusion === "mayoria"
        ? state.tenida.conclusion
        : "",
    sackCirculation: {
      ...(state.tenida.sackCirculation || createDefaultSackCirculation()),
    },
    decretosGlp: {
      referencia:
        typeof state.tenida.decretosGlp?.referencia === "string"
          ? state.tenida.decretosGlp.referencia
          : "",
      descripcion:
        typeof state.tenida.decretosGlp?.descripcion === "string"
          ? state.tenida.decretosGlp.descripcion
          : "",
    },
    documentosGlp: (Array.isArray(state.tenida.documentosGlp) ? state.tenida.documentosGlp : []).map(
      (doc) => ({
        id: doc.id,
        tipo: doc.tipo || "",
        referencia: doc.referencia || "",
        asunto: doc.asunto || "",
      })
    ),
    documentosNormativa: (Array.isArray(state.tenida.documentosNormativa)
      ? state.tenida.documentosNormativa
      : []
    ).map((doc) => ({
      id: doc.id,
      tipo: doc.tipo || "",
      referencia: doc.referencia || "",
      asunto: doc.asunto || "",
    })),
    documentosAutorizaciones: (Array.isArray(state.tenida.documentosAutorizaciones)
      ? state.tenida.documentosAutorizaciones
      : []
    ).map((doc) => ({
      id: doc.id,
      tipo: doc.tipo || "",
      referencia: doc.referencia || "",
      asunto: doc.asunto || "",
    })),
    despachoDesierto: Boolean(state.tenida?.despachoDesierto),
    informesPedidos: (Array.isArray(state.tenida.informesPedidos)
      ? state.tenida.informesPedidos
      : []
    ).map((item, idx) => ({
      id: item.id,
      tipo: item.tipo || "pasar-grado-superior",
      personaId: item.personaId || "",
      personaNombre: item.personaNombre || "",
      gradoDestino: item.gradoDestino || "",
      actividad: typeof item.actividad === "string" ? item.actividad : "",
      tema: typeof item.tema === "string" ? item.tema : "",
      contenido: typeof item.contenido === "string" ? item.contenido : "",
      estado:
        item.estado === "aceptado" ||
        item.estado === "posponer" ||
        item.estado === "no-confirmado"
          ? item.estado
          : "",
      fechaPosposicion:
        item.estado === "posponer" && typeof item.fechaPosposicion === "string"
          ? item.fechaPosposicion
          : "",
      orden: typeof item.orden === "number" && item.orden > 0 ? item.orden : idx + 1,
    })),
    informesSilencio: Boolean(state.tenida?.informesSilencio),
    ordenDelDia: Array.isArray(state.tenida?.ordenDelDia)
      ? state.tenida.ordenDelDia.map((x) => ({ ...x }))
      : [],
    plancha: (() => {
      const pl = state.tenida.plancha || createDefaultPlancha();
      let remitenteName = "";
      if (pl.tipoRemitente === "mason" && pl.remitenteId) {
        remitenteName = personById.get(pl.remitenteId)?.name || "";
      } else if (pl.tipoRemitente === "institucion" && pl.remitenteId) {
        const inst = (state.institutions || []).find((i) => i.id === pl.remitenteId);
        remitenteName = inst ? inst.name : "";
      }
      return {
        sinNumero: Boolean(pl.sinNumero),
        numero: pl.sinNumero ? "" : pl.numero || "",
        tipoRemitente: pl.tipoRemitente || "",
        remitenteId: pl.remitenteId || "",
        remitenteName,
        contenido: pl.contenido || "",
      };
    })(),
    planchas: (Array.isArray(state.tenida.planchas) ? state.tenida.planchas : []).map((pl) => ({
      id: pl.id,
      orden: pl.orden,
      sinNumero: Boolean(pl.sinNumero),
      numero: pl.sinNumero ? "" : pl.numero || "",
      tipoRemitente: pl.tipoRemitente || "",
      remitenteId: pl.remitenteId || "",
      remitenteNombre: pl.remitenteNombre || "",
      contenido: pl.contenido || "",
    })),
    asignaciones,
    attendanceDistribution: snapshotDist,
    cargoLabelOverrides: { ...(state.cargoLabelOverrides || {}) },
    extraTenidaSlots: (state.extraTenidaSlots || []).map((slot) => {
      const isDesierto = slot.personId === DESIERTO_ID;
      const person = !isDesierto && slot.personId ? personById.get(slot.personId) : null;
      return {
        id: slot.id,
        label: slot.label || "",
        personId: isDesierto ? DESIERTO_ID : person ? person.id : null,
        personName: isDesierto ? DESIERTO_LABEL : person ? person.name : "",
        estado: isDesierto ? "desierto" : person ? "asignado" : "vacio",
        condicion: getExtraSlotCondition(slot, state.cargoAssignments),
      };
    }),
    bajoMallete: Boolean(state.bajoMallete),
    sackCirculationTitle: state.sackCirculationTitle || "CIRCULACIÓN DE LOS SACOS",
    proSackLabel: state.proSackLabel || "Logia",
    dispatchSettings: state.dispatchSettings
      ? {
          documentsTitle:
            state.dispatchSettings.documentsTitle || "DECRETOS Y RESOLUCIONES DE GLP",
          normativaTitle:
            state.dispatchSettings.normativaTitle ||
            "Normativa, Disposiciones y Ordenamientos de la G∴L∴P∴",
          autorizacionesTitle:
            state.dispatchSettings.autorizacionesTitle || "Autorizaciones, Ceses y Quites",
          plansTitle: state.dispatchSettings.plansTitle || "PLANCHAS",
          documentsVisible: state.dispatchSettings.documentsVisible !== false,
          normativaVisible: state.dispatchSettings.normativaVisible !== false,
          autorizacionesVisible: state.dispatchSettings.autorizacionesVisible !== false,
        }
      : {
          documentsTitle: "DECRETOS Y RESOLUCIONES DE GLP",
          normativaTitle: "Normativa, Disposiciones y Ordenamientos de la G∴L∴P∴",
          autorizacionesTitle: "Autorizaciones, Ceses y Quites",
          plansTitle: "PLANCHAS",
          documentsVisible: true,
          normativaVisible: true,
          autorizacionesVisible: true,
        },
    trazadosAnteriores: (state.trazadosAnteriores || []).map((item) => ({
      id: item.id,
      fecha: item.fecha,
      aprobacion: item.aprobacion,
    })),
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
  const templateRoles = getTemplateRoles();
  state.slots = templateRoles.map((tplRole) => ({
    templateRoleId: tplRole.id,
    role: tplRole.label,
    personId: null,
  }));
  state.attendanceDistribution = createDefaultAttendanceDistribution();
  state.cargoLabelOverrides = {};
  state.extraTenidaSlots = [];
  state.trazadosAnteriores = [];
  state.bajoMallete = true;
  state.selectedIds = [];
}


export function saveCurrentActa(editingHistoryId = null) {
  const snapshot = buildCurrentTenidaSnapshot();
  if (editingHistoryId) {
    const idx = state.historialTenidas.findIndex((item) => item && item.id === editingHistoryId);
    if (idx !== -1) {
      const existing = state.historialTenidas[idx];
      const preservedCreated = existing.creadoEn || existing.createdAt || snapshot.creadoEn;
      state.historialTenidas[idx] = {
        ...snapshot,
        id: existing.id,
        creadoEn: preservedCreated,
        createdAt: preservedCreated,
        actualizadoEn: snapshot.actualizadoEn,
        updatedAt: snapshot.actualizadoEn,
      };
      saveState();
      return { ok: true, id: existing.id, isEdit: true };
    }
  }
  snapshot.createdAt = snapshot.creadoEn;
  snapshot.updatedAt = snapshot.actualizadoEn;
  state.historialTenidas.push(snapshot);
  saveState();
  return { ok: true, id: snapshot.id, isEdit: false };
}

export function deleteSavedActa(actaId) {
  const prevLen = state.historialTenidas.length;
  state.historialTenidas = state.historialTenidas.filter((item) => item && item.id !== actaId);
  if (state.historialTenidas.length === prevLen) {
    return { ok: false };
  }
  saveState();
  return { ok: true };
}

export function createNewTenida() {
  resetCurrentTenida();
  saveState();
  return { ok: true };
}

export function addTrazadoAnterior() {
  if (!Array.isArray(state.trazadosAnteriores)) {
    state.trazadosAnteriores = [];
  }
  if (state.bajoMallete === true) {
    return {
      ok: false,
      message: "Desactiva Bajo Mallete para añadir actas.",
    };
  }
  if (state.trazadosAnteriores.length >= MAX_TRAZADOS_ANTERIORES) {
    return {
      ok: false,
      message: `Solo se permiten hasta ${MAX_TRAZADOS_ANTERIORES} actas.`,
    };
  }
  state.bajoMallete = false;
  const trazado = {
    id: createId(),
    fecha: "",
    aprobacion: "",
  };
  state.trazadosAnteriores.push(trazado);
  saveState();
  return { ok: true, trazado };
}

export function updateTrazadoAnterior(id, changes = {}) {
  const list = Array.isArray(state.trazadosAnteriores) ? state.trazadosAnteriores : [];
  const trazado = list.find((item) => item.id === id);
  if (!trazado) {
    return { ok: false, message: "No se encontró el trazado." };
  }

  if (Object.hasOwn(changes, "fecha")) {
    const nextFecha = typeof changes.fecha === "string" ? changes.fecha.trim() : "";
    if (nextFecha !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(nextFecha)) {
      return { ok: false, message: "Fecha de trazado inválida." };
    }
    trazado.fecha = nextFecha;
  }

  if (Object.hasOwn(changes, "aprobacion")) {
    const nextAprob = typeof changes.aprobacion === "string" ? changes.aprobacion.trim() : "";
    if (nextAprob !== "" && nextAprob !== "unanimidad" && nextAprob !== "mayoria") {
      return { ok: false, message: "Aprobación de trazado inválida." };
    }
    trazado.aprobacion = nextAprob;
  }

  saveState();
  return { ok: true, trazado };
}

export function deleteTrazadoAnterior(id) {
  if (!Array.isArray(state.trazadosAnteriores)) {
    return { ok: false, message: "No se encontró el trazado." };
  }
  const index = state.trazadosAnteriores.findIndex((item) => item.id === id);
  if (index === -1) {
    return { ok: false, message: "No se encontró el trazado." };
  }
  state.trazadosAnteriores.splice(index, 1);
  saveState();
  return { ok: true };
}

export function setBajoMallete(nextValue) {
  const list = Array.isArray(state.trazadosAnteriores) ? state.trazadosAnteriores : [];
  if (list.length > 0) {
    return {
      ok: false,
      message: "Elimina las actas para cambiar Bajo Mallete.",
    };
  }
  state.bajoMallete = Boolean(nextValue);
  saveState();
  return { ok: true, bajoMallete: state.bajoMallete };
}

export function getCurrentCargoLabel(slotOrRole) {
  const roleKey = typeof slotOrRole === "string" ? slotOrRole : slotOrRole?.role;
  if (!roleKey) return "";
  const custom = state.cargoLabelOverrides?.[roleKey];
  return typeof custom === "string" && custom.trim() ? custom.trim() : roleKey;
}

export function updateCurrentCargoLabel(roleKey, rawLabel) {
  if (!roleKey || !state.slots.some((s) => s.role === roleKey)) {
    return { ok: false, message: "No se encontró el cargo seleccionado." };
  }
  const cleanLabel = normalizeDisplay(rawLabel || "");
  if (!cleanLabel || cleanLabel.length > 30 || !VALID_NAME_REGEX.test(cleanLabel)) {
    return {
      ok: false,
      message: "El cargo no puede estar vacío y solo admite los caracteres autorizados.",
    };
  }

  if (!state.cargoLabelOverrides || typeof state.cargoLabelOverrides !== "object") {
    state.cargoLabelOverrides = {};
  }

  if (cleanLabel === roleKey) {
    delete state.cargoLabelOverrides[roleKey];
  } else {
    state.cargoLabelOverrides[roleKey] = cleanLabel;
  }

  saveState();
  return { ok: true, label: getCurrentCargoLabel(roleKey) };
}

export function resetCurrentCargoLabel(roleKey) {
  if (!roleKey) {
    return { ok: false, message: "Cargo inválido." };
  }
  if (state.cargoLabelOverrides && Object.hasOwn(state.cargoLabelOverrides, roleKey)) {
    delete state.cargoLabelOverrides[roleKey];
    saveState();
  }
  return { ok: true, label: roleKey };
}

export function getExtraSlotCondition(extraSlot, cargoAssignments) {
  if (!extraSlot || !extraSlot.personId || extraSlot.personId === DESIERTO_ID) {
    return "---";
  }
  const effectiveLabel = (extraSlot.label || "").trim();
  const assignment = cargoAssignments?.[extraSlot.personId];
  if (
    assignment &&
    assignment.pinned === true &&
    assignment.cargo &&
    effectiveLabel &&
    normalizeKey(assignment.cargo) === normalizeKey(effectiveLabel)
  ) {
    return "---";
  }
  return getProTemporeLabel();
}

export function addExtraTenidaSlot() {
  if (!Array.isArray(state.extraTenidaSlots)) {
    state.extraTenidaSlots = [];
  }
  const slot = {
    id: `extra-${createId()}`,
    label: "",
    personId: null,
  };
  state.extraTenidaSlots.push(slot);
  saveState();
  return { ok: true, slot };
}

export function updateExtraTenidaSlotLabel(id, rawLabel) {
  const list = Array.isArray(state.extraTenidaSlots) ? state.extraTenidaSlots : [];
  const slot = list.find((s) => s.id === id);
  if (!slot) {
    return { ok: false, message: "No se encontró el cargo adicional." };
  }
  const cleanLabel = normalizeDisplay(rawLabel || "");
  if (cleanLabel && (cleanLabel.length > 30 || !VALID_NAME_REGEX.test(cleanLabel))) {
    return {
      ok: false,
      message: "El cargo solo admite los caracteres autorizados.",
    };
  }
  slot.label = cleanLabel;
  saveState();
  return { ok: true, slot };
}

export function assignPersonToExtraTenidaSlot(id, personId) {
  const list = Array.isArray(state.extraTenidaSlots) ? state.extraTenidaSlots : [];
  const slot = list.find((s) => s.id === id);
  if (!slot) {
    return { ok: false, message: "No se encontró el cargo adicional." };
  }
  slot.personId = personId || null;
  saveState();
  return { ok: true, slot };
}

export function removeExtraTenidaSlot(id) {
  if (!Array.isArray(state.extraTenidaSlots)) {
    return { ok: false, message: "No se encontró el cargo adicional." };
  }
  const index = state.extraTenidaSlots.findIndex((s) => s.id === id);
  if (index === -1) {
    return { ok: false, message: "No se encontró el cargo adicional." };
  }
  state.extraTenidaSlots.splice(index, 1);
  saveState();
  return { ok: true };
}

export function updateRegisteredPerson(personId, rawName) {
  const person = state.registered.find((item) => item && item.id === personId);
  if (!person) {
    return { ok: false, reason: "person-not-found", message: "No se encontró la persona." };
  }
  const cleanName = normalizeDisplay(rawName || "");
  if (!cleanName) {
    return { ok: false, reason: "empty", message: "El nombre no puede quedar vacío." };
  }
  if (!VALID_NAME_REGEX.test(cleanName)) {
    return {
      ok: false,
      reason: "invalid",
      message: "Solo se permiten letras, números, espacios y los símbolos . : - _ ° ∴",
    };
  }
  const key = normalizeKey(cleanName);
  const duplicate = state.registered.some(
    (p) => p && p.id !== personId && normalizeKey(p.name) === key
  );
  if (duplicate) {
    return { ok: false, reason: "duplicate", message: "Ya existe una persona con ese nombre." };
  }
  person.name = cleanName;
  saveState();
  return { ok: true, person };
}

export function getProTemporeLabel() {
  return String(state.proTemporeText || "").trim() || "P.T.";
}

export function updateProTemporeText(text) {
  state.proTemporeText = typeof text === "string" ? text : "";
  saveState();
  return { ok: true, proTemporeText: state.proTemporeText };
}

export function getSackCirculationTitle() {
  return String(state.sackCirculationTitle || "").trim() || "CIRCULACIÓN DE LOS SACOS";
}

export function getProSackLabel() {
  return String(state.proSackLabel || "").trim() || "Logia";
}

export function updateSackCirculationTitle(text) {
  state.sackCirculationTitle = typeof text === "string" ? text : "";
  saveState();
  return { ok: true, value: getSackCirculationTitle() };
}

export function updateProSackLabel(text) {
  state.proSackLabel = typeof text === "string" ? text : "";
  saveState();
  return { ok: true, value: getProSackLabel() };
}

export function updateSackCirculation(changes = {}) {
  if (!state.tenida.sackCirculation || typeof state.tenida.sackCirculation !== "object") {
    state.tenida.sackCirculation = createDefaultSackCirculation();
  }
  const sc = state.tenida.sackCirculation;
  if (Object.hasOwn(changes, "beneficenciaChecked")) {
    sc.beneficenciaChecked = Boolean(changes.beneficenciaChecked);
    if (!sc.beneficenciaChecked) sc.beneficenciaAmount = "";
  }
  if (Object.hasOwn(changes, "beneficenciaAmount")) {
    sc.beneficenciaAmount = typeof changes.beneficenciaAmount === "string" ? changes.beneficenciaAmount : "";
  }
  if (Object.hasOwn(changes, "proSackChecked")) {
    sc.proSackChecked = Boolean(changes.proSackChecked);
    if (!sc.proSackChecked) sc.proSackAmount = "";
  }
  if (Object.hasOwn(changes, "proSackAmount")) {
    sc.proSackAmount = typeof changes.proSackAmount === "string" ? changes.proSackAmount : "";
  }
  saveState();
  return { ok: true, sackCirculation: sc };
}

export function updateConclusion(value) {
  const v = typeof value === "string" ? value.trim() : "";
  state.tenida.conclusion = v === "unanimidad" || v === "mayoria" ? v : "";
  saveState();
  return { ok: true, conclusion: state.tenida.conclusion };
}

export function addInstitution(rawName) {
  if (!Array.isArray(state.institutions)) {
    state.institutions = [];
  }
  const cleanName = String(rawName || "").trim().replace(/\s+/g, " ");
  if (!cleanName) {
    return { ok: false, message: "Ingresa el nombre de la institución o cuerpo." };
  }
  const key = normalizeKey(cleanName);
  if (state.institutions.some((i) => normalizeKey(i.name) === key)) {
    return { ok: false, message: "Esa institución o cuerpo ya está registrada." };
  }
  const inst = {
    id: `institution-${createId()}`,
    name: cleanName,
  };
  state.institutions.push(inst);
  saveState();
  return { ok: true, institution: inst };
}

export function updateInstitution(id, rawName) {
  const list = Array.isArray(state.institutions) ? state.institutions : [];
  const target = list.find((i) => i.id === id);
  if (!target) {
    return { ok: false, message: "No se encontró la institución." };
  }
  const cleanName = String(rawName || "").trim().replace(/\s+/g, " ");
  if (!cleanName) {
    return { ok: false, message: "El nombre no puede quedar vacío." };
  }
  const key = normalizeKey(cleanName);
  if (list.some((i) => i.id !== id && normalizeKey(i.name) === key)) {
    return { ok: false, message: "Ya existe otra institución con ese nombre." };
  }
  target.name = cleanName;
  saveState();
  return { ok: true, institution: target };
}

export function deleteInstitution(id) {
  if (!Array.isArray(state.institutions)) {
    return { ok: false, message: "No se encontró la institución." };
  }
  const idx = state.institutions.findIndex((i) => i.id === id);
  if (idx === -1) {
    return { ok: false, message: "No se encontró la institución." };
  }
  state.institutions.splice(idx, 1);
  if (
    state.tenida.plancha &&
    state.tenida.plancha.tipoRemitente === "institucion" &&
    state.tenida.plancha.remitenteId === id
  ) {
    state.tenida.plancha.remitenteId = "";
  }
  saveState();
  return { ok: true };
}

export function updatePlancha(changes = {}) {
  if (!state.tenida.plancha || typeof state.tenida.plancha !== "object") {
    state.tenida.plancha = createDefaultPlancha();
  }
  const pl = state.tenida.plancha;
  if (Object.hasOwn(changes, "sinNumero")) {
    pl.sinNumero = Boolean(changes.sinNumero);
    if (pl.sinNumero) pl.numero = "";
  }
  if (Object.hasOwn(changes, "numero")) {
    pl.numero = pl.sinNumero ? "" : String(changes.numero || "");
  }
  if (Object.hasOwn(changes, "tipoRemitente")) {
    const nextTipo = changes.tipoRemitente;
    const validTipo = nextTipo === "mason" || nextTipo === "institucion" ? nextTipo : "";
    if (pl.tipoRemitente !== validTipo) {
      pl.tipoRemitente = validTipo;
      pl.remitenteId = "";
    }
  }
  if (Object.hasOwn(changes, "remitenteId")) {
    pl.remitenteId = typeof changes.remitenteId === "string" ? changes.remitenteId : "";
  }
  if (Object.hasOwn(changes, "contenido")) {
    pl.contenido = typeof changes.contenido === "string" ? changes.contenido : "";
  }
  saveState();
  return { ok: true, plancha: pl };
}

export function savePlanchaDraft() {
  const pl = state.tenida.plancha || createDefaultPlancha();
  const sinNumero = Boolean(pl.sinNumero);
  const numero = sinNumero ? "" : String(pl.numero || "").trim();
  const tipoRemitente =
    pl.tipoRemitente === "mason" || pl.tipoRemitente === "institucion"
      ? pl.tipoRemitente
      : "";
  const remitenteId = tipoRemitente ? String(pl.remitenteId || "").trim() : "";
  const contenido = String(pl.contenido || "").trim();

  if (!sinNumero && !numero) {
    return { ok: false, field: "numero", message: "Ingresa el número de plancha o marca S/N." };
  }
  if (!tipoRemitente) {
    return { ok: false, field: "tipoRemitente", message: "Selecciona si la plancha es de un H∴ Masón o Cuerpo o Autoridad." };
  }
  if (!remitenteId) {
    return { ok: false, field: "remitenteId", message: "Selecciona el remitente de la plancha." };
  }
  if (!contenido) {
    return { ok: false, field: "contenido", message: "Ingresa el contenido de la plancha." };
  }

  let remitenteNombre = "";
  if (tipoRemitente === "mason") {
    remitenteNombre = state.registered.find((p) => p && p.id === remitenteId)?.name || "";
  } else {
    remitenteNombre = (state.institutions || []).find((i) => i && i.id === remitenteId)?.name || "";
  }

  if (!Array.isArray(state.tenida.planchas)) {
    state.tenida.planchas = [];
  }
  const maxOrden = state.tenida.planchas.reduce((acc, item) => Math.max(acc, item.orden || 0), 0);
  const newPlancha = {
    id: `plancha-${createId()}`,
    orden: maxOrden + 1,
    sinNumero,
    numero,
    tipoRemitente,
    remitenteId,
    remitenteNombre,
    contenido: String(pl.contenido || ""),
  };
  state.tenida.planchas.push(newPlancha);
  state.tenida.plancha = createDefaultPlancha();
  saveState();
  return { ok: true, plancha: newPlancha };
}

export function updateSavedPlancha(id, changes = {}) {
  const list = Array.isArray(state.tenida.planchas) ? state.tenida.planchas : [];
  const target = list.find((item) => item && item.id === id);
  if (!target) {
    return { ok: false, message: "No se encontró la plancha." };
  }
  if (Object.hasOwn(changes, "sinNumero")) {
    target.sinNumero = Boolean(changes.sinNumero);
    if (target.sinNumero) target.numero = "";
  }
  if (Object.hasOwn(changes, "numero")) {
    target.numero = target.sinNumero ? "" : String(changes.numero || "");
  }
  if (Object.hasOwn(changes, "tipoRemitente")) {
    const validTipo =
      changes.tipoRemitente === "mason" || changes.tipoRemitente === "institucion"
        ? changes.tipoRemitente
        : "";
    if (target.tipoRemitente !== validTipo) {
      target.tipoRemitente = validTipo;
      target.remitenteId = "";
      target.remitenteNombre = "";
    }
  }
  if (Object.hasOwn(changes, "remitenteId")) {
    const nextId = typeof changes.remitenteId === "string" ? changes.remitenteId : "";
    target.remitenteId = nextId;
    if (target.tipoRemitente === "mason") {
      target.remitenteNombre = state.registered.find((p) => p && p.id === nextId)?.name || "";
    } else if (target.tipoRemitente === "institucion") {
      target.remitenteNombre = (state.institutions || []).find((i) => i && i.id === nextId)?.name || "";
    } else {
      target.remitenteNombre = "";
    }
  }
  if (Object.hasOwn(changes, "contenido")) {
    target.contenido = typeof changes.contenido === "string" ? changes.contenido : "";
  }
  saveState();
  return { ok: true, plancha: target };
}

export function deleteSavedPlancha(id) {
  if (!Array.isArray(state.tenida.planchas)) {
    return { ok: false, message: "No se encontró la plancha." };
  }
  const idx = state.tenida.planchas.findIndex((item) => item && item.id === id);
  if (idx === -1) {
    return { ok: false, message: "No se encontró la plancha." };
  }
  state.tenida.planchas.splice(idx, 1);
  state.tenida.planchas.forEach((item, index) => {
    item.orden = index + 1;
  });
  saveState();
  return { ok: true };
}
