import {
  ATTENDANCE_GROUPS,
  DESIERTO_ID,
  MAX_S1_BOXES,
  ROLES,
  STORAGE_KEY,
  VALID_GRADO_REGEX,
  VALID_NAME_REGEX,
  VALID_TENIDA_TIPO_REGEX,
} from "./config.js";
import { createDefaultCatalogs, createDefaultSlots, createDefaultTemplateRoles, createDefaultTrazadosAnteriores, createId, state } from "./state.js";
import {
  normalizeDisplay,
  normalizeKey,
  sanitizeCatalog,
  sanitizeHistorialTenidas,
  sanitizeTenida,
} from "./validation.js";


export function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        tenida: state.tenida,
        catalogos: state.catalogos,
        historialTenidas: state.historialTenidas,
        registered: state.registered,
        customRoles: state.customRoles,
        templateRoles: state.templateRoles,
        slots: state.slots,
        s1SelectedIds: state.s1SelectedIds,
        cargoAssignments: state.cargoAssignments,
        masterDesiertoRoles: state.masterDesiertoRoles,
        proTemporeText: state.proTemporeText,
        sackCirculationTitle: state.sackCirculationTitle,
        proSackLabel: state.proSackLabel,
        institutions: state.institutions,
        attendanceDistribution: state.attendanceDistribution,
        cargoLabelOverrides: state.cargoLabelOverrides,
        extraTenidaSlots: state.extraTenidaSlots,
        trazadosAnteriores: state.trazadosAnteriores,
        bajoMallete: state.bajoMallete,
        selectedIds: state.selectedIds,
        dispatchSettings: state.dispatchSettings,
        documentTypes: state.documentTypes,
        normativaTypes: state.normativaTypes,
        autorizacionesTypes: state.autorizacionesTypes,
        informesTypes: state.informesTypes,
        informesGrados: state.informesGrados,
        informesActividades: state.informesActividades,
        defaultTenidaData: state.defaultTenidaData,
        attendanceSettings: state.attendanceSettings,
      })
    );
  } catch (err) {
    console.error("Error guardando estado en localStorage:", err);
  }
}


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
    const fixedRoleKeys = new Set(ROLES.map((r) => normalizeKey(r)));
    const seenCustomKeys = new Set();

    if (Array.isArray(parsed.customRoles)) {
      state.customRoles = parsed.customRoles
        .filter((item) => {
          if (!item || typeof item.id !== "string" || typeof item.name !== "string") {
            cleaned = true;
            return false;
          }
          const cleanName = normalizeDisplay(item.name);
          const key = normalizeKey(cleanName);
          if (!cleanName || fixedRoleKeys.has(key) || seenCustomKeys.has(key)) {
            cleaned = true;
            return false;
          }
          seenCustomKeys.add(key);
          return true;
        })
        .map((item) => ({
          id: item.id,
          name: normalizeDisplay(item.name),
          createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
        }));
    } else {
      state.customRoles = [];
      if (parsed.customRoles !== undefined) cleaned = true;
    }

    if (Array.isArray(parsed.templateRoles) && parsed.templateRoles.length > 0) {
      state.templateRoles = parsed.templateRoles
        .filter((r) => r && typeof r.id === "string" && r.id.trim() && typeof r.label === "string" && r.label.trim())
        .map((r) => ({ id: r.id.trim(), label: r.label.trim() }));
      if (state.templateRoles.length === 0) {
        state.templateRoles = createDefaultTemplateRoles();
        cleaned = true;
      }
    } else {
      const migratedBase = ROLES.map((label, index) => ({
        id: "role-base-" + index,
        label,
      }));
      const migratedCustom = (state.customRoles || []).map((r) => ({
        id: r.id,
        label: r.name,
      }));
      state.templateRoles = [...migratedBase, ...migratedCustom];
      cleaned = true;
    }

    const allOrderedRoles = state.templateRoles.map((r) => r.label);
    const validRoles = new Set(allOrderedRoles);

    if (Array.isArray(parsed.slots) && parsed.slots.length >= MAX_S1_BOXES) {
      const slotByRole = new Map();
      parsed.slots.forEach((slot) => {
        if (slot && typeof slot.role === "string" && validRoles.has(slot.role)) {
          const pid = slot.personId;
          const validPid = pid === DESIERTO_ID || (typeof pid === "string" && validIds.has(pid)) ? pid : null;
          slotByRole.set(slot.role, validPid);
        }
      });
      state.slots = allOrderedRoles.map((role) => ({
        role,
        personId: slotByRole.has(role) ? slotByRole.get(role) : null,
      }));
    } else if (Array.isArray(parsed.section1Ids)) {
      const migrated = parsed.section1Ids.filter((id) => validIds.has(id)).slice(0, MAX_S1_BOXES);
      state.slots = allOrderedRoles.map((role, idx) => ({
        role,
        personId: idx < MAX_S1_BOXES ? migrated[idx] || null : null,
      }));
    } else {
      state.slots = allOrderedRoles.map((role) => ({ role, personId: null }));
    }

    if (Array.isArray(parsed.masterDesiertoRoles)) {
      state.masterDesiertoRoles = parsed.masterDesiertoRoles.filter((r) => validRoles.has(r));
    } else {
      state.masterDesiertoRoles = state.slots
        .filter((s) => s.personId === DESIERTO_ID)
        .map((s) => s.role);
      if (parsed.masterDesiertoRoles !== undefined || state.masterDesiertoRoles.length > 0) {
        cleaned = true;
      }
    }

    if (Array.isArray(parsed.s1SelectedIds)) {
      state.s1SelectedIds = parsed.s1SelectedIds.filter((id) => validIds.has(id));
    }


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
          if (rawCargo !== "" && !pinnedCargos.has(rawCargo) && targetSlot) {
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

    const rawDist =
      parsed.attendanceDistribution && typeof parsed.attendanceDistribution === "object"
        ? parsed.attendanceDistribution
        : {};
    const sanitizedDist = {};
    ATTENDANCE_GROUPS.forEach(({ key }) => {
      const rawArr = rawDist[key];
      if (!Array.isArray(rawArr)) {
        sanitizedDist[key] = [];
        if (rawArr !== undefined || parsed.attendanceDistribution !== undefined) cleaned = true;
        return;
      }
      if (rawArr.includes(DESIERTO_ID)) {
        sanitizedDist[key] = [DESIERTO_ID];
        if (rawArr.length !== 1) cleaned = true;
        return;
      }
      const seenGroup = new Set();
      sanitizedDist[key] = rawArr.filter((id) => {
        if (typeof id !== "string" || !validIds.has(id) || seenGroup.has(id)) {
          cleaned = true;
          return false;
        }
        seenGroup.add(id);
        return true;
      });
    });
    state.attendanceDistribution = sanitizedDist;

    state.proTemporeText =
      typeof parsed.proTemporeText === "string" ? parsed.proTemporeText : "";
    state.sackCirculationTitle =
      typeof parsed.sackCirculationTitle === "string"
        ? parsed.sackCirculationTitle
        : "Circulación de los sacos";
    if (state.sackCirculationTitle.trim() === "∴ CIRCULACIÓN ∴ DE ∴ SACOS") {
      state.sackCirculationTitle = "∴ Circulación ∴ de ∴ sacos";
      cleaned = true;
    }
    state.proSackLabel =
      typeof parsed.proSackLabel === "string"
        ? parsed.proSackLabel
        : "Logia";
    const rawSack =
      parsed.tenida &&
      typeof parsed.tenida === "object" &&
      parsed.tenida.sackCirculation &&
      typeof parsed.tenida.sackCirculation === "object"
        ? parsed.tenida.sackCirculation
        : null;
    state.tenida.sackCirculation = {
      beneficenciaChecked: Boolean(rawSack?.beneficenciaChecked),
      beneficenciaAmount:
        typeof rawSack?.beneficenciaAmount === "string"
          ? rawSack.beneficenciaAmount
          : "",
      proSackChecked: Boolean(rawSack?.proSackChecked),
      proSackAmount:
        typeof rawSack?.proSackAmount === "string"
          ? rawSack.proSackAmount
          : "",
    };
    const rawConclusion =
      parsed.tenida && typeof parsed.tenida.conclusion === "string"
        ? parsed.tenida.conclusion.trim()
        : "";
    state.tenida.conclusion =
      rawConclusion === "unanimidad" || rawConclusion === "mayoria"
        ? rawConclusion
        : "";
    state.institutions = Array.isArray(parsed.institutions)
      ? parsed.institutions
          .filter((item) => item && typeof item === "object" && typeof item.name === "string" && item.name.trim())
          .map((item) => ({
            id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : `institution-${createId()}`,
            name: item.name.trim(),
          }))
      : [];
    const rawPlancha =
      parsed.tenida &&
      typeof parsed.tenida === "object" &&
      parsed.tenida.plancha &&
      typeof parsed.tenida.plancha === "object"
        ? parsed.tenida.plancha
        : null;
    const rawTipo = typeof rawPlancha?.tipoRemitente === "string" ? rawPlancha.tipoRemitente.trim() : "";
    const validTipo = rawTipo === "mason" || rawTipo === "institucion" ? rawTipo : "";
    state.tenida.plancha = {
      sinNumero: Boolean(rawPlancha?.sinNumero),
      numero: Boolean(rawPlancha?.sinNumero)
        ? ""
        : typeof rawPlancha?.numero === "string"
          ? rawPlancha.numero
          : "",
      tipoRemitente: validTipo,
      remitenteId: validTipo && typeof rawPlancha?.remitenteId === "string" ? rawPlancha.remitenteId : "",
      contenido: typeof rawPlancha?.contenido === "string" ? rawPlancha.contenido : "",
    };
    const rawPlanchas =
      parsed.tenida && typeof parsed.tenida === "object" && Array.isArray(parsed.tenida.planchas)
        ? parsed.tenida.planchas
        : [];
    state.tenida.planchas = rawPlanchas
      .filter((item) => item && typeof item === "object")
      .map((item, idx) => {
        const tipo = item.tipoRemitente === "mason" || item.tipoRemitente === "institucion" ? item.tipoRemitente : "";
        const sinNum = Boolean(item.sinNumero);
        return {
          id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : `plancha-${createId()}`,
          orden: typeof item.orden === "number" && item.orden > 0 ? item.orden : idx + 1,
          sinNumero: sinNum,
          numero: sinNum ? "" : typeof item.numero === "string" ? item.numero : "",
          tipoRemitente: tipo,
          remitenteId: tipo && typeof item.remitenteId === "string" ? item.remitenteId : "",
          remitenteNombre: typeof item.remitenteNombre === "string" ? item.remitenteNombre : "",
          contenido: typeof item.contenido === "string" ? item.contenido : "",
          pasaOrdenDia: Boolean(item.pasaOrdenDia),
        };
      });

    state.tenida.decretosGlp =
      parsed.tenida && parsed.tenida.decretosGlp && typeof parsed.tenida.decretosGlp === "object"
        ? {
            referencia:
              typeof parsed.tenida.decretosGlp.referencia === "string"
                ? parsed.tenida.decretosGlp.referencia
                : "",
            descripcion:
              typeof parsed.tenida.decretosGlp.descripcion === "string"
                ? parsed.tenida.decretosGlp.descripcion
                : "",
          }
        : { referencia: "", descripcion: "" };

    const rawDocsGlp =
      parsed.tenida && typeof parsed.tenida === "object" && Array.isArray(parsed.tenida.documentosGlp)
        ? parsed.tenida.documentosGlp
        : [];
    state.tenida.documentosGlp = rawDocsGlp
      .filter((item) => item && typeof item === "object")
      .map((item, idx) => ({
        id:
          typeof item.id === "string" && item.id.trim()
            ? item.id.trim()
            : `document-${createId()}-${idx}`,
        tipo: typeof item.tipo === "string" ? item.tipo : "",
        referencia: typeof item.referencia === "string" ? item.referencia : "",
        asunto: typeof item.asunto === "string" ? item.asunto : "",
        pasaOrdenDia: Boolean(item.pasaOrdenDia),
      }));

    const rawDocsNormativa =
      parsed.tenida && typeof parsed.tenida === "object" && Array.isArray(parsed.tenida.documentosNormativa)
        ? parsed.tenida.documentosNormativa
        : [];
    state.tenida.documentosNormativa = rawDocsNormativa
      .filter((item) => item && typeof item === "object")
      .map((item, idx) => ({
        id:
          typeof item.id === "string" && item.id.trim()
            ? item.id.trim()
            : `normativa-${createId()}-${idx}`,
        tipo: typeof item.tipo === "string" ? item.tipo : "",
        referencia: typeof item.referencia === "string" ? item.referencia : "",
        asunto: typeof item.asunto === "string" ? item.asunto : "",
        pasaOrdenDia: Boolean(item.pasaOrdenDia),
      }));

    // Non-destructive migration: move legacy Normativa types out of documentosGlp
    const normativaTypeKeys = new Set([
      "j e a",
      "circulares",
      "gran tesoreria",
      "tribunal de justicia",
      "relacion de profanos",
      "reg extra",
      "afil extra",
    ]);
    const normalizeMigKey = (v) =>
      String(v || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[.∴]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
    const keptGlp = [];
    const existingNormIds = new Set(state.tenida.documentosNormativa.map((d) => d.id));
    state.tenida.documentosGlp.forEach((doc) => {
      if (normativaTypeKeys.has(normalizeMigKey(doc.tipo))) {
        if (!existingNormIds.has(doc.id)) {
          state.tenida.documentosNormativa.push(doc);
          existingNormIds.add(doc.id);
        }
        cleaned = true;
      } else {
        keptGlp.push(doc);
      }
    });
    state.tenida.documentosGlp = keptGlp;

    const rawDocsAutorizaciones =
      parsed.tenida && typeof parsed.tenida === "object" && Array.isArray(parsed.tenida.documentosAutorizaciones)
        ? parsed.tenida.documentosAutorizaciones
        : [];
    state.tenida.documentosAutorizaciones = rawDocsAutorizaciones
      .filter((item) => item && typeof item === "object")
      .map((item, idx) => ({
        id:
          typeof item.id === "string" && item.id.trim()
            ? item.id.trim()
            : `autorizacion-${createId()}-${idx}`,
        tipo: typeof item.tipo === "string" ? item.tipo : "",
        referencia: typeof item.referencia === "string" ? item.referencia : "",
        asunto: typeof item.asunto === "string" ? item.asunto : "",
        pasaOrdenDia: Boolean(item.pasaOrdenDia),
      }));

    state.tenida.despachoDesierto = Boolean(parsed.tenida?.despachoDesierto);

    const rawInformes =
      parsed.tenida && typeof parsed.tenida === "object" && Array.isArray(parsed.tenida.informesPedidos)
        ? parsed.tenida.informesPedidos
        : [];
    state.tenida.informesPedidos = rawInformes
      .filter((item) => item && typeof item === "object")
      .map((item, idx) => ({
        id:
          typeof item.id === "string" && item.id.trim()
            ? item.id.trim()
            : `informe-${createId()}-${idx}`,
        tipo: typeof item.tipo === "string" ? item.tipo : "pasar-grado-superior",
        personaId: typeof item.personaId === "string" ? item.personaId : "",
        personaNombre: typeof item.personaNombre === "string" ? item.personaNombre : "",
        gradoDestino:
          item.gradoDestino === "Compañero" || item.gradoDestino === "Maestro"
            ? item.gradoDestino
            : "",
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
          item.estado === "posponer" &&
          typeof item.fechaPosposicion === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.fechaPosposicion)
            ? item.fechaPosposicion
            : "",
        orden: typeof item.orden === "number" && item.orden > 0 ? item.orden : idx + 1,
      }));
    state.tenida.informesSilencio = Boolean(parsed.tenida?.informesSilencio);
    state.tenida.ordenDelDia =
      parsed.tenida && typeof parsed.tenida === "object" && Array.isArray(parsed.tenida.ordenDelDia)
        ? parsed.tenida.ordenDelDia
            .filter((x) => x && typeof x === "object" && x.id)
            .map((x) => ({ ...x, acuerdo: typeof x.acuerdo === "string" ? x.acuerdo : "" }))
        : [];

    state.dispatchSettings =
      parsed.dispatchSettings && typeof parsed.dispatchSettings === "object"
        ? {
            documentsTitle:
              typeof parsed.dispatchSettings.documentsTitle === "string"
                ? parsed.dispatchSettings.documentsTitle
                : "DECRETOS Y RESOLUCIONES DE GLP",
            normativaTitle:
              typeof parsed.dispatchSettings.normativaTitle === "string"
                ? parsed.dispatchSettings.normativaTitle
                : "Normativa, Disposiciones y Ordenamientos de la G∴L∴P∴",
            autorizacionesTitle:
              typeof parsed.dispatchSettings.autorizacionesTitle === "string"
                ? parsed.dispatchSettings.autorizacionesTitle
                : "Autorizaciones, Ceses y Quites",
            plansTitle:
              typeof parsed.dispatchSettings.plansTitle === "string"
                ? parsed.dispatchSettings.plansTitle
                : "PLANCHAS",
            documentsVisible: parsed.dispatchSettings.documentsVisible !== false,
            normativaVisible: parsed.dispatchSettings.normativaVisible !== false,
            autorizacionesVisible: parsed.dispatchSettings.autorizacionesVisible !== false,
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

    if (Array.isArray(parsed.documentTypes)) {
      state.documentTypes = parsed.documentTypes
        .filter((item) => item && typeof item === "object" && typeof item.name === "string" && item.name.trim())
        .filter((item) => !normativaTypeKeys.has(normalizeMigKey(item.name)))
        .map((item, idx) => ({
          id:
            typeof item.id === "string" && item.id.trim()
              ? item.id.trim()
              : `doctype-${idx}`,
          name: item.name.trim(),
        }));
    }

    if (Array.isArray(parsed.normativaTypes)) {
      state.normativaTypes = parsed.normativaTypes
        .filter((item) => item && typeof item === "object" && typeof item.name === "string" && item.name.trim())
        .map((item, idx) => ({
          id:
            typeof item.id === "string" && item.id.trim()
              ? item.id.trim()
              : `normtype-${idx}`,
          name: item.name.trim(),
        }));
    }

    if (Array.isArray(parsed.autorizacionesTypes)) {
      state.autorizacionesTypes = parsed.autorizacionesTypes
        .filter((item) => item && typeof item === "object" && typeof item.name === "string" && item.name.trim())
        .map((item, idx) => ({
          id:
            typeof item.id === "string" && item.id.trim()
              ? item.id.trim()
              : `authtype-${idx}`,
          name: item.name.trim(),
        }));
    }

    const DEFAULT_INFORMES_TYPES = [
      { id: "pasar-grado-superior", name: "Pasar a grado superior" },
      { id: "lectura-tema", name: "Lectura de un tema" },
      { id: "informe", name: "Informe" },
      { id: "pedido", name: "Pedido" },
    ];
    if (Array.isArray(parsed.informesTypes) && parsed.informesTypes.length > 0) {
      const cleaned = parsed.informesTypes
        .filter((item) => item && typeof item === "object" && typeof item.name === "string" && item.name.trim())
        .map((item, idx) => ({
          id:
            typeof item.id === "string" && item.id.trim()
              ? item.id.trim()
              : `inftype-${idx}`,
          name: item.name.trim(),
        }));
      const seenIds = new Set(cleaned.map((x) => x.id));
      DEFAULT_INFORMES_TYPES.forEach((def) => {
        if (!seenIds.has(def.id)) {
          cleaned.push({ ...def });
        }
      });
      state.informesTypes = cleaned;
    }

    if (Array.isArray(parsed.informesGrados) && parsed.informesGrados.length > 0) {
      state.informesGrados = parsed.informesGrados
        .filter((item) => item && typeof item === "object" && typeof item.name === "string" && item.name.trim())
        .map((item, idx) => ({
          id:
            typeof item.id === "string" && item.id.trim()
              ? item.id.trim()
              : `infgrado-${idx}`,
          name: item.name.trim(),
        }));
    }

    if (Array.isArray(parsed.informesActividades) && parsed.informesActividades.length > 0) {
      state.informesActividades = parsed.informesActividades
        .filter((item) => item && typeof item === "object" && typeof item.name === "string" && item.name.trim())
        .map((item, idx) => ({
          id:
            typeof item.id === "string" && item.id.trim()
              ? item.id.trim()
              : `infact-${idx}`,
          name: item.name.trim(),
        }));
    }

    state.defaultTenidaData =
      parsed.defaultTenidaData && typeof parsed.defaultTenidaData === "object"
        ? {
            tipo: typeof parsed.defaultTenidaData.tipo === "string" ? parsed.defaultTenidaData.tipo : "",
            gradoTrabajo: typeof parsed.defaultTenidaData.gradoTrabajo === "string" ? parsed.defaultTenidaData.gradoTrabajo : "",
          }
        : { tipo: "", gradoTrabajo: "" };

    const defaultAttSet = {
      aa: { label: "En la Col∴ de AA∴:", visible: true },
      cc: { label: "En la Col∴ de CC∴:", visible: true },
      mm: { label: "En la Col∴ de MM∴:", visible: true },
      oriente: { label: "En el Or∴:", visible: true },
    };
    const nextAttSet = {};
    ["aa", "cc", "mm", "oriente"].forEach((k) => {
      const raw = parsed.attendanceSettings && parsed.attendanceSettings[k];
      nextAttSet[k] = {
        label: raw && typeof raw.label === "string" && raw.label.trim() ? raw.label.trim() : defaultAttSet[k].label,
        visible: raw ? raw.visible !== false : true,
      };
    });
    state.attendanceSettings = nextAttSet;

    const sanitizedOverrides = {};
    if (
      parsed.cargoLabelOverrides &&
      typeof parsed.cargoLabelOverrides === "object" &&
      !Array.isArray(parsed.cargoLabelOverrides)
    ) {
      Object.entries(parsed.cargoLabelOverrides).forEach(([roleKey, rawLabel]) => {
        if (typeof roleKey !== "string" || typeof rawLabel !== "string") {
          cleaned = true;
          return;
        }
        const trimmed = rawLabel.trim();
        if (!trimmed || trimmed === roleKey || trimmed.length > 30) {
          cleaned = true;
          return;
        }
        sanitizedOverrides[roleKey] = trimmed;
      });
    }
    state.cargoLabelOverrides = sanitizedOverrides;

    state.extraTenidaSlots = Array.isArray(parsed.extraTenidaSlots)
      ? parsed.extraTenidaSlots
          .filter((item) => item && typeof item === "object")
          .map((item) => {
            const rawId = typeof item.id === "string" ? item.id.trim() : "";
            const rawLabel = typeof item.label === "string" ? item.label.trim().slice(0, 30) : "";
            const rawPersonId = item.personId;
            const validPersonId =
              rawPersonId === DESIERTO_ID || (typeof rawPersonId === "string" && validIds.has(rawPersonId))
                ? rawPersonId
                : null;
            if (!rawId || rawPersonId !== validPersonId) cleaned = true;
            return {
              id: rawId || createId(),
              label: rawLabel,
              personId: validPersonId,
            };
          })
      : [];

    const sanitizedTrazados = Array.isArray(parsed.trazadosAnteriores)
      ? parsed.trazadosAnteriores
          .filter((item) => item && typeof item === "object")
          .map((item) => {
            const rawId = typeof item.id === "string" ? item.id.trim() : "";
            const rawFecha = typeof item.fecha === "string" ? item.fecha.trim() : "";
            const validFecha = /^\d{4}-\d{2}-\d{2}$/.test(rawFecha) ? rawFecha : "";
            const rawAprob = typeof item.aprobacion === "string" ? item.aprobacion.trim() : "";
            const validAprob =
              rawAprob === "unanimidad" || rawAprob === "mayoria"
                ? rawAprob
                : "";
            if (!rawId || rawFecha !== validFecha || rawAprob !== validAprob) cleaned = true;
            return {
              id: rawId || createId(),
              fecha: validFecha,
              aprobacion: validAprob,
            };
          })
      : [];
    state.trazadosAnteriores = sanitizedTrazados;
    state.bajoMallete =
      typeof parsed.bajoMallete === "boolean"
        ? parsed.bajoMallete
        : sanitizedTrazados.length === 0;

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

  }
}
