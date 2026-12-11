import {
  DESIERTO_ID,
  MAX_S1_BOXES,
  ROLES,
  STORAGE_KEY,
  VALID_NAME_REGEX,
} from "./config.js";
import { createDefaultSlots, state } from "./state.js";
import { normalizeDisplay, normalizeKey, sanitizeTenida } from "./validation.js";

/**
 * Persiste el estado actual en localStorage manteniendo compatibilidad con la clave existente.
 */
export function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        tenida: state.tenida,
        registered: state.registered,
        slots: state.slots,
        s1SelectedIds: state.s1SelectedIds,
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

    const tenidaResult = sanitizeTenida(parsed.tenida);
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

    if (Array.isArray(parsed.selectedIds)) {
      state.selectedIds = parsed.selectedIds.filter((id) => validIds.has(id));
    }

    if (cleaned) {
      saveState();
    }
  } catch (_) {
    // Ignorar datos corruptos
  }
}
