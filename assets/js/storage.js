import {
  DESIERTO_ID,
  MAX_S1_BOXES,
  ROLES,
  STORAGE_KEY,
  VALID_GRADO_REGEX,
  VALID_NAME_REGEX,
  VALID_TENIDA_TIPO_REGEX,
} from "./config.js";
import { createDefaultCatalogs, createDefaultSlots, state } from "./state.js";
import {
  normalizeDisplay,
  normalizeKey,
  sanitizeCatalog,
  sanitizeHistorialTenidas,
  sanitizeTenida,
} from "./validation.js";

/**
 * Persiste el estado actual en localStorage manteniendo compatibilidad con la clave existente.
 */
export function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        tenida: state.tenida,
        catalogos: state.catalogos,
        historialTenidas: state.historialTenidas,
        registered: state.registered,
        slots: state.slots,
        s1SelectedIds: state.s1SelectedIds,
        cargoAssignments: state.cargoAssignments,
        selectedIds: state.selectedIds,
      })
    );
  } catch (_) {
    // Ignorar errores si localStorage no está disponible
  }
}

/**
 * Carga y sanea el estado guardado en localStorage, manteniendo compatibilidad con datos previos.
 */
export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    let cleaned = false;

    const defaultCatalogs = createDefaultCatalogs();
    if (parsed.catalogos && typeof parsed.catalogos === "object") {
      if (Array.isArray(parsed.catalogos.tiposTenida)) {
        const tiposRes = sanitizeCatalog(parsed.catalogos.tiposTenida, VALID_TENIDA_TIPO_REGEX);
        state.catalogos.tiposTenida = tiposRes.list;
        if (tiposRes.changed) cleaned = true;
      } else {
        state.catalogos.tiposTenida = defaultCatalogs.tiposTenida;
        cleaned = true;
      }

      if (Array.isArray(parsed.catalogos.gradosTrabajo)) {
        const gradosRes = sanitizeCatalog(parsed.catalogos.gradosTrabajo, VALID_GRADO_REGEX);
        state.catalogos.gradosTrabajo = gradosRes.list;
        if (gradosRes.changed) cleaned = true;
      } else {
        state.catalogos.gradosTrabajo = defaultCatalogs.gradosTrabajo;
        cleaned = true;
      }
    } else {
      // Migración inicial desde datos anteriores sin `catalogos`
      state.catalogos = defaultCatalogs;
      cleaned = true;
    }

    const tenidaResult = sanitizeTenida(
      parsed.tenida,
      state.catalogos.tiposTenida,
      state.catalogos.gradosTrabajo
    );
    state.tenida = tenidaResult.data;
    if (tenidaResult.changed) cleaned = true;

    if (Array.isArray(parsed.registered)) {
      state.registered = parsed.registered
        .filter((item) => {
          const valid =
            item &&
            typeof item.id === "string" &&
            typeof item.name === "string" &&
            VALID_NAME_REGEX.test(normalizeDisplay(item.name)) &&
            normalizeKey(item.name) !== "desierto";
          if (!valid) cleaned = true;
          return valid;
        })
        .map((item) => ({
          id: item.id,
          name: normalizeDisplay(item.name),
        }));
    }

    const validIds = new Set(state.registered.map((p) => p.id));
    const validRoles = new Set(ROLES);

    if (Array.isArray(parsed.slots) && parsed.slots.length === MAX_S1_BOXES) {
      state.slots = parsed.slots.map((slot, idx) => {
        const role = slot && validRoles.has(slot.role) ? slot.role : ROLES[idx];
        const pid = slot ? slot.personId : null;
        const validPid = pid === DESIERTO_ID || (typeof pid === "string" && validIds.has(pid)) ? pid : null;
        return { role, personId: validPid };
      });
    } else if (Array.isArray(parsed.section1Ids)) {
      const migrated = parsed.section1Ids.filter((id) => validIds.has(id)).slice(0, MAX_S1_BOXES);
      state.slots = ROLES.map((role, idx) => ({
        role,
        personId: migrated[idx] || null,
      }));
    } else {
      state.slots = createDefaultSlots();
    }

    if (Array.isArray(parsed.s1SelectedIds)) {
      state.s1SelectedIds = parsed.s1SelectedIds.filter((id) => validIds.has(id));
    }

    // Asegurar que toda persona asignada en slots (excepto Desierto) esté en s1SelectedIds
    state.slots.forEach((slot) => {
      if (
        slot.personId &&
        slot.personId !== DESIERTO_ID &&
        validIds.has(slot.personId) &&
        !state.s1SelectedIds.includes(slot.personId)
      ) {
        state.s1SelectedIds.push(slot.personId);
        cleaned = true;
      }
    });

    if (parsed.cargoAssignments && typeof parsed.cargoAssignments === "object" && !Array.isArray(parsed.cargoAssignments)) {
      const sanitizedCargos = {};
      const pinnedCargos = new Set();

      Object.entries(parsed.cargoAssignments).forEach(([personId, entry]) => {
        if (!validIds.has(personId) || personId === DESIERTO_ID || !entry || typeof entry !== "object") {
          cleaned = true;
          return;
        }

        const rawCargo = typeof entry.cargo === "string" && validRoles.has(entry.cargo) ? entry.cargo : "";
        if (entry.cargo && rawCargo !== entry.cargo) cleaned = true;

        let pinned = typeof entry.pinned === "boolean" ? entry.pinned : false;
        if (typeof entry.pinned !== "boolean") cleaned = true;

        if (pinned) {
          const targetSlot = state.slots.find((s) => s.role === rawCargo);
          const isConsistent =
            rawCargo !== "" &&
            !pinnedCargos.has(rawCargo) &&
            targetSlot &&
            targetSlot.personId === personId;

          if (isConsistent) {
            pinnedCargos.add(rawCargo);
          } else {
            pinned = false;
            cleaned = true;
          }
        }

        sanitizedCargos[personId] = {
          cargo: rawCargo,
          pinned,
        };
      });

      state.cargoAssignments = sanitizedCargos;
    } else {
      state.cargoAssignments = {};
      if (parsed.cargoAssignments !== undefined) cleaned = true;
    }

    if (Array.isArray(parsed.selectedIds)) {
      state.selectedIds = parsed.selectedIds.filter((id) => validIds.has(id));
    }

    const histResult = sanitizeHistorialTenidas(parsed.historialTenidas);
    state.historialTenidas = histResult.list;
    if (histResult.changed) cleaned = true;

    if (cleaned) {
      saveState();
    }
  } catch (_) {
    // Ignorar datos corruptos
  }
}
