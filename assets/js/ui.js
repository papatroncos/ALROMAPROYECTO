import {
  ATTENDANCE_GROUPS,
  DESIERTO_ID,
  DESIERTO_LABEL,
  INVALID_CHAR_REGEX,
  INVALID_GRADO_CHAR_REGEX,
  INVALID_TENIDA_TIPO_CHAR_REGEX,
  MAX_S1_BOXES,
  MAX_TEMPLATE_SLOTS,
  MAX_TRAZADOS_ANTERIORES,
  MIN_TEMPLATE_SLOTS,
  VALID_NAME_REGEX,
} from "./config.js";
import {
  addCustomRole,
  addExtraTenidaSlot,
  addInstitution,
  deleteInstitution,
  updateInstitution,
  updatePlancha,
  savePlanchaDraft,
  deleteSavedPlancha,
  updateSavedPlancha,
  addGradoTrabajo,
  addTemplateRole,
  addTenidaTipo,
  addTrazadoAnterior,
  assignPersonToExtraTenidaSlot,
  createNewTenida,
  deleteCustomRole,
  deleteGradoTrabajo,
  deletePerson,
  deleteSavedActa,
  deleteTenidaTipo,
  deleteTrazadoAnterior,
  getAppState,
  getGradosTrabajo,
  getPeople,
  getRoles,
  getSlotCondition,
  getTenidaTipos,
  hasCurrentTenidaData,
  persistAppState,
  renameCustomRole,
  saveCurrentActa,
  savePerson,
  updateGradoTrabajo,
  updatePerson,
  updateTenidaField,
  updateTenidaTipo,
  getCurrentCargoLabel,
  getExtraSlotCondition,
  getProTemporeLabel,
  getProSackLabel,
  getSackCirculationTitle,
  getTemplateRoles,
  removeExtraTenidaSlot,
  removeTemplateRole,
  renameTemplateRole,
  syncCurrentSlotsFromTemplate,
  resetCurrentCargoLabel,
  updateCurrentCargoLabel,
  updateExtraTenidaSlotLabel,
  updateProTemporeText,
  updateProSackLabel,
  updateSackCirculation,
  updateSackCirculationTitle,
  updateConclusion,
  updateRegisteredPerson,
  updateTrazadoAnterior,
  setBajoMallete,
} from "./data-service.js";
import {
  convertCeremonialSymbols,
  normalizeCatalogKey,
  normalizeDisplay,
  normalizeKey,
  normalizeSearch,
} from "./validation.js";
import { generateTenidaWord, generateWordFromSnapshot, validateTenidaForWord } from "./word-service.js";

function applyCeremonialInputConversion(inputEl) {
  if (!inputEl || typeof inputEl.value !== "string" || !inputEl.value.includes(":.")) {
    return;
  }
  const raw = inputEl.value;
  const selStart = typeof inputEl.selectionStart === "number" ? inputEl.selectionStart : raw.length;
  const convertedBefore = convertCeremonialSymbols(raw.slice(0, selStart));
  const convertedAll = convertCeremonialSymbols(raw);
  inputEl.value = convertedAll;
  const nextPos = convertedBefore.length;
  if (typeof inputEl.setSelectionRange === "function") {
    inputEl.setSelectionRange(nextPos, nextPos);
  }
}

function getInitials(fullName) {
  const parts = normalizeDisplay(fullName).split(" ").filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return parts[0][0] + parts[parts.length - 1][0];
}

function createSvgIcon(type) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const paths = {
    edit: [
      "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7",
      "M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
    ],
    trash: [
      "M3 6h18",
      "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
      "M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
      "M10 11v6",
      "M14 11v6",
    ],
    check: ["M20 6 9 17l-5-5"],
    close: ["M18 6 6 18", "M6 6l12 12"],
    pin: [
      "M12 17v5",
      "M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z",
    ],
  };

  (paths[type] || []).forEach((d) => {
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  });

  return svg;
}

function createChevronSvg() {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", "m6 9 6 6 6-6");
  svg.appendChild(path);
  return svg;
}

function getFilteredSortedPeople(queryText) {
  const sorted = [...getPeople()].sort((a, b) =>
    a.name.localeCompare(b.name, "es", { sensitivity: "base" })
  );

  const query = normalizeSearch(queryText);
  if (!query) return sorted;

  const startsFull = [];
  const startsWord = [];
  const contains = [];

  sorted.forEach((person) => {
    const norm = normalizeSearch(person.name);
    const words = norm.split(" ").filter(Boolean);
    if (norm.startsWith(query)) {
      startsFull.push(person);
    } else if (words.some((w) => w.startsWith(query))) {
      startsWord.push(person);
    } else if (norm.includes(query)) {
      contains.push(person);
    }
  });

  return [...startsFull, ...startsWord, ...contains];
}

export function createUIController(dom) {
  const {
    btnGuardarActa,
    btnCancelarEdicion,
    btnGenerarWord,
    btnNuevaTenida,
    editingActaBanner,
    editingActaBannerText,
    sidebarPendingBadge,
    historyCount,
    historyEmpty,
    historyList,
    viewActaModal,
    viewActaModalTitle,
    viewActaModalBody,
    viewActaModalClose,
    viewActaModalOk,
    tenidaNumeroEl,
    tenidaTipoWrapper,
    tenidaTipoEl,
    tenidaTipoToggle,
    tenidaTipoListbox,
    tenidaFechaEl,
    tenidaFechaPickerBtn,
    tenidaFechaNativeEl,
    tenidaGradoWrapper,
    tenidaGradoEl,
    tenidaGradoToggle,
    tenidaGradoListbox,
    tenidaFeedback,
    tenidaFeedbackText,
    registerFeedback,
    registerFeedbackText,
    registeredCount,
    s1Boxes,
    s1SelectedCount,
    s1SelectedEmpty,
    s1SelectedList,
    proTemporeInput,
    sackCirculationTitleInput,
    proSackLabelInput,
    sackCirculationTitleEl,
    sackProLabelTextEl,
    sackBeneficenciaCheck,
    sackBeneficenciaAmount,
    sackProCheck,
    sackProAmount,
    conclusionRadios,
    planchaSinNumero,
    planchaNumero,
    planchaTipoRadios,
    planchaRemitenteWrapper,
    planchaRemitenteInput,
    planchaRemitenteToggle,
    planchaRemitenteListbox,
    planchaContenido,
    btnSavePlancha,
    planchasList,
    attendanceGroupsContainer,
    btnAddTrazado,
    bajoMalleteControl,
    toggleBajoMalleteEl,
    trazadosLimitNote,
    trazadosEmpty,
    trazadosList,
    confirmModal,
    confirmModalTitle,
    confirmModalMessage,
    confirmModalCancel,
    confirmModalConfirm,
  } = dom;

  const state = getAppState();
  const s1ComboControllers = [];
  const editingDesiertoRoles = new Set();
  let editingHistoryId = null;
  let lastSavedHistoryId = null;
  let isCurrentTenidaDirty = false;
  let isSavingActa = false;
  let activeAttendanceComposer = null;
  let switchViewHandler = null;
  let viewActaReturnFocus = null;
  let registerSuccessTimer = null;
  let tenidaSuccessTimer = null;
  let activeConfirmHandler = null;
  let previousFocusedElement = null;
  let isConfirmingDialog = false;

  function closeConfirmDialog() {
    confirmModal.hidden = true;
    activeConfirmHandler = null;
    isConfirmingDialog = false;
    if (previousFocusedElement && previousFocusedElement.isConnected) {
      previousFocusedElement.focus();
    }
    previousFocusedElement = null;
  }

  function openConfirmDialog({ title, message, confirmLabel, confirmVariant = "danger", onConfirm }) {
    if (!confirmModal.hidden) return;
    previousFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    isConfirmingDialog = false;
    confirmModal.setAttribute("role", "dialog");
    confirmModalTitle.textContent = title;
    confirmModalMessage.textContent = message;
    confirmModalCancel.hidden = false;
    confirmModalConfirm.hidden = false;
    confirmModalConfirm.textContent = confirmLabel || "Eliminar";
    confirmModalConfirm.className = confirmVariant === "primary" ? "btn-primary-modal" : "btn-danger";
    const modalIconEl = confirmModal.querySelector(".modal-icon");
    if (modalIconEl) {
      modalIconEl.classList.remove("is-primary", "is-warning");
      modalIconEl.classList.toggle("is-primary", confirmVariant === "primary");
    }
    activeConfirmHandler = onConfirm;
    confirmModal.hidden = false;
    requestAnimationFrame(() => {
      confirmModalCancel.focus();
    });
  }

  function openAlertDialog({
    title,
    message,
    type = "error",
    buttonLabel = "Aceptar",
    returnFocusTo = null,
  }) {
    if (!confirmModal.hidden) return;
    previousFocusedElement =
      returnFocusTo instanceof HTMLElement
        ? returnFocusTo
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    isConfirmingDialog = false;
    confirmModal.setAttribute("role", type === "error" ? "alertdialog" : "dialog");
    confirmModalTitle.textContent = title || "Aviso";
    confirmModalMessage.textContent = message || "";
    confirmModalCancel.hidden = true;
    confirmModalConfirm.hidden = false;
    confirmModalConfirm.textContent = buttonLabel || "Aceptar";
    confirmModalConfirm.className =
      type === "info" ? "btn-primary-modal" : type === "warning" ? "btn-warning-modal" : "btn-danger";
    const modalIconEl = confirmModal.querySelector(".modal-icon");
    if (modalIconEl) {
      modalIconEl.classList.remove("is-primary", "is-warning");
      if (type === "info") modalIconEl.classList.add("is-primary");
      if (type === "warning") modalIconEl.classList.add("is-warning");
    }
    activeConfirmHandler = () => {};
    confirmModal.hidden = false;
    requestAnimationFrame(() => {
      confirmModalConfirm.focus();
    });
  }

  confirmModalCancel.addEventListener("click", () => {
    closeConfirmDialog();
  });

  confirmModalConfirm.addEventListener("click", () => {
    if (isConfirmingDialog || typeof activeConfirmHandler !== "function") return;
    isConfirmingDialog = true;
    const handler = activeConfirmHandler;
    closeConfirmDialog();
    handler();
  });

  confirmModal.addEventListener("click", (e) => {
    if (e.target === confirmModal) {
      closeConfirmDialog();
    }
  });

  confirmModal.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeConfirmDialog();
      return;
    }
    if (e.key === "Tab") {
      const focusables = [confirmModalCancel, confirmModalConfirm].filter((el) => !el.hidden);
      const currentIdx = focusables.indexOf(document.activeElement);
      if (e.shiftKey) {
        if (currentIdx <= 0) {
          e.preventDefault();
          focusables[focusables.length - 1].focus();
        }
      } else if (currentIdx === focusables.length - 1) {
        e.preventDefault();
        focusables[0].focus();
      }
    }
  });

  function showTenidaFeedback(message, type, shouldShake, targetInput) {
    clearTimeout(tenidaSuccessTimer);
    [tenidaNumeroEl, tenidaTipoEl, tenidaGradoEl].forEach((el) => {
      el.classList.remove("is-error", "shake");
      el.removeAttribute("aria-invalid");
    });
    if (type === "error" && targetInput) {
      targetInput.classList.add("is-error");
      targetInput.setAttribute("aria-invalid", "true");
      if (shouldShake !== false) {
        targetInput.classList.remove("shake");
        void targetInput.offsetWidth;
        targetInput.classList.add("shake");
      }
    } else if (type !== "error") {
      tenidaSuccessTimer = setTimeout(() => {
        clearTenidaFeedback();
      }, 2600);
    }
    if (type === "error") {
      tenidaFeedback.className = "feedback";
      tenidaFeedbackText.textContent = "";
      if (targetInput && targetInput.dataset.errorNotified === message) {
        return;
      }
      if (targetInput) {
        targetInput.dataset.errorNotified = message;
      }
      openAlertDialog({
        title: message === "El año debe contener exactamente cuatro dígitos." ? "Fecha inválida" : "No se pudo completar la acción",
        message,
        type: "error",
        buttonLabel: "Aceptar",
        returnFocusTo: targetInput || null,
      });
      return;
    }
    tenidaFeedback.className = "feedback visible " + type;
    tenidaFeedbackText.textContent = message;
  }

  function clearTenidaFeedback() {
    clearTimeout(tenidaSuccessTimer);
    [tenidaNumeroEl, tenidaTipoEl, tenidaGradoEl].forEach((el) => {
      el.classList.remove("is-error", "shake");
      el.removeAttribute("aria-invalid");
    });
    tenidaFeedback.className = "feedback";
    tenidaFeedbackText.textContent = "";
  }

  function showRegisterFeedback(message, type, shouldShake, targetInput) {
    clearTimeout(registerSuccessTimer);
    const activeTarget = targetInput || document.getElementById("s1-input-0");
    s1Boxes.querySelectorAll("input.is-error").forEach((el) => {
      el.classList.remove("is-error", "shake");
      el.removeAttribute("aria-invalid");
      delete el.dataset.errorNotified;
    });
    if (type === "error" && activeTarget) {
      activeTarget.classList.add("is-error");
      activeTarget.setAttribute("aria-invalid", "true");
      if (shouldShake !== false) {
        activeTarget.classList.remove("shake");
        void activeTarget.offsetWidth;
        activeTarget.classList.add("shake");
      }
    } else if (type !== "error") {
      registerSuccessTimer = setTimeout(() => {
        clearRegisterFeedback();
      }, 2600);
    }
    if (type === "error") {
      registerFeedback.className = "feedback";
      registerFeedbackText.textContent = "";
      if (activeTarget && activeTarget.dataset.errorNotified === message) {
        return;
      }
      if (activeTarget) {
        activeTarget.dataset.errorNotified = message;
      }
      openAlertDialog({
        title: "No se pudo completar la acción",
        message,
        type: "error",
        buttonLabel: "Aceptar",
        returnFocusTo: activeTarget || null,
      });
      return;
    }
    registerFeedback.className = "feedback visible " + type;
    registerFeedbackText.textContent = message;
  }

  function clearRegisterFeedback() {
    clearTimeout(registerSuccessTimer);
    s1Boxes.querySelectorAll("input.is-error").forEach((el) => {
      el.classList.remove("is-error", "shake");
      el.removeAttribute("aria-invalid");
      delete el.dataset.errorNotified;
    });
    registerFeedback.className = "feedback";
    registerFeedbackText.textContent = "";
  }

  function showBannerFeedback(container, textEl, message, type) {
    if (container === registerFeedback) {
      clearTimeout(registerSuccessTimer);
    }
    container.className = "feedback visible " + (type || "info");
    textEl.textContent = message;
  }

  function clearBannerFeedback(container, textEl) {
    container.className = "feedback";
    textEl.textContent = "";
  }

  function highlightRow(listEl, personId) {
    const existingRow = listEl.querySelector('[data-person-id="' + personId + '"]');
    if (existingRow) {
      existingRow.classList.add("highlight");
      setTimeout(() => existingRow.classList.remove("highlight"), 1200);
    }
  }

  function createComboController(config) {
    const {
      wrapper,
      inputEl,
      toggleEl,
      listboxEl,
      getBadgeIds = () => [],
      onSelect,
      onInputClear,
      allowNewEntry = false,
      includeDesierto = false,
      getInitialDisplay = null,
    } = config;
    let isOpen = false;
    let activeIndex = -1;
    let editingId = null;

    function hasAnyOption() {
      return includeDesierto || getPeople().length > 0;
    }

    function getMatches() {
      const raw = inputEl.value;
      const query = inputEl.readOnly || (getInitialDisplay && raw === getInitialDisplay()) ? "" : raw;
      const peopleMatches = (config.getPeopleList || getFilteredSortedPeople)(query);
      if (!includeDesierto) return peopleMatches;

      const normQuery = normalizeSearch(query);
      if (!normQuery || "desierto".includes(normQuery)) {
        return [{ id: DESIERTO_ID, name: DESIERTO_LABEL, isDesierto: true }, ...peopleMatches];
      }
      return peopleMatches;
    }

    function renderOptions() {
      listboxEl.innerHTML = "";
      if (!isOpen || !hasAnyOption()) {
        listboxEl.hidden = true;
        return;
      }

      const matches = getMatches();

      if (matches.length === 0) {
        activeIndex = -1;
        const raw = inputEl.value;
        const query = inputEl.readOnly || (getInitialDisplay && raw === getInitialDisplay()) ? "" : raw;
        if (allowNewEntry && !config.getEmptyMessage) {
          close();
          return;
        }
        listboxEl.hidden = false;
        const emptyLi = document.createElement("li");
        emptyLi.className = "combo-empty";
        emptyLi.textContent =
          typeof config.getEmptyMessage === "function"
            ? config.getEmptyMessage(query)
            : "No hay personas que coincidan con esa búsqueda.";
        listboxEl.appendChild(emptyLi);
        return;
      }

      listboxEl.hidden = false;

      if (activeIndex >= matches.length) {
        activeIndex = matches.length - 1;
      }

      const rawBadges = typeof getBadgeIds === "function" ? getBadgeIds() : [];
      const badgeSet = new Set(Array.isArray(rawBadges) ? rawBadges : []);

      matches.forEach((person, index) => {
        const li = document.createElement("li");
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", index === activeIndex ? "true" : "false");
        li.dataset.personId = person.id;

        if (editingId === person.id && !person.isDesierto) {
          li.className = "combo-option combo-option-editing";
          li.addEventListener("click", (e) => e.stopPropagation());

          const editForm = document.createElement("form");
          editForm.className = "edit-form";

          const editInput = document.createElement("input");
          editInput.type = "text";
          editInput.className = "edit-input";
          editInput.value = person.name;
          editInput.setAttribute("aria-label", "Editar nombre de " + person.name);

          const saveBtn = document.createElement("button");
          saveBtn.type = "submit";
          saveBtn.className = "icon-btn icon-btn-sm save-btn";
          saveBtn.title = "Guardar cambio";
          saveBtn.setAttribute("aria-label", "Guardar nombre");
          saveBtn.appendChild(createSvgIcon("check"));

          const cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.className = "icon-btn icon-btn-sm cancel-btn";
          cancelBtn.title = "Cancelar edición";
          cancelBtn.setAttribute("aria-label", "Cancelar edición");
          cancelBtn.appendChild(createSvgIcon("close"));

          const errorMsg = document.createElement("div");
          errorMsg.className = "combo-edit-error";
          errorMsg.hidden = true;

          editForm.appendChild(editInput);
          editForm.appendChild(saveBtn);
          editForm.appendChild(cancelBtn);
          li.appendChild(editForm);
          li.appendChild(errorMsg);

          editInput.addEventListener("input", () => {
            if (editInput.value && INVALID_CHAR_REGEX.test(editInput.value)) {
              editInput.classList.add("is-error");
              errorMsg.textContent = "Solo se permiten letras y espacios (sin números ni símbolos).";
              errorMsg.hidden = false;
              return;
            }
            editInput.classList.remove("is-error");
            errorMsg.hidden = true;
          });

          editInput.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              editingId = null;
              renderOptions();
            }
          });

          cancelBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            editingId = null;
            renderOptions();
          });

          editForm.addEventListener("submit", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const result = updatePerson(person.id, editInput.value);
            if (!result.ok) {
              editInput.classList.add("is-error");
              errorMsg.textContent = result.message;
              errorMsg.hidden = false;
              editInput.focus();
              return;
            }

            editingId = null;
            renderAll();
          });

          listboxEl.appendChild(li);
          requestAnimationFrame(() => {
            editInput.focus();
            editInput.select();
          });
          return;
        }

        li.className =
          "combo-option" +
          (person.isDesierto ? " combo-option-desierto" : "") +
          (index === activeIndex ? " active" : "");

        const left = document.createElement("div");
        left.className = "combo-option-left";

        if (!person.isDesierto) {
          const avatar = document.createElement("span");
          avatar.className = "avatar avatar-sm";
          avatar.textContent = getInitials(person.name);
          left.appendChild(avatar);
        }

        const nameSpan = document.createElement("span");
        nameSpan.className = "combo-option-name";
        nameSpan.textContent = person.name;

        left.appendChild(nameSpan);
        li.appendChild(left);

        const right = document.createElement("div");
        right.className = "combo-option-right";

        if (!person.isDesierto) {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "icon-btn icon-btn-sm edit-btn";
          editBtn.title = "Editar persona";
          editBtn.setAttribute("aria-label", "Editar a " + person.name);
          editBtn.appendChild(createSvgIcon("edit"));
          editBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            editingId = person.id;
            renderOptions();
          });
          right.appendChild(editBtn);

          const deleteBtn = document.createElement("button");
          deleteBtn.type = "button";
          deleteBtn.className = "icon-btn icon-btn-sm delete-btn";
          deleteBtn.title = "Eliminar persona permanentemente";
          deleteBtn.setAttribute("aria-label", "Eliminar permanentemente a " + person.name);
          deleteBtn.appendChild(createSvgIcon("trash"));
          deleteBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            openConfirmDialog({
              title: "¿Eliminar persona?",
              message:
                "Se eliminará permanentemente a «" +
                person.name +
                "». También se quitará de todos los cuadros y listas donde aparezca. Esta acción no se puede deshacer.",
              confirmLabel: "Eliminar persona",
              onConfirm: () => {
                const res = deletePerson(person.id);
                if (!res.ok) return;
                editingId = null;
                [tenidaTipoCombo, tenidaGradoCombo, ...s1ComboControllers].forEach((ctrl) =>
                  ctrl.close()
                );
                renderAll();
                showRegisterFeedback("Persona eliminada permanentemente.", "success", false);
              },
            });
          });
          right.appendChild(deleteBtn);
        }

        li.appendChild(right);

        li.addEventListener("click", () => {
          choose(person.id);
        });

        listboxEl.appendChild(li);

        if (index === activeIndex) {
          requestAnimationFrame(() => {
            li.scrollIntoView({ block: "nearest" });
          });
        }
      });
    }

    function open() {
      if (!hasAnyOption()) return;
      isOpen = true;
      wrapper.classList.add("open");
      inputEl.setAttribute("aria-expanded", "true");
      renderOptions();
    }

    function close() {
      isOpen = false;
      activeIndex = -1;
      editingId = null;
      wrapper.classList.remove("open");
      inputEl.setAttribute("aria-expanded", "false");
      listboxEl.hidden = true;
    }

    function choose(personId) {
      if (!personId) return;
      onSelect(personId);
      if (!inputEl.readOnly) {
        inputEl.value = "";
      }
      close();
    }

    function syncAvailability() {
      const available = hasAnyOption();
      if (!allowNewEntry) {
        inputEl.disabled = !available;
        inputEl.placeholder = available
          ? "Escribe la inicial o nombre (orden alfabético)..."
          : "Primero añade personas arriba...";
      }
      toggleEl.disabled = !available;

      if (!available) {
        if (!allowNewEntry) {
          inputEl.value = "";
        }
        close();
      } else if (isOpen) {
        renderOptions();
      }
    }

    if (!allowNewEntry) {
      inputEl.addEventListener("focus", open);
    }

    inputEl.addEventListener("click", () => {
      if (allowNewEntry) return;
      if (!isOpen) open();
    });

    inputEl.addEventListener("input", () => {
      activeIndex = allowNewEntry ? -1 : 0;
      if (onInputClear) onInputClear();
      open();
    });

    inputEl.addEventListener("keydown", (e) => {
      if (!hasAnyOption()) return;
      const matches = getMatches();

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!isOpen) {
          activeIndex = 0;
          open();
        } else if (matches.length > 0) {
          activeIndex = (activeIndex + 1) % matches.length;
          renderOptions();
        }
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!isOpen) {
          activeIndex = matches.length - 1;
          open();
        } else if (matches.length > 0) {
          activeIndex = (activeIndex - 1 + matches.length) % matches.length;
          renderOptions();
        }
        return;
      }

      if (e.key === "Enter") {
        if (isOpen && matches.length > 0 && (!allowNewEntry || activeIndex >= 0)) {
          e.preventDefault();
          const chosenIndex = activeIndex >= 0 ? activeIndex : 0;
          choose(matches[chosenIndex].id);
        }
        return;
      }

      if (e.key === "Escape" || e.key === "Tab") {
        close();
      }
    });

    toggleEl.addEventListener("click", () => {
      if (!hasAnyOption()) return;
      if (isOpen) {
        close();
      } else {
        inputEl.focus();
        open();
      }
    });

    return {
      syncAvailability,
      close,
      containsTarget: (target) => wrapper.contains(target),
    };
  }

  function getAvailablePeopleForCurrentSlot(slotIndex, query = "") {
    const occupiedIds = new Set(
      state.slots
        .filter((slot, index) => index !== slotIndex && slot.personId && slot.personId !== DESIERTO_ID)
        .map((slot) => slot.personId)
    );
    return getFilteredSortedPeople(query).filter((person) => !occupiedIds.has(person.id));
  }

  function createBoxComboMarkup(slotIndex, inputEl, initialValue, placeholderText, ariaLabel) {
    const wrapper = document.createElement("div");
    wrapper.className = "combo-wrapper person-combo-wrapper";

    inputEl.type = "text";
    inputEl.className = "combo-input";
    inputEl.setAttribute("role", "combobox");
    inputEl.autocomplete = "off";
    inputEl.setAttribute("aria-expanded", "false");
    inputEl.setAttribute("aria-autocomplete", "list");
    inputEl.setAttribute("aria-label", ariaLabel);
    inputEl.value = initialValue;
    inputEl.readOnly = false;
    if (placeholderText) {
      inputEl.placeholder = placeholderText;
    }

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "combo-toggle";
    toggleBtn.setAttribute("aria-label", "Abrir menú desplegable de personas registradas");
    toggleBtn.appendChild(createChevronSvg());

    const listbox = document.createElement("ul");
    listbox.className = "combo-listbox";
    listbox.setAttribute("role", "listbox");
    listbox.hidden = true;

    wrapper.appendChild(inputEl);
    wrapper.appendChild(toggleBtn);
    wrapper.appendChild(listbox);

    const comboCtrl = createComboController({
      wrapper,
      inputEl,
      toggleEl: toggleBtn,
      listboxEl: listbox,
      allowNewEntry: true,
      includeDesierto: true,
      getInitialDisplay: () => initialValue,
      getBadgeIds: () => state.s1SelectedIds,
      getPeopleList: (query) => getAvailablePeopleForCurrentSlot(slotIndex, query),
      onSelect: (personId) => {
        selectPersonInSlot(slotIndex, personId);
      },
    });
    s1ComboControllers.push(comboCtrl);

    return { wrapper, comboCtrl };
  }

  function selectPersonInSlot(slotIndex, personId) {
    if (personId === DESIERTO_ID) {
      state.slots[slotIndex].personId = DESIERTO_ID;
      clearRegisterFeedback();
      persistAppState();
      renderAll();
      return;
    }

    const usedElsewhereIdx = state.slots.findIndex(
      (slot, idx) => idx !== slotIndex && slot.personId === personId
    );
    if (usedElsewhereIdx !== -1) {
      closeAllMenus();
      openAlertDialog({
        title: "Persona no disponible",
        message: "Esta persona ya ocupa otro cargo en la tenida actual.",
        type: "error",
        buttonLabel: "Aceptar",
        returnFocusTo: document.getElementById("s1-input-" + slotIndex),
      });
      renderAll();
      return;
    }

    state.slots[slotIndex].personId = personId;

    if (!state.s1SelectedIds.includes(personId)) {
      state.s1SelectedIds.push(personId);
    }

    clearRegisterFeedback();
    persistAppState();
    renderAll();
    highlightRow(s1Boxes, personId);
  }

  function focusNextEmptySlot(afterIndex) {
    const nextEmptyIndex = state.slots.findIndex((s, i) => i > afterIndex && s.personId === null);
    const fallbackIndex = nextEmptyIndex !== -1 ? nextEmptyIndex : state.slots.findIndex((s) => s.personId === null);
    if (fallbackIndex !== -1) {
      const nextInput = document.getElementById("s1-input-" + fallbackIndex);
      if (nextInput) {
        nextInput.focus();
      }
    }
  }

  function submitNewPerson(slotIndex, sourceInput) {
    const cleanName = normalizeDisplay(sourceInput.value);

    if (!cleanName) {
      if (state.slots[slotIndex].personId !== null) {
        const prevId = state.slots[slotIndex].personId;
        if (
          prevId &&
          prevId !== DESIERTO_ID &&
          state.cargoAssignments[prevId] &&
          state.cargoAssignments[prevId].pinned &&
          state.cargoAssignments[prevId].cargo === state.slots[slotIndex].role
        ) {
          state.cargoAssignments[prevId].pinned = false;
        }
        state.slots[slotIndex].personId = null;
        clearRegisterFeedback();
        persistAppState();
        renderAll();
        return;
      }
      showRegisterFeedback("Por favor, ingresa el nombre y los apellidos.", "error", true, sourceInput);
      sourceInput.focus();
      return;
    }

    if (!VALID_NAME_REGEX.test(cleanName)) {
      showRegisterFeedback(
        "Solo se permiten letras, espacios, puntos, ∴, guiones y guiones bajos.",
        "error",
        true,
        sourceInput
      );
      sourceInput.focus();
      sourceInput.select();
      return;
    }

    const key = normalizeKey(cleanName);
    if (key === "desierto") {
      selectPersonInSlot(slotIndex, DESIERTO_ID);
      focusNextEmptySlot(slotIndex);
      return;
    }

    const existingPerson = getPeople().find((p) => normalizeKey(p.name) === key);
    if (existingPerson) {
      if (state.slots[slotIndex].personId === existingPerson.id) {
        clearRegisterFeedback();
        focusNextEmptySlot(slotIndex);
        return;
      }

      const usedElsewhereIdx = state.slots.findIndex(
        (slot, idx) => idx !== slotIndex && slot.personId === existingPerson.id
      );
      if (usedElsewhereIdx !== -1) {
        showRegisterFeedback(
          existingPerson.name + " ya está asignada en otro cuadro (" + state.slots[usedElsewhereIdx].role + ").",
          "error",
          true,
          sourceInput
        );
        sourceInput.focus();
        sourceInput.select();
        highlightRow(s1Boxes, existingPerson.id);
        return;
      }

      state.slots[slotIndex].personId = existingPerson.id;
      if (!state.s1SelectedIds.includes(existingPerson.id)) {
        state.s1SelectedIds.push(existingPerson.id);
      }
      showRegisterFeedback("Asignado: " + existingPerson.name, "success", false);
      persistAppState();
      renderAll();
      focusNextEmptySlot(slotIndex);
      return;
    }

    const created = savePerson(cleanName);
    if (!created.ok) {
      showRegisterFeedback(created.message, "error", true, sourceInput);
      sourceInput.focus();
      sourceInput.select();
      return;
    }

    state.slots[slotIndex].personId = created.person.id;
    if (!state.s1SelectedIds.includes(created.person.id)) {
      state.s1SelectedIds.push(created.person.id);
    }
    showRegisterFeedback("Añadido: " + created.person.name, "success", false);
    persistAppState();
    renderAll();
    focusNextEmptySlot(slotIndex);
  }

  let editingCargoLabelRole = null;
  function renderSection1Boxes() {
    s1Boxes.innerHTML = "";
    s1ComboControllers.length = 0;

    const personById = new Map(getPeople().map((p) => [p.id, p]));

    state.slots.forEach((slot, idx) => {
      const isDesierto = slot.personId === DESIERTO_ID;
      const person = !isDesierto && slot.personId ? personById.get(slot.personId) : null;
      const isAssigned = isDesierto || Boolean(person);
      const displayedRoleLabel = getCurrentCargoLabel(slot);

      const row = document.createElement("div");
      row.className = "textbox-row" + (isDesierto ? " is-desierto" : "");
      if (person) {
        row.dataset.personId = person.id;
      }

      if (editingCargoLabelRole === slot.role) {
        const roleInput = document.createElement("input");
        roleInput.type = "text";
        roleInput.className = "slot-role-label slot-role-label-input";
        roleInput.maxLength = 30;
        roleInput.value = displayedRoleLabel;
        roleInput.setAttribute("aria-label", "Editar nombre del cargo " + slot.role);

        let editFinished = false;
        const cancelEdit = () => {
          if (editFinished) return;
          editFinished = true;
          editingCargoLabelRole = null;
          renderSection1Boxes();
        };
        const commitEdit = () => {
          if (editFinished) return;
          editFinished = true;
          const nextLabel = roleInput.value.trim();
          if (!nextLabel) {
            editingCargoLabelRole = null;
            renderSection1Boxes();
            return;
          }
          const res = updateCurrentCargoLabel(slot.role, nextLabel);
          if (res.ok) {
            isCurrentTenidaDirty = true;
          }
          editingCargoLabelRole = null;
          renderSection1Boxes();
        };

        roleInput.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.key === "Enter" || e.key === "Tab") {
            e.preventDefault();
            commitEdit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancelEdit();
          }
        });
        roleInput.addEventListener("blur", () => {
          commitEdit();
        });

        row.appendChild(roleInput);

        requestAnimationFrame(() => {
          if (roleInput.isConnected) {
            roleInput.focus();
            roleInput.select();
          }
        });
      } else {
        const roleBtn = document.createElement("button");
        roleBtn.type = "button";
        roleBtn.className = "slot-role-label slot-role-label-editable";
        roleBtn.textContent = displayedRoleLabel;
        roleBtn.title = displayedRoleLabel;
        roleBtn.setAttribute("aria-label", "Rol fijo: " + displayedRoleLabel);
        roleBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          editingCargoLabelRole = slot.role;
          renderSection1Boxes();
        });
        row.appendChild(roleBtn);
      }

      const condText = getSlotCondition(slot, state.cargoAssignments, displayedRoleLabel);
      const condEl = document.createElement("span");
      condEl.className = "slot-condition";
      condEl.textContent = condText;
      if (condText === "---") {
        condEl.classList.add("is-own");
        condEl.setAttribute("aria-label", "Ocupa su cargo propio");
      } else if (condText !== "") {
        condEl.classList.add("is-pt");
        condEl.setAttribute("aria-label", "Pro tempore");
      }
      row.appendChild(condEl);

      const boxInput = document.createElement("input");
      boxInput.id = "s1-input-" + idx;

      const displayValue = isDesierto ? DESIERTO_LABEL : person ? person.name : "";
      const placeholder =
        idx === 0
          ? "Ej. Carlos Mendoza Quispe"
          : "Nombre y apellidos (" + (idx + 1) + " de " + state.slots.length + ")...";

      const { wrapper, comboCtrl } = createBoxComboMarkup(
        idx,
        boxInput,
        displayValue,
        placeholder,
        "Persona " + (idx + 1) + " (" + slot.role + ")"
      );

      boxInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.defaultPrevented) {
          e.preventDefault();
          comboCtrl.close();
          submitNewPerson(idx, boxInput);
          return;
        }
        if (e.key === "Tab" && !e.shiftKey) {
          const current = normalizeDisplay(boxInput.value);
          if (current !== "" && (!isAssigned || current !== displayValue)) {
            e.preventDefault();
            comboCtrl.close();
            submitNewPerson(idx, boxInput);
          }
        }
      });

      boxInput.addEventListener("input", () => {
        applyCeremonialInputConversion(boxInput);
        const checkVal = boxInput.value.replace(/:$/, "");
        if (checkVal && INVALID_CHAR_REGEX.test(checkVal)) {
          boxInput.classList.add("is-error");
          boxInput.setAttribute("aria-invalid", "true");
          return;
        }
        boxInput.classList.remove("is-error", "shake");
        boxInput.removeAttribute("aria-invalid");
        delete boxInput.dataset.errorNotified;
      });

      row.appendChild(wrapper);

      if (isAssigned) {
        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "icon-btn delete-btn";
        deleteBtn.title = "Limpiar este cuadro";
        deleteBtn.setAttribute("aria-label", "Limpiar este cuadro");
        deleteBtn.appendChild(createSvgIcon("trash"));
        deleteBtn.addEventListener("click", () => {
          state.slots[idx].personId = null;
          clearRegisterFeedback();
          persistAppState();
          renderAll();
          const clearedInput = document.getElementById("s1-input-" + idx);
          if (clearedInput) {
            clearedInput.focus();
          }
        });
        row.appendChild(deleteBtn);
      }

      s1Boxes.appendChild(row);
    });

    const extraSlots = Array.isArray(state.extraTenidaSlots) ? state.extraTenidaSlots : [];
    const occupiedBaseIds = new Set(
      state.slots
        .map((s) => s.personId)
        .filter((id) => id && id !== DESIERTO_ID)
    );

    extraSlots.forEach((extraSlot) => {
      const isDesierto = extraSlot.personId === DESIERTO_ID;
      const person = !isDesierto && extraSlot.personId ? personById.get(extraSlot.personId) : null;

      const row = document.createElement("div");
      row.className = "textbox-row textbox-row-extra" + (isDesierto ? " is-desierto" : "");
      row.dataset.extraSlotId = extraSlot.id;

      if (editingCargoLabelRole === extraSlot.id) {
        const roleInput = document.createElement("input");
        roleInput.type = "text";
        roleInput.className = "slot-role-label slot-role-label-input";
        roleInput.maxLength = 30;
        roleInput.placeholder = "Cargo";
        roleInput.value = extraSlot.label || "";
        roleInput.setAttribute("aria-label", "Editar nombre del cargo adicional");

        let editFinished = false;
        const cancelEdit = () => {
          if (editFinished) return;
          editFinished = true;
          editingCargoLabelRole = null;
          renderSection1();
        };
        const commitEdit = () => {
          if (editFinished) return;
          editFinished = true;
          updateExtraTenidaSlotLabel(extraSlot.id, roleInput.value);
          editingCargoLabelRole = null;
          isCurrentTenidaDirty = true;
          renderSection1();
        };

        roleInput.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.key === "Enter" || e.key === "Tab") {
            e.preventDefault();
            commitEdit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancelEdit();
          }
        });
        roleInput.addEventListener("blur", () => {
          commitEdit();
        });

        row.appendChild(roleInput);
        requestAnimationFrame(() => {
          if (roleInput.isConnected) {
            roleInput.focus();
            roleInput.select();
          }
        });
      } else {
        const roleBtn = document.createElement("button");
        roleBtn.type = "button";
        roleBtn.className = "slot-role-label slot-role-label-editable";
        roleBtn.textContent = extraSlot.label || "Cargo";
        roleBtn.title = extraSlot.label || "Cargo";
        roleBtn.setAttribute("aria-label", "Cargo adicional: " + (extraSlot.label || "Cargo"));
        roleBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          editingCargoLabelRole = extraSlot.id;
          renderSection1Boxes();
        });
        row.appendChild(roleBtn);
      }

      const condText = getExtraSlotCondition(extraSlot, state.cargoAssignments);
      const condEl = document.createElement("span");
      condEl.className = "slot-condition";
      condEl.textContent = condText;
      if (condText === "---") {
        condEl.classList.add("is-own");
      } else if (condText !== "") {
        condEl.classList.add("is-pt");
      }
      row.appendChild(condEl);

      const otherExtraOccupied = new Set(
        extraSlots
          .filter((s) => s.id !== extraSlot.id && s.personId && s.personId !== DESIERTO_ID)
          .map((s) => s.personId)
      );

      const wrapper = document.createElement("div");
      wrapper.className = "combo-wrapper person-combo-wrapper";

      const extraInput = document.createElement("input");
      extraInput.type = "text";
      extraInput.id = `extra-person-input-${extraSlot.id}`;
      extraInput.className = "combo-input";
      extraInput.setAttribute("role", "combobox");
      extraInput.autocomplete = "off";
      extraInput.setAttribute("aria-expanded", "false");
      extraInput.setAttribute("aria-autocomplete", "list");
      extraInput.placeholder = "Escribe o selecciona una persona...";
      extraInput.setAttribute("aria-label", "Persona para cargo adicional " + (extraSlot.label || ""));
      extraInput.value = isDesierto ? DESIERTO_LABEL : person ? person.name : "";

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "combo-toggle";
      toggleBtn.setAttribute("aria-label", "Abrir menú desplegable de personas registradas");
      toggleBtn.appendChild(createChevronSvg());

      const dropdownEl = document.createElement("ul");
      dropdownEl.id = `extra-person-listbox-${extraSlot.id}`;
      dropdownEl.className = "combo-listbox";
      dropdownEl.setAttribute("role", "listbox");
      dropdownEl.hidden = true;

      wrapper.appendChild(extraInput);
      wrapper.appendChild(toggleBtn);
      wrapper.appendChild(dropdownEl);

      const comboCtrl = createComboController({
        wrapper,
        inputEl: extraInput,
        toggleEl: toggleBtn,
        listboxEl: dropdownEl,
        getPeopleList: (query) => {
          const qNorm = normalizeKey(query || "");
          return getPeople().filter((p) => {
            if (p.id !== extraSlot.personId && (occupiedBaseIds.has(p.id) || otherExtraOccupied.has(p.id))) {
              return false;
            }
            if (!qNorm) return true;
            return normalizeKey(p.name).includes(qNorm);
          });
        },
        getBadgeIds: () => [],
        getInitialDisplay: () => (isDesierto ? DESIERTO_LABEL : person ? person.name : ""),
        includeDesierto: true,
        onSelect: (personId) => {
          const nextId = personId === DESIERTO_ID ? DESIERTO_ID : personId || null;
          const res = assignPersonToExtraTenidaSlot(extraSlot.id, nextId);
          if (res.ok) {
            isCurrentTenidaDirty = true;
            renderSection1();
          }
        },
        onInputClear: () => {
          const res = assignPersonToExtraTenidaSlot(extraSlot.id, null);
          if (res.ok) {
            isCurrentTenidaDirty = true;
            renderSection1();
          }
        },
      });
      s1ComboControllers.push(comboCtrl);
      row.appendChild(wrapper);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "icon-btn delete-btn";
      deleteBtn.title = "Eliminar cargo adicional";
      deleteBtn.setAttribute("aria-label", "Eliminar cargo adicional " + (extraSlot.label || ""));
      deleteBtn.appendChild(createSvgIcon("trash"));
      deleteBtn.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (!btn) return;
        const res = removeExtraTenidaSlot(extraSlot.id);
        if (res.ok) {
          isCurrentTenidaDirty = true;
          renderSection1();
        }
      });
      row.appendChild(deleteBtn);

      s1Boxes.appendChild(row);
    });
  }

  function filterCatalogItems(items, queryText) {
    const query = normalizeSearch(queryText);
    if (!query) return items;

    const startsFull = [];
    const startsWord = [];
    const contains = [];

    items.forEach((item) => {
      const norm = normalizeSearch(item);
      const words = norm.split(" ").filter(Boolean);
      if (norm.startsWith(query)) {
        startsFull.push(item);
      } else if (words.some((w) => w.startsWith(query))) {
        startsWord.push(item);
      } else if (norm.includes(query)) {
        contains.push(item);
      }
    });

    return [...startsFull, ...startsWord, ...contains];
  }

  function createCatalogComboController(config) {
    const {
      wrapper,
      inputEl,
      toggleEl,
      listboxEl,
      getItems,
      getCurrentValue,
      onSelectExisting,
      onAddNew,
      onUpdateItem,
      onDeleteItem,
      invalidCharRegex,
      invalidCharMessage,
      addedMessage,
      updatedMessage,
      deletedMessage,
      emptyCatalogMessage,
      editTitle,
      editAriaPrefix,
      deleteTitle,
      deleteAriaPrefix,
      deleteModalTitle,
      deleteModalItemLabel,
      deleteModalSelectedNote,
      deleteConfirmLabel,
    } = config;

    let isOpen = false;
    let activeIndex = -1;
    let editingValue = null;

    function getMatches() {
      const raw = inputEl.value;
      const current = getCurrentValue();
      const query = raw === current ? "" : raw;
      return filterCatalogItems(getItems(), query);
    }

    function renderOptions() {
      listboxEl.innerHTML = "";
      if (!isOpen) {
        listboxEl.hidden = true;
        return;
      }

      const allItems = getItems();
      const matches = getMatches();
      listboxEl.hidden = false;

      if (allItems.length === 0) {
        activeIndex = -1;
        const emptyLi = document.createElement("li");
        emptyLi.className = "combo-empty";
        emptyLi.textContent = emptyCatalogMessage;
        listboxEl.appendChild(emptyLi);
        return;
      }

      if (matches.length === 0) {
        activeIndex = -1;
        const emptyLi = document.createElement("li");
        emptyLi.className = "combo-empty";
        emptyLi.textContent = "Sin coincidencias. Presiona Enter o Tab para añadir.";
        listboxEl.appendChild(emptyLi);
        return;
      }

      if (activeIndex >= matches.length) {
        activeIndex = matches.length - 1;
      }

      matches.forEach((item, index) => {
        const li = document.createElement("li");
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", index === activeIndex ? "true" : "false");

        if (editingValue !== null && normalizeCatalogKey(editingValue) === normalizeCatalogKey(item)) {
          li.className = "combo-option combo-option-editing";
          li.addEventListener("click", (e) => e.stopPropagation());

          const editForm = document.createElement("form");
          editForm.className = "edit-form";

          const editInput = document.createElement("input");
          editInput.type = "text";
          editInput.className = "edit-input";
          editInput.value = item;
          editInput.setAttribute("aria-label", "Editar opción " + item);

          const saveBtn = document.createElement("button");
          saveBtn.type = "submit";
          saveBtn.className = "icon-btn icon-btn-sm save-btn";
          saveBtn.title = "Guardar cambio";
          saveBtn.setAttribute("aria-label", "Guardar opción");
          saveBtn.appendChild(createSvgIcon("check"));

          const cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.className = "icon-btn icon-btn-sm cancel-btn";
          cancelBtn.title = "Cancelar edición";
          cancelBtn.setAttribute("aria-label", "Cancelar edición");
          cancelBtn.appendChild(createSvgIcon("close"));

          const errorMsg = document.createElement("div");
          errorMsg.className = "combo-edit-error";
          errorMsg.hidden = true;

          editForm.appendChild(editInput);
          editForm.appendChild(saveBtn);
          editForm.appendChild(cancelBtn);
          li.appendChild(editForm);
          li.appendChild(errorMsg);

          editInput.addEventListener("input", () => {
            if (editInput.value && invalidCharRegex.test(editInput.value)) {
              editInput.classList.add("is-error");
              errorMsg.textContent = invalidCharMessage;
              errorMsg.hidden = false;
              return;
            }
            editInput.classList.remove("is-error");
            errorMsg.hidden = true;
          });

          editInput.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              editingValue = null;
              renderOptions();
            }
          });

          cancelBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            editingValue = null;
            renderOptions();
          });

          editForm.addEventListener("submit", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const result = onUpdateItem(item, editInput.value);
            if (!result.ok) {
              editInput.classList.add("is-error");
              errorMsg.textContent = result.message;
              errorMsg.hidden = false;
              editInput.focus();
              return;
            }
            editingValue = null;
            renderAll();
            renderOptions();
            showTenidaFeedback(updatedMessage, "success", false);
          });

          listboxEl.appendChild(li);
          requestAnimationFrame(() => {
            editInput.focus();
            editInput.select();
          });
          return;
        }

        li.className = "combo-option" + (index === activeIndex ? " active" : "");

        const nameSpan = document.createElement("span");
        nameSpan.className = "combo-option-name";
        nameSpan.textContent = item;
        li.appendChild(nameSpan);

        const right = document.createElement("div");
        right.className = "combo-option-right";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "icon-btn icon-btn-sm edit-btn";
        editBtn.title = editTitle;
        editBtn.setAttribute("aria-label", editAriaPrefix + " " + item);
        editBtn.appendChild(createSvgIcon("edit"));
        editBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          editingValue = item;
          renderOptions();
        });
        right.appendChild(editBtn);

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "icon-btn icon-btn-sm delete-btn";
        deleteBtn.title = deleteTitle;
        deleteBtn.setAttribute("aria-label", deleteAriaPrefix + " " + item);
        deleteBtn.appendChild(createSvgIcon("trash"));
        deleteBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const isSelected = normalizeCatalogKey(getCurrentValue()) === normalizeCatalogKey(item);
          const baseMsg =
            "Se eliminará permanentemente " +
            deleteModalItemLabel +
            " «" +
            item +
            "». Esta acción no se puede deshacer.";
          const fullMsg = isSelected ? baseMsg + " " + deleteModalSelectedNote : baseMsg;
          openConfirmDialog({
            title: deleteModalTitle,
            message: fullMsg,
            confirmLabel: deleteConfirmLabel,
            onConfirm: () => {
              const res = onDeleteItem(item);
              if (!res.ok) return;
              editingValue = null;
              close();
              renderAll();
              showTenidaFeedback(deletedMessage, "success", false);
            },
          });
        });
        right.appendChild(deleteBtn);

        li.appendChild(right);

        li.addEventListener("click", () => {
          onSelectExisting(item);
          clearTenidaFeedback();
          close();
          renderTenida();
        });

        listboxEl.appendChild(li);

        if (index === activeIndex) {
          requestAnimationFrame(() => {
            li.scrollIntoView({ block: "nearest" });
          });
        }
      });
    }

    function open() {
      isOpen = true;
      wrapper.classList.add("open");
      inputEl.setAttribute("aria-expanded", "true");
      renderOptions();
    }

    function close() {
      isOpen = false;
      activeIndex = -1;
      editingValue = null;
      wrapper.classList.remove("open");
      inputEl.setAttribute("aria-expanded", "false");
      listboxEl.hidden = true;
    }

    function commitTypedValue() {
      const result = onAddNew(inputEl.value);
      if (result.ok) {
        close();
        renderTenida();
        showTenidaFeedback(addedMessage, "success", false);
        return true;
      }
      if (result.duplicate && result.existing) {
        onSelectExisting(result.existing);
        close();
        renderTenida();
        showTenidaFeedback(result.message, "info", false);
        return true;
      }
      showTenidaFeedback(result.message, "error", true, inputEl);
      inputEl.focus();
      if (inputEl.value) {
        inputEl.select();
      }
      return false;
    }

    inputEl.addEventListener("input", () => {
      activeIndex = -1;
      if (inputEl.value && invalidCharRegex.test(inputEl.value)) {
        showTenidaFeedback(invalidCharMessage, "error", false, inputEl);
      } else if (tenidaFeedback.classList.contains("visible") && tenidaFeedback.classList.contains("error")) {
        clearTenidaFeedback();
      }
      open();
    });

    inputEl.addEventListener("keydown", (e) => {
      const matches = getMatches();

      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!isOpen) {
          activeIndex = 0;
          open();
        } else if (matches.length > 0) {
          activeIndex = (activeIndex + 1) % matches.length;
          renderOptions();
        }
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!isOpen) {
          activeIndex = matches.length - 1;
          open();
        } else if (matches.length > 0) {
          activeIndex = (activeIndex - 1 + matches.length) % matches.length;
          renderOptions();
        }
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        if (isOpen && activeIndex >= 0 && matches[activeIndex]) {
          onSelectExisting(matches[activeIndex]);
          clearTenidaFeedback();
          close();
          renderTenida();
          return;
        }
        commitTypedValue();
        return;
      }

      if (e.key === "Tab" && !e.shiftKey) {
        const typed = normalizeDisplay(inputEl.value);
        if (typed !== "" && typed !== getCurrentValue()) {
          const ok = commitTypedValue();
          if (!ok) {
            e.preventDefault();
          }
        } else {
          close();
        }
        return;
      }

      if (e.key === "Escape") {
        inputEl.value = getCurrentValue();
        clearTenidaFeedback();
        close();
      }
    });

    toggleEl.addEventListener("click", () => {
      if (isOpen) {
        close();
      } else {
        inputEl.focus();
        open();
      }
    });

    return {
      close,
      containsTarget: (target) => wrapper.contains(target),
    };
  }

  const tenidaTipoCombo = createCatalogComboController({
    wrapper: tenidaTipoWrapper,
    inputEl: tenidaTipoEl,
    toggleEl: tenidaTipoToggle,
    listboxEl: tenidaTipoListbox,
    getItems: getTenidaTipos,
    getCurrentValue: () => state.tenida.tipo,
    onSelectExisting: (val) => updateTenidaField("tipo", val),
    onAddNew: addTenidaTipo,
    onUpdateItem: updateTenidaTipo,
    onDeleteItem: deleteTenidaTipo,
    invalidCharRegex: INVALID_TENIDA_TIPO_CHAR_REGEX,
    invalidCharMessage: "Solo se permiten letras y espacios (sin números ni símbolos).",
    addedMessage: "Nuevo tipo de tenida añadido.",
    updatedMessage: "Tipo de tenida actualizado.",
    deletedMessage: "Tipo de tenida eliminado permanentemente.",
    emptyCatalogMessage: "No hay tipos registrados. Escribe uno nuevo.",
    editTitle: "Editar tipo de tenida",
    editAriaPrefix: "Editar tipo",
    deleteTitle: "Eliminar tipo permanentemente",
    deleteAriaPrefix: "Eliminar permanentemente el tipo",
    deleteModalTitle: "¿Eliminar tipo de tenida?",
    deleteModalItemLabel: "el tipo",
    deleteModalSelectedNote: "Este tipo está seleccionado en la tenida actual. El campo quedará vacío.",
    deleteConfirmLabel: "Eliminar tipo",
  });

  const tenidaGradoCombo = createCatalogComboController({
    wrapper: tenidaGradoWrapper,
    inputEl: tenidaGradoEl,
    toggleEl: tenidaGradoToggle,
    listboxEl: tenidaGradoListbox,
    getItems: getGradosTrabajo,
    getCurrentValue: () => state.tenida.gradoTrabajo,
    onSelectExisting: (val) => updateTenidaField("gradoTrabajo", val),
    onAddNew: addGradoTrabajo,
    onUpdateItem: updateGradoTrabajo,
    onDeleteItem: deleteGradoTrabajo,
    invalidCharRegex: INVALID_GRADO_CHAR_REGEX,
    invalidCharMessage: "Solo se permiten letras, números, espacios y los símbolos ° - _ . : ∴",
    addedMessage: "Nuevo grado de los trabajos añadido.",
    updatedMessage: "Grado de los trabajos actualizado.",
    deletedMessage: "Grado eliminado permanentemente.",
    emptyCatalogMessage: "No hay grados registrados. Escribe uno nuevo.",
    editTitle: "Editar grado",
    editAriaPrefix: "Editar grado",
    deleteTitle: "Eliminar grado permanentemente",
    deleteAriaPrefix: "Eliminar permanentemente el grado",
    deleteModalTitle: "¿Eliminar grado de los trabajos?",
    deleteModalItemLabel: "el grado",
    deleteModalSelectedNote: "Este grado está seleccionado en la tenida actual. El campo quedará vacío.",
    deleteConfirmLabel: "Eliminar grado",
  });

  function renderTenida() {
    tenidaNumeroEl.value = state.tenida.numeroAsamblea;
    tenidaTipoEl.value = state.tenida.tipo;
    tenidaFechaEl.value = state.tenida.fecha || "";
    tenidaGradoEl.value = state.tenida.gradoTrabajo;
  }

  function closeAllMenus() {
    [tenidaTipoCombo, tenidaGradoCombo, ...s1ComboControllers].forEach((ctrl) =>
      ctrl.close()
    );
  }

  function executeNewTenida() {
    if (hasCurrentTenidaData() && (isCurrentTenidaDirty || !lastSavedHistoryId)) {
      const validation = validateTenidaForWord();
      if (!validation.ok) {
        const fieldMap = {
          numeroAsamblea: tenidaNumeroEl,
          tipo: tenidaTipoEl,
          fecha: tenidaFechaEl,
          gradoTrabajo: tenidaGradoEl,
        };
        const targetField = fieldMap[validation.field] || null;
        showTenidaFeedback(validation.message, "error", true, targetField);
        if (targetField) targetField.focus();
        return;
      }
      if (!validateTrazadosAnteriores()) return;
      const saved = saveCurrentActa(editingHistoryId || lastSavedHistoryId);
      if (!saved.ok) return;
    }
    if (!validateTrazadosAnteriores()) return;

    const res = createNewTenida();
    if (!res.ok) return;
    editingHistoryId = null;
    lastSavedHistoryId = null;
    isCurrentTenidaDirty = false;
    closeAllMenus();
    clearRegisterFeedback();
    renderAll();
    showTenidaFeedback("Nueva tenida preparada.", "success", false);
    tenidaNumeroEl.focus();
  }

  tenidaNumeroEl.addEventListener("input", () => {
    const res = updateTenidaField("numeroAsamblea", tenidaNumeroEl.value);
    if (!res.ok) {
      showTenidaFeedback(res.message, "error", false, tenidaNumeroEl);
      return;
    }
    if (tenidaFeedback.classList.contains("visible") && tenidaFeedback.classList.contains("error")) {
      clearTenidaFeedback();
    }
  });

  tenidaNumeroEl.addEventListener("change", () => {
    const res = updateTenidaField("numeroAsamblea", tenidaNumeroEl.value);
    if (!res.ok) {
      showTenidaFeedback(res.message, "error", true, tenidaNumeroEl);
      return;
    }
    tenidaNumeroEl.value = res.value;
    clearTenidaFeedback();
  });

  function isoToDisplayDate(iso) {
    if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
    const [y, m, d] = iso.split("-");
    return d + "/" + m + "/" + y;
  }

  function parseDisplayDateToIso(display) {
    if (typeof display !== "string" || !/^\d{2}\/\d{2}\/\d{4}$/.test(display)) return null;
    const [dStr, mStr, yStr] = display.split("/");
    const day = Number.parseInt(dStr, 10);
    const month = Number.parseInt(mStr, 10);
    const year = Number.parseInt(yStr, 10);
    if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) {
      return null;
    }
    const probe = new Date(year, month - 1, day);
    if (
      probe.getFullYear() !== year ||
      probe.getMonth() !== month - 1 ||
      probe.getDate() !== day
    ) {
      return null;
    }
    return yStr + "-" + mStr + "-" + dStr;
  }

  function formatDateDigits(raw) {
    const digits = String(raw || "").replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return digits.slice(0, 2) + "/" + digits.slice(2);
    return digits.slice(0, 2) + "/" + digits.slice(2, 4) + "/" + digits.slice(4);
  }

  function validateAndCommitFecha(showModal) {
    const val = tenidaFechaEl.value.trim();
    if (val === "") {
      tenidaFechaEl.classList.remove("is-error", "shake");
      tenidaFechaEl.removeAttribute("aria-invalid");
      delete tenidaFechaEl.dataset.errorNotified;
      if (tenidaFechaNativeEl) tenidaFechaNativeEl.value = "";
      updateTenidaField("fecha", "");
      return true;
    }

    const iso = parseDisplayDateToIso(val);
    if (!iso) {
      tenidaFechaEl.classList.add("is-error");
      tenidaFechaEl.setAttribute("aria-invalid", "true");
      if (showModal) {
        if (tenidaFechaEl.dataset.errorNotified !== "invalid-date") {
          tenidaFechaEl.dataset.errorNotified = "invalid-date";
          openAlertDialog({
            title: "Fecha inválida",
            message: "Escribe una fecha válida con el formato DD/MM/AAAA y un año de cuatro dígitos.",
            type: "error",
            buttonLabel: "Aceptar",
            returnFocusTo: tenidaFechaEl,
          });
        }
      }
      return false;
    }

    tenidaFechaEl.classList.remove("is-error", "shake");
    tenidaFechaEl.removeAttribute("aria-invalid");
    delete tenidaFechaEl.dataset.errorNotified;
    if (tenidaFechaNativeEl) tenidaFechaNativeEl.value = iso;
    updateTenidaField("fecha", iso);
    return true;
  }

  if (tenidaFechaEl) {
    const syncNativeTenidaFecha = () => {
      const val = String(tenidaFechaEl.value || "").trim();
      if (!val) {
        tenidaFechaEl.classList.remove("is-error", "shake");
        tenidaFechaEl.removeAttribute("aria-invalid");
        updateTenidaField("fecha", "");
        return;
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        tenidaFechaEl.classList.remove("is-error", "shake");
        tenidaFechaEl.removeAttribute("aria-invalid");
        updateTenidaField("fecha", val);
      }
    };
    tenidaFechaEl.addEventListener("change", syncNativeTenidaFecha);
    tenidaFechaEl.addEventListener("input", syncNativeTenidaFecha);
  }

  function updateEditingActaUI() {
    if (btnGuardarActa) {
      const span = btnGuardarActa.querySelector("span");
      if (span) {
        span.textContent = editingHistoryId ? "GUARDAR CAMBIOS" : "GUARDAR ACTA";
      }
    }
    if (btnCancelarEdicion) {
      btnCancelarEdicion.hidden = !editingHistoryId;
    }
    if (sidebarPendingBadge) {
      sidebarPendingBadge.hidden = !editingHistoryId;
    }
    if (editingActaBanner && editingActaBannerText) {
      if (editingHistoryId) {
        const num = state.tenida.numeroAsamblea || "S/N";
        editingActaBannerText.textContent = "Editando acta: Asamblea N.º " + num;
        editingActaBanner.hidden = false;
        editingActaBanner.className = "feedback visible info";
      } else {
        editingActaBanner.hidden = true;
        editingActaBanner.className = "feedback info";
      }
    }
  }

  if (btnGuardarActa) {
    btnGuardarActa.addEventListener("click", () => {
      if (isSavingActa) return;
      const validation = validateTenidaForWord();
      if (!validation.ok) {
        const fieldMap = {
          numeroAsamblea: tenidaNumeroEl,
          tipo: tenidaTipoEl,
          fecha: tenidaFechaEl,
          gradoTrabajo: tenidaGradoEl,
        };
        const targetField = fieldMap[validation.field] || null;
        showTenidaFeedback(validation.message, "error", true, targetField);
        if (targetField) targetField.focus();
        return;
      }
      if (!validateTrazadosAnteriores()) return;

      isSavingActa = true;
      btnGuardarActa.disabled = true;
      try {
        const res = saveCurrentActa(editingHistoryId);
        if (res.ok) {
          isCurrentTenidaDirty = false;
          if (res.isEdit) {
            editingHistoryId = null;
            lastSavedHistoryId = null;
            showTenidaFeedback("Cambios guardados correctamente.", "success", false);
          } else {
            lastSavedHistoryId = res.id;
            showTenidaFeedback("Acta guardada correctamente.", "success", false);
          }
          renderAll();
        }
      } finally {
        isSavingActa = false;
        btnGuardarActa.disabled = false;
      }
    });
  }

  if (btnCancelarEdicion) {
    btnCancelarEdicion.addEventListener("click", () => {
      const exitEdit = () => {
        editingHistoryId = null;
        isCurrentTenidaDirty = false;
        createNewTenida();
        renderAll();
      };
      if (isCurrentTenidaDirty) {
        openConfirmDialog({
          title: "¿Cancelar edición?",
          message: "Existen cambios sin guardar en esta acta. Si cancelas, se perderán las modificaciones.",
          confirmLabel: "Salir sin guardar",
          confirmVariant: "danger",
          onConfirm: exitEdit,
        });
      } else {
        exitEdit();
      }
    });
  }

  btnGenerarWord.addEventListener("click", async () => {
    if (!validateTrazadosAnteriores()) return;
    const res = await generateTenidaWord();
    if (!res.ok) {
      const fieldMap = {
        numeroAsamblea: tenidaNumeroEl,
        tipo: tenidaTipoEl,
        fecha: tenidaFechaEl,
        gradoTrabajo: tenidaGradoEl,
      };
      const targetEl = res.field ? fieldMap[res.field] : null;
      showTenidaFeedback(res.message, "error", Boolean(targetEl), targetEl);
      if (targetEl) {
        targetEl.focus();
      }
      return;
    }
    const saved = saveCurrentActa(editingHistoryId || lastSavedHistoryId);
    if (saved && saved.ok && saved.id) {
      lastSavedHistoryId = saved.id;
      isCurrentTenidaDirty = false;
      renderHistory();
    }
  });

  btnNuevaTenida.addEventListener("click", () => {
    if (!hasCurrentTenidaData()) {
      executeNewTenida();
      return;
    }
    openConfirmDialog({
      title: "¿Crear una nueva tenida?",
      message:
        "La hoja actual se guardará en el historial local y se abrirá una nueva hoja vacía. Las personas y los catálogos registrados se conservarán.",
      confirmLabel: "Guardar y crear nueva",
      confirmVariant: "primary",
      onConfirm: executeNewTenida,
    });
  });

  const isPersonFixed = (personId) => {
    const assignment = state.cargoAssignments[personId];
    return Boolean(assignment && assignment.pinned === true && assignment.cargo);
  };

  function createCargoUserCombo({ roleName, initialValue, assignedPersonId = null, onSelectUser, onSubmitText, onCancelEdit }) {
    const wrapper = document.createElement("div");
    wrapper.className = "combo-wrapper cargo-user-combo-wrapper";

    const inputEl = document.createElement("input");
    inputEl.type = "text";
    inputEl.className = "combo-input";
    inputEl.placeholder = "Escribe o selecciona un usuario...";
    inputEl.value = initialValue;
    inputEl.setAttribute("role", "combobox");
    inputEl.setAttribute("aria-expanded", "false");
    inputEl.setAttribute("aria-autocomplete", "list");
    inputEl.setAttribute("aria-label", "Usuario para el cargo " + roleName);

    const listboxId = "cargo-listbox-" + roleName.replace(/[^a-zA-Z0-9_-]/g, "_");
    inputEl.setAttribute("aria-controls", listboxId);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "combo-toggle";
    toggleBtn.setAttribute("aria-label", "Abrir menú de usuarios para " + roleName);
    toggleBtn.appendChild(createChevronSvg());

    const listbox = document.createElement("ul");
    listbox.id = listboxId;
    listbox.className = "combo-listbox";
    listbox.setAttribute("role", "listbox");
    listbox.hidden = true;

    wrapper.appendChild(inputEl);
    wrapper.appendChild(toggleBtn);
    wrapper.appendChild(listbox);

    let isOpen = false;
    let isFiltering = false;
    let activeIndex = -1;
    let currentOptions = [];

    function getFilteredOptions() {
      const query = isFiltering ? normalizeSearch(inputEl.value) : "";
      const people = getPeople()
        .filter((person) => !isPersonFixed(person.id))
        .sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" }));

      const options = [];
      const desiertoNorm = normalizeSearch(DESIERTO_LABEL);
      if (!query || desiertoNorm.includes(query)) {
        options.push({ id: DESIERTO_ID, label: DESIERTO_LABEL, isDesierto: true });
      }

      people.forEach((p) => {
        const normName = normalizeSearch(p.name);
        if (!query) {
          options.push({ id: p.id, label: p.name, isDesierto: false });
          return;
        }
        const words = normName.split(" ");
        if (normName.startsWith(query) || words.some((w) => w.startsWith(query)) || normName.includes(query)) {
          options.push({ id: p.id, label: p.name, isDesierto: false });
        }
      });

      return options;
    }

    function renderOptions() {
      currentOptions = getFilteredOptions();
      listbox.innerHTML = "";
      if (currentOptions.length === 0) {
        const emptyLi = document.createElement("li");
        emptyLi.className = "combo-empty";
        emptyLi.textContent = "No se encontraron personas.";
        listbox.appendChild(emptyLi);
        activeIndex = -1;
        return;
      }

      if (activeIndex >= currentOptions.length) {
        activeIndex = currentOptions.length - 1;
      }

      let editingDropdownPersonId = null;
      currentOptions.forEach((opt, idx) => {
        const li = document.createElement("li");
        const isCurrentSel = Boolean(assignedPersonId && !opt.isDesierto && opt.id === assignedPersonId);
        if (!opt.isDesierto && opt.id) {
          li.dataset.personId = opt.id;
        }
        li.className =
          "combo-option" +
          (idx === activeIndex ? " active" : "") +
          (isCurrentSel ? " is-current-selection" : "");
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", isCurrentSel || idx === activeIndex ? "true" : "false");

        const span = document.createElement("span");
        span.className = "combo-option-name";
        span.textContent = opt.label;
        li.appendChild(span);

        if (!opt.isDesierto) {
          const actionsWrap = document.createElement("div");
          actionsWrap.className = "combo-option-actions";

          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "icon-btn icon-btn-sm edit-btn";
          editBtn.title = "Editar persona";
          editBtn.setAttribute("aria-label", "Editar a " + opt.label);
          editBtn.appendChild(createSvgIcon("edit"));
          editBtn.addEventListener("mousedown", (e) => {
            e.preventDefault();
            e.stopPropagation();
          });
          editBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (state.cargoAssignments[opt.id]?.pinned) {
              state.cargoAssignments[opt.id].pinned = false;
              persistAppState();
            }
            const inlineInput = document.createElement("input");
            inlineInput.type = "text";
            inlineInput.className = "combo-inline-input";
            inlineInput.value = opt.label;
            inlineInput.setAttribute("aria-label", "Editar nombre de " + opt.label);

            let committed = false;
            const saveInline = () => {
              if (committed) return;
              committed = true;
              const nextName = inlineInput.value.trim();
              if (!nextName) {
                renderOptions();
                return;
              }
              const res = updateRegisteredPerson(opt.id, nextName);
              if (res.ok) {
                renderAll();
              } else {
                renderOptions();
              }
            };

            const saveBtn = document.createElement("button");
            saveBtn.type = "button";
            saveBtn.className = "icon-btn icon-btn-sm check-btn";
            saveBtn.title = "Guardar";
            saveBtn.setAttribute("aria-label", "Guardar cambios");
            saveBtn.appendChild(createSvgIcon("check"));
            saveBtn.addEventListener("mousedown", (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              saveInline();
            });

            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "icon-btn icon-btn-sm close-btn";
            cancelBtn.title = "Cancelar";
            cancelBtn.setAttribute("aria-label", "Cancelar edición");
            cancelBtn.appendChild(createSvgIcon("close"));
            cancelBtn.addEventListener("mousedown", (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              committed = true;
              renderOptions();
            });

            inlineInput.addEventListener("mousedown", (ev) => ev.stopPropagation());
            inlineInput.addEventListener("click", (ev) => ev.stopPropagation());
            inlineInput.addEventListener("keydown", (ev) => {
              ev.stopPropagation();
              if (ev.key === "Enter" || ev.key === "Tab") {
                ev.preventDefault();
                saveInline();
              } else if (ev.key === "Escape") {
                ev.preventDefault();
                committed = true;
                renderOptions();
              }
            });

            li.innerHTML = "";
            li.classList.add("combo-option-editing");
            li.appendChild(inlineInput);
            const editActions = document.createElement("div");
            editActions.className = "combo-option-actions";
            editActions.appendChild(saveBtn);
            editActions.appendChild(cancelBtn);
            li.appendChild(editActions);
            requestAnimationFrame(() => {
              inlineInput.focus();
              inlineInput.select();
            });
          });
          actionsWrap.appendChild(editBtn);

          const deleteBtn = document.createElement("button");
          deleteBtn.type = "button";
          deleteBtn.className = "icon-btn icon-btn-sm delete-btn";
          deleteBtn.title = "Eliminar persona permanentemente";
          deleteBtn.setAttribute("aria-label", "Eliminar permanentemente a " + opt.label);
          deleteBtn.appendChild(createSvgIcon("trash"));
          deleteBtn.addEventListener("mousedown", (e) => {
            e.preventDefault();
            e.stopPropagation();
          });
          deleteBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            close();
            openConfirmDialog({
              title: "¿Eliminar usuario?",
              message:
                "Se eliminará permanentemente a “" +
                opt.label +
                "” y se retirará de todos los cargos y listas donde aparezca.",
              confirmLabel: "Eliminar usuario",
              confirmVariant: "danger",
              onConfirm: () => {
                deletePerson(opt.id);
                clearRegisterFeedback();
                renderAll();
              },
            });
          });
          actionsWrap.appendChild(deleteBtn);

          li.appendChild(actionsWrap);
        }

        li.addEventListener("mousedown", (e) => {
          if (e.target.closest("button") || e.target.closest("input")) return;
          e.preventDefault();
          close();
          onSelectUser(opt.id);
        });
        listbox.appendChild(li);
      });
    }

    function open() {
      isOpen = true;
      isFiltering = false;
      wrapper.classList.add("open");
      inputEl.setAttribute("aria-expanded", "true");
      listbox.hidden = false;
      activeIndex = -1;
      renderOptions();
      if (assignedPersonId && !isFiltering) {
        requestAnimationFrame(() => {
          const selectedOption = listbox.querySelector(
            `[data-person-id="${CSS.escape(assignedPersonId)}"]`
          );
          if (!selectedOption) return;
          const centeredPosition =
            selectedOption.offsetTop -
            listbox.clientHeight / 2 +
            selectedOption.offsetHeight / 2;
          listbox.scrollTop = Math.max(0, centeredPosition);
        });
      }
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      isFiltering = false;
      wrapper.classList.remove("open");
      inputEl.setAttribute("aria-expanded", "false");
      listbox.hidden = true;
      activeIndex = -1;
    }

    inputEl.addEventListener("focus", () => {
      open();
    });

    inputEl.addEventListener("input", () => {
      applyCeremonialInputConversion(inputEl);
      isFiltering = true;
      if (!isOpen) open();
      else renderOptions();
    });

    inputEl.addEventListener("blur", () => {
      setTimeout(() => {
        if (!wrapper.contains(document.activeElement)) {
          close();
          if (onCancelEdit && normalizeSearch(inputEl.value) === normalizeSearch(initialValue)) {
            onCancelEdit();
          } else {
            inputEl.value = initialValue;
          }
        }
      }, 120);
    });

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (!isOpen) open();
        if (currentOptions.length > 0) {
          activeIndex = (activeIndex + 1) % currentOptions.length;
          renderOptions();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!isOpen) open();
        if (currentOptions.length > 0) {
          activeIndex = activeIndex <= 0 ? currentOptions.length - 1 : activeIndex - 1;
          renderOptions();
        }
      } else if (e.key === "Enter") {
        if (isOpen && activeIndex >= 0 && currentOptions[activeIndex]) {
          e.preventDefault();
          const chosen = currentOptions[activeIndex];
          close();
          onSelectUser(chosen.id);
        } else if (onSubmitText) {
          e.preventDefault();
          close();
          onSubmitText(inputEl.value, "enter");
        }
      } else if (e.key === "Tab" && !e.shiftKey) {
        const current = normalizeDisplay(inputEl.value);
        if (current !== "" && current !== normalizeDisplay(initialValue) && onSubmitText) {
          e.preventDefault();
          close();
          onSubmitText(inputEl.value, "tab");
        } else {
          close();
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        close();
        if (onCancelEdit) {
          onCancelEdit();
        } else {
          inputEl.value = initialValue;
        }
      }
    });

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (isOpen) close();
      else {
        inputEl.focus();
        open();
      }
    });

    s1ComboControllers.push({
      syncAvailability: () => {},
      close,
      containsTarget: (target) => wrapper.contains(target),
    });

    return { wrapper, inputEl };
  }

  let isAddingCustomRole = false;
  let isSubmittingCustomRole = false;
  let editingCustomRoleId = null;

  function commitAddCustomRole() {
    if (isSubmittingCustomRole) return;
    const addInput = s1SelectedList.querySelector('[data-custom-role-input="true"]');
    const saveAddBtn = s1SelectedList.querySelector('[data-action="confirm-custom-role"]');
    if (!addInput) return;

    isSubmittingCustomRole = true;
    if (saveAddBtn) saveAddBtn.disabled = true;
    try {
      const res = addCustomRole(addInput.value);
      if (!res.ok) {
        showRegisterFeedback(res.message, "error", true, addInput);
        addInput.focus();
        return;
      }
      isAddingCustomRole = false;
      renderAll();
      showRegisterFeedback("Cargo agregado correctamente.", "success", false);
      const newComboInput = s1SelectedList.querySelector(
        '.s1-cargo-item[data-role="' + res.role.name + '"] .combo-input'
      );
      if (newComboInput) {
        newComboInput.focus();
      }
    } finally {
      isSubmittingCustomRole = false;
      if (saveAddBtn && saveAddBtn.isConnected) {
        saveAddBtn.disabled = false;
      }
    }
  }

  function cancelAddCustomRole() {
    isAddingCustomRole = false;
    clearRegisterFeedback();
    renderAll();
    const nextAddBtn = s1SelectedList.querySelector(".add-custom-role-btn");
    if (nextAddBtn) {
      nextAddBtn.focus();
    }
  }

  s1SelectedList.addEventListener("click", (e) => {
    const confirmBtn = e.target.closest("[data-action='confirm-custom-role']");
    if (confirmBtn) {
      e.preventDefault();
      e.stopPropagation();
      commitAddCustomRole();
      return;
    }
    const cancelBtn = e.target.closest("[data-action='cancel-custom-role']");
    if (cancelBtn) {
      e.preventDefault();
      e.stopPropagation();
      cancelAddCustomRole();
    }
  });

  let editingTemplateRoleId = null;
  let editingRegisteredPersonId = null;
  function renderSection1Selected() {
    const roles = getRoles();
    const templateRolesList = getTemplateRoles();
    const customRoleByName = new Map(state.customRoles.map((r) => [r.name, r]));
    const people = getPeople().sort((a, b) =>
      a.name.localeCompare(b.name, "es", { sensitivity: "base" })
    );
    const personById = new Map(people.map((p) => [p.id, p]));
    const desiertoSet = new Set(state.masterDesiertoRoles || []);

    const assignmentByRoleId = new Map();
    Object.entries(state.cargoAssignments).forEach(([personId, entry]) => {
      if (!entry || !personById.has(personId)) return;
      if (entry.templateRoleId) {
        if (!assignmentByRoleId.has(entry.templateRoleId) || entry.pinned) {
          assignmentByRoleId.set(entry.templateRoleId, {
            personId,
            pinned: Boolean(entry.pinned),
          });
        }
      }
    });
    Object.entries(state.cargoAssignments).forEach(([personId, entry]) => {
      if (!entry || entry.templateRoleId || !entry.cargo || !personById.has(personId)) return;
      const matchRole = templateRolesList.find(
        (r) => r.label === entry.cargo && !assignmentByRoleId.has(r.id)
      );
      if (matchRole) {
        entry.templateRoleId = matchRole.id;
        assignmentByRoleId.set(matchRole.id, {
          personId,
          pinned: Boolean(entry.pinned),
        });
      }
    });

    let assignedCount = 0;
    roles.forEach((roleName, roleIndex) => {
      const tRole = templateRolesList[roleIndex];
      const roleEntry = tRole ? assignmentByRoleId.get(tRole.id) : null;
      if (desiertoSet.has(roleName) || (roleEntry && roleEntry.pinned)) {
        assignedCount += 1;
      }
    });

    s1SelectedCount.textContent = assignedCount + " de " + roles.length + " cargos definidos";
    s1SelectedEmpty.hidden = true;
    s1SelectedList.hidden = false;
    s1SelectedList.innerHTML = "";

    roles.forEach((roleName, roleIndex) => {
      const customRole = customRoleByName.get(roleName) || null;
      const slotIdx = state.slots.findIndex((s) => s.role === roleName);
      const slot = slotIdx !== -1 ? state.slots[slotIdx] : null;
      const isDesierto = desiertoSet.has(roleName);
      const isEditingDesierto = isDesierto && editingDesiertoRoles.has(roleName);

      const rowTemplateRole = templateRolesList[roleIndex] || null;
      const roleEntry =
        !isDesierto && rowTemplateRole
          ? assignmentByRoleId.get(rowTemplateRole.id) || null
          : null;
      const assignedPerson = roleEntry ? personById.get(roleEntry.personId) : null;
      const isPinned = Boolean(roleEntry && roleEntry.pinned && assignedPerson);

      const li = document.createElement("li");
      li.className = "person-item s1-selected-item s1-cargo-item";
      li.dataset.role = roleName;

      if (customRole && editingCustomRoleId === customRole.id) {
        const renameWrap = document.createElement("div");
        renameWrap.className = "custom-role-inline-form";

        const renameInput = document.createElement("input");
        renameInput.type = "text";
        renameInput.className = "custom-role-input";
        renameInput.value = customRole.name;
        renameInput.setAttribute("aria-label", "Renombrar cargo " + customRole.name);

        const saveRenameBtn = document.createElement("button");
        saveRenameBtn.type = "button";
        saveRenameBtn.className = "icon-btn save-btn";
        saveRenameBtn.title = "Guardar nombre";
        saveRenameBtn.setAttribute("aria-label", "Guardar nombre del cargo");
        saveRenameBtn.appendChild(createSvgIcon("check"));

        const cancelRenameBtn = document.createElement("button");
        cancelRenameBtn.type = "button";
        cancelRenameBtn.className = "icon-btn cancel-btn";
        cancelRenameBtn.title = "Cancelar";
        cancelRenameBtn.setAttribute("aria-label", "Cancelar edición de cargo");
        cancelRenameBtn.appendChild(createSvgIcon("close"));

        const commitRename = () => {
          const res = renameCustomRole(customRole.id, renameInput.value);
          if (!res.ok) {
            showRegisterFeedback(res.message, "error", true, renameInput);
            renameInput.focus();
            return;
          }
          editingCustomRoleId = null;
          clearRegisterFeedback();
          renderAll();
        };

        saveRenameBtn.addEventListener("click", commitRename);
        cancelRenameBtn.addEventListener("click", () => {
          editingCustomRoleId = null;
          clearRegisterFeedback();
          renderAll();
        });
        renameInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commitRename();
          } else if (e.key === "Escape") {
            e.preventDefault();
            editingCustomRoleId = null;
            clearRegisterFeedback();
            renderAll();
          }
        });

        renameWrap.appendChild(renameInput);
        renameWrap.appendChild(saveRenameBtn);
        renameWrap.appendChild(cancelRenameBtn);
        li.appendChild(renameWrap);
        s1SelectedList.appendChild(li);
        setTimeout(() => renameInput.focus(), 0);
        return;
      }

      const templateRoleObj = templateRolesList[roleIndex] || templateRolesList.find((r) => r.label === roleName);
      let roleBadge;
      if (templateRoleObj && editingTemplateRoleId === templateRoleObj.id) {
        const roleInput = document.createElement("input");
        roleInput.type = "text";
        roleInput.className = "slot-role-label cargo-row-label slot-role-label-input";
        roleInput.maxLength = 30;
        roleInput.value = roleName;
        roleInput.setAttribute("aria-label", "Editar nombre del cargo " + roleName);

        let editFinished = false;
        const cancelEdit = () => {
          if (editFinished) return;
          editFinished = true;
          editingTemplateRoleId = null;
          renderSection1Selected();
        };
        const commitEdit = () => {
          if (editFinished) return;
          editFinished = true;
          const nextLabel = roleInput.value.trim();
          if (!nextLabel) {
            editingTemplateRoleId = null;
            renderSection1Selected();
            return;
          }
          renameTemplateRole(templateRoleObj.id, nextLabel);
          editingTemplateRoleId = null;
          renderSection1();
        };

        roleInput.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.key === "Enter" || e.key === "Tab") {
            e.preventDefault();
            commitEdit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancelEdit();
          }
        });
        roleInput.addEventListener("blur", () => {
          commitEdit();
        });
        roleBadge = roleInput;
        requestAnimationFrame(() => {
          if (roleInput.isConnected) {
            roleInput.focus();
            roleInput.select();
          }
        });
      } else {
        const roleBtn = document.createElement("button");
        roleBtn.type = "button";
        roleBtn.className = "slot-role-label cargo-row-label slot-role-label-editable" + (customRole ? " is-custom-role" : "");
        roleBtn.textContent = roleName;
        roleBtn.title = roleName;
        roleBtn.setAttribute("aria-label", "Editar cargo " + roleName);
        if (templateRoleObj) {
          roleBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            editingTemplateRoleId = templateRoleObj.id;
            renderSection1Selected();
          });
        }
        roleBadge = roleBtn;
      }

      const controls = document.createElement("div");
      controls.className = "s1-selected-controls";

      let comboInputEl = null;
      if (assignedPerson && !isDesierto && editingRegisteredPersonId === assignedPerson.id) {
        const editPersonInput = document.createElement("input");
        editPersonInput.type = "text";
        editPersonInput.className = "combo-input";
        editPersonInput.value = assignedPerson.name;
        editPersonInput.setAttribute("aria-label", "Editar nombre de " + assignedPerson.name);

        let editFinished = false;
        const cancelEdit = () => {
          if (editFinished) return;
          editFinished = true;
          editingRegisteredPersonId = null;
          renderSection1Selected();
        };
        const commitEdit = () => {
          if (editFinished) return;
          editFinished = true;
          const nextName = editPersonInput.value.trim();
          if (!nextName) {
            editingRegisteredPersonId = null;
            renderSection1Selected();
            return;
          }
          const res = updateRegisteredPerson(assignedPerson.id, nextName);
          if (!res.ok) {
            showRegisterFeedback(res.message, "error", true, editPersonInput);
            editFinished = false;
            return;
          }
          editingRegisteredPersonId = null;
          clearRegisterFeedback();
          renderAll();
        };

        editPersonInput.addEventListener("keydown", (e) => {
          e.stopPropagation();
          if (e.key === "Enter" || e.key === "Tab") {
            e.preventDefault();
            commitEdit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancelEdit();
          }
        });
        editPersonInput.addEventListener("blur", () => {
          commitEdit();
        });

        controls.appendChild(editPersonInput);
        requestAnimationFrame(() => {
          if (editPersonInput.isConnected) {
            editPersonInput.focus();
            editPersonInput.select();
          }
        });
      } else if (isDesierto && !isEditingDesierto) {
        const desiertoPill = document.createElement("span");
        desiertoPill.className = "cargo-fixed-pill cargo-desierto-pill";
        desiertoPill.textContent = DESIERTO_LABEL;
        controls.appendChild(desiertoPill);
      } else if (isPinned && assignedPerson) {
        const fixedPill = document.createElement("span");
        fixedPill.className = "cargo-fixed-pill";
        fixedPill.title = "Cargo fijado";
        fixedPill.textContent = assignedPerson.name;
        controls.appendChild(fixedPill);
      } else {
        const initialVal = isEditingDesierto
          ? DESIERTO_LABEL
          : assignedPerson
            ? assignedPerson.name
            : "";

        const { wrapper, inputEl } = createCargoUserCombo({
          roleName,
          initialValue: initialVal,
          assignedPersonId: assignedPerson ? assignedPerson.id : null,
          onCancelEdit: isEditingDesierto
            ? () => {
                editingDesiertoRoles.delete(roleName);
                renderAll();
              }
            : null,
          onSubmitText: (rawText, triggerType) => {
            const cleanName = normalizeDisplay(rawText);
            if (!cleanName) {
              showRegisterFeedback("Por favor, ingresa el nombre y los apellidos.", "error", true, inputEl);
              return;
            }
            if (!VALID_NAME_REGEX.test(cleanName)) {
              showRegisterFeedback(
                "Solo se permiten letras, espacios, puntos, ∴, guiones y guiones bajos.",
                "error",
                true,
                inputEl
              );
              return;
            }
            const key = normalizeKey(cleanName);
            if (key === "desierto") {
              editingDesiertoRoles.delete(roleName);
              if (assignedPerson && state.cargoAssignments[assignedPerson.id]?.cargo === roleName) {
                delete state.cargoAssignments[assignedPerson.id];
              }
              if (!state.masterDesiertoRoles.includes(roleName)) {
                state.masterDesiertoRoles.push(roleName);
              }
              if (slot && slot.personId === null) {
                slot.personId = DESIERTO_ID;
              }
              clearRegisterFeedback();
              persistAppState();
              renderAll();
              return;
            }

            const existing = getPeople().find((p) => normalizeKey(p.name) === key);
            if (existing) {
              if (isPersonFixed(existing.id)) {
                const fixedCargo = state.cargoAssignments[existing.id]?.cargo || "";
                showRegisterFeedback(
                  "Esta persona ya está fijada en el cargo " + fixedCargo + ".",
                  "error",
                  true,
                  inputEl
                );
                return;
              }
              const otherAssign = state.cargoAssignments[existing.id];
              const conflictRole =
                otherAssign && otherAssign.cargo && otherAssign.cargo !== roleName
                  ? otherAssign.cargo
                  : null;

              const assignExisting = () => {
                editingDesiertoRoles.delete(roleName);
                state.masterDesiertoRoles = state.masterDesiertoRoles.filter((r) => r !== roleName);
                if (
                  assignedPerson &&
                  assignedPerson.id !== existing.id &&
                  state.cargoAssignments[assignedPerson.id]?.cargo === roleName
                ) {
                  delete state.cargoAssignments[assignedPerson.id];
                }
                state.cargoAssignments[existing.id] = {
                  cargo: roleName,
                  pinned: false,
                };
                if (!state.s1SelectedIds.includes(existing.id)) {
                  state.s1SelectedIds.push(existing.id);
                }
                if (slot && slot.personId === null) {
                  slot.personId = existing.id;
                }
                clearRegisterFeedback();
                persistAppState();
                renderAll();
                if (triggerType === "tab") {
                  const nextPin = s1SelectedList.querySelector(
                    '.s1-cargo-item[data-role="' + roleName + '"] .pin-btn'
                  );
                  if (nextPin) nextPin.focus();
                }
              };

              if (conflictRole) {
                openConfirmDialog({
                  title: "¿Cambiar asignación?",
                  message:
                    existing.name +
                    " está seleccionado actualmente en " +
                    conflictRole +
                    ". Si continúas, " +
                    existing.name +
                    " pasará a " +
                    roleName +
                    " y " +
                    conflictRole +
                    " quedará vacío.",
                  confirmLabel: "Cambiar asignación",
                  confirmVariant: "primary",
                  onConfirm: assignExisting,
                });
                return;
              }
              assignExisting();
              return;
            }

            const created = savePerson(cleanName);
            if (!created.ok) {
              showRegisterFeedback(created.message, "error", true, inputEl);
              return;
            }
            editingDesiertoRoles.delete(roleName);
            state.masterDesiertoRoles = state.masterDesiertoRoles.filter((r) => r !== roleName);
            if (assignedPerson && state.cargoAssignments[assignedPerson.id]?.cargo === roleName) {
              delete state.cargoAssignments[assignedPerson.id];
            }
            state.cargoAssignments[created.person.id] = {
              cargo: roleName,
              pinned: false,
            };
            if (!state.s1SelectedIds.includes(created.person.id)) {
              state.s1SelectedIds.push(created.person.id);
            }
            if (slot && slot.personId === null) {
              slot.personId = created.person.id;
            }
            persistAppState();
            renderAll();
            showRegisterFeedback("Añadido: " + created.person.name, "success", false);
            if (triggerType === "tab") {
              const nextPin = s1SelectedList.querySelector(
                '.s1-cargo-item[data-role="' + roleName + '"] .pin-btn'
              );
              if (nextPin) nextPin.focus();
            }
          },
          onSelectUser: (selectedId) => {
            if (selectedId === DESIERTO_ID) {
              editingDesiertoRoles.delete(roleName);
              if (assignedPerson && state.cargoAssignments[assignedPerson.id]?.cargo === roleName) {
                delete state.cargoAssignments[assignedPerson.id];
              }
              if (!state.masterDesiertoRoles.includes(roleName)) {
                state.masterDesiertoRoles.push(roleName);
              }
              if (slot && slot.personId === null) {
                slot.personId = DESIERTO_ID;
              }
              clearRegisterFeedback();
              persistAppState();
              renderAll();
              return;
            }

            if (isPersonFixed(selectedId)) {
              const fixedCargo = state.cargoAssignments[selectedId]?.cargo || "";
              showRegisterFeedback(
                "Esta persona ya está fijada en el cargo " + fixedCargo + ".",
                "error",
                true,
                inputEl
              );
              closeAllMenus();
              renderAll();
              return;
            }

            const applyTransferOrAssign = () => {
              editingDesiertoRoles.delete(roleName);
              state.masterDesiertoRoles = state.masterDesiertoRoles.filter((r) => r !== roleName);
              if (
                assignedPerson &&
                assignedPerson.id !== selectedId &&
                state.cargoAssignments[assignedPerson.id]?.cargo === roleName
              ) {
                delete state.cargoAssignments[assignedPerson.id];
              }

              state.cargoAssignments[selectedId] = {
                templateRoleId: rowTemplateRole ? rowTemplateRole.id : undefined,
                cargo: roleName,
                pinned: false,
              };
              if (!state.s1SelectedIds.includes(selectedId)) {
                state.s1SelectedIds.push(selectedId);
              }
              clearRegisterFeedback();
              persistAppState();
              renderAll();
            };

            const otherAssign = state.cargoAssignments[selectedId];
            const conflictRole =
              otherAssign && otherAssign.cargo && otherAssign.cargo !== roleName
                ? otherAssign.cargo
                : null;

            if (conflictRole) {
              const targetPerson = personById.get(selectedId);
              const targetName = targetPerson ? targetPerson.name : "Esta persona";
              const msg =
                assignedPerson && assignedPerson.id !== selectedId
                  ? targetName +
                    " está seleccionado actualmente en " +
                    conflictRole +
                    ". Si continúas, " +
                    targetName +
                    " pasará a " +
                    roleName +
                    ", " +
                    conflictRole +
                    " quedará vacío y " +
                    assignedPerson.name +
                    " quedará disponible."
                  : targetName +
                    " está seleccionado actualmente en " +
                    conflictRole +
                    ". Si continúas, " +
                    targetName +
                    " pasará a " +
                    roleName +
                    " y " +
                    conflictRole +
                    " quedará vacío.";
              openConfirmDialog({
                title: "¿Cambiar asignación?",
                message: msg,
                confirmLabel: "Cambiar asignación",
                confirmVariant: "primary",
                onConfirm: applyTransferOrAssign,
              });
              renderAll();
              return;
            }

            applyTransferOrAssign();
          },
        });
        comboInputEl = inputEl;
        controls.appendChild(wrapper);
      }

      const actions = document.createElement("div");
      actions.className = "s1-selected-actions";

      if (!isDesierto) {
        const pinBtn = document.createElement("button");
        pinBtn.type = "button";
        pinBtn.className = "icon-btn pin-btn" + (isPinned ? " is-pinned is-active" : "");
        pinBtn.title = isPinned ? "Desfijar usuario" : "Fijar usuario";
        pinBtn.setAttribute("aria-pressed", String(isPinned));
        pinBtn.setAttribute(
          "aria-label",
          isPinned ? "Desfijar usuario" : "Fijar usuario"
        );
        pinBtn.disabled = !assignedPerson;
        pinBtn.appendChild(createSvgIcon("pin"));

        pinBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!assignedPerson) return;

          const curEntry = state.cargoAssignments[assignedPerson.id];
          const nextPinned = !(curEntry && curEntry.pinned === true);
          state.cargoAssignments[assignedPerson.id] = {
            ...(curEntry || {}),
            templateRoleId: rowTemplateRole ? rowTemplateRole.id : curEntry?.templateRoleId,
            cargo: roleName,
            pinned: nextPinned,
          };
          if (!state.s1SelectedIds.includes(assignedPerson.id)) {
            state.s1SelectedIds.push(assignedPerson.id);
          }
          if (slot && slot.personId === null && nextPinned) {
            slot.personId = assignedPerson.id;
          }
          syncCurrentSlotsFromTemplate();
          clearRegisterFeedback();
          closeAllMenus();
          persistAppState();
          renderAll();
        });
        actions.appendChild(pinBtn);
      }

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "icon-btn delete-btn";
      removeBtn.title = "Quitar de este cargo";
      const hasAssignedPerson = Boolean(assignedPerson) && !isDesierto;
      const atMinTemplateRoles = templateRolesList.length <= MIN_TEMPLATE_SLOTS;
      removeBtn.disabled = !hasAssignedPerson && atMinTemplateRoles;
      removeBtn.title = hasAssignedPerson
        ? "Quitar a " + assignedPerson.name + " de " + roleName
        : atMinTemplateRoles
          ? "Debe existir al menos un cargo"
          : "Eliminar cargo " + roleName;
      removeBtn.setAttribute(
        "aria-label",
        hasAssignedPerson
          ? "Quitar a " + assignedPerson.name + " de " + roleName
          : atMinTemplateRoles
            ? "Debe existir al menos un cargo"
            : "Eliminar cargo " + roleName
      );
      removeBtn.appendChild(createSvgIcon("trash"));
      removeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (hasAssignedPerson) {
          const curEntry = state.cargoAssignments[assignedPerson.id];
          if (
            curEntry &&
            (rowTemplateRole && curEntry.templateRoleId
              ? curEntry.templateRoleId === rowTemplateRole.id
              : curEntry.cargo === roleName)
          ) {
            delete state.cargoAssignments[assignedPerson.id];
            state.s1SelectedIds = state.s1SelectedIds.filter((itemId) => itemId !== assignedPerson.id);
          }
          syncCurrentSlotsFromTemplate();
          clearRegisterFeedback();
          persistAppState();
          renderAll();
          return;
        }
        if (templateRolesList.length <= MIN_TEMPLATE_SLOTS) return;
        const targetRoleObj = templateRoleObj || templateRolesList.find((r) => r.label === roleName);
        if (!targetRoleObj) return;
        openConfirmDialog({
          title: "¿Eliminar cargo?",
          message:
            "Se eliminará el cargo “" +
            targetRoleObj.label +
            "” de la Plantilla maestra.",
          confirmLabel: "Eliminar cargo",
          confirmVariant: "danger",
          onConfirm: () => {
            const result = removeTemplateRole(targetRoleObj.id);
            if (!result || !result.ok) return;
            clearRegisterFeedback();
            renderSection1();
          },
        });
      });

      actions.appendChild(removeBtn);

      if (customRole) {
        const renameRoleBtn = document.createElement("button");
        renameRoleBtn.type = "button";
        renameRoleBtn.className = "icon-btn edit-btn";
        renameRoleBtn.title = "Renombrar cargo";
        renameRoleBtn.setAttribute("aria-label", "Renombrar cargo " + roleName);
        renameRoleBtn.appendChild(createSvgIcon("edit"));
        renameRoleBtn.addEventListener("click", () => {
          editingCustomRoleId = customRole.id;
          renderAll();
        });

        const deleteRoleBtn = document.createElement("button");
        deleteRoleBtn.type = "button";
        deleteRoleBtn.className = "icon-btn delete-btn";
        deleteRoleBtn.title = "Eliminar cargo";
        const atMinTemplateSlots = templateRolesList.length <= MIN_TEMPLATE_SLOTS;
        deleteRoleBtn.disabled = atMinTemplateSlots;
        deleteRoleBtn.setAttribute(
          "aria-label",
          atMinTemplateSlots
            ? "Debe existir al menos un cargo"
            : "Eliminar cargo " + roleName
        );
        deleteRoleBtn.appendChild(createSvgIcon("close"));
        deleteRoleBtn.addEventListener("click", () => {
          if (templateRolesList.length <= MIN_TEMPLATE_SLOTS) return;
          const templateRoleObj = templateRolesList.find((r) => r.label === roleName);
          openConfirmDialog({
            title: "¿Eliminar cargo?",
            message:
              "Se eliminará el cargo “" +
              roleName +
              "” de la Plantilla maestra. La persona asignada quedará disponible.",
            confirmLabel: "Eliminar cargo",
            confirmVariant: "danger",
            onConfirm: () => {
              if (templateRoleObj) {
                removeTemplateRole(templateRoleObj.id);
              } else if (customRole) {
                deleteCustomRole(customRole.id);
              }
              clearRegisterFeedback();
              renderAll();
            },
          });
        });

        actions.appendChild(renameRoleBtn);
        actions.appendChild(deleteRoleBtn);
      }

      controls.appendChild(actions);

      li.appendChild(roleBadge);
      li.appendChild(controls);
      s1SelectedList.appendChild(li);
    });

    if (isAddingCustomRole) {
      const addLi = document.createElement("li");
      addLi.className = "person-item s1-selected-item custom-role-add-row";

      const addInput = document.createElement("input");
      addInput.type = "text";
      addInput.className = "custom-role-input";
      addInput.dataset.customRoleInput = "true";
      addInput.placeholder = "Nombre o abreviatura del nuevo cargo...";
      addInput.setAttribute("aria-label", "Nombre del nuevo cargo");

      const saveAddBtn = document.createElement("button");
      saveAddBtn.type = "button";
      saveAddBtn.className = "icon-btn save-btn";
      saveAddBtn.dataset.action = "confirm-custom-role";
      saveAddBtn.title = "Guardar cargo";
      saveAddBtn.setAttribute("aria-label", "Guardar nuevo cargo");
      saveAddBtn.appendChild(createSvgIcon("check"));

      const cancelAddBtn = document.createElement("button");
      cancelAddBtn.type = "button";
      cancelAddBtn.className = "icon-btn cancel-btn";
      cancelAddBtn.dataset.action = "cancel-custom-role";
      cancelAddBtn.title = "Cancelar";
      cancelAddBtn.setAttribute("aria-label", "Cancelar nuevo cargo");
      cancelAddBtn.appendChild(createSvgIcon("close"));

      addInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitAddCustomRole();
        } else if (e.key === "Escape") {
          e.preventDefault();
          cancelAddCustomRole();
        }
      });

      addLi.appendChild(addInput);
      addLi.appendChild(saveAddBtn);
      addLi.appendChild(cancelAddBtn);
      s1SelectedList.appendChild(addLi);
      setTimeout(() => addInput.focus(), 0);
    } else {
      const btnLi = document.createElement("li");
      btnLi.className = "custom-role-add-btn-row";

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.id = "btn-add-template-role";
      addBtn.className = "add-custom-role-btn";
      const atMaxTemplateSlots = getRoles().length >= MAX_TEMPLATE_SLOTS;
      addBtn.disabled = atMaxTemplateSlots;
      addBtn.setAttribute("aria-disabled", String(atMaxTemplateSlots));
      addBtn.setAttribute("aria-label", "Agregar cargo personalizado");

      const svgNS = "http://www.w3.org/2000/svg";
      const plusSvg = document.createElementNS(svgNS, "svg");
      plusSvg.setAttribute("width", "16");
      plusSvg.setAttribute("height", "16");
      plusSvg.setAttribute("viewBox", "0 0 24 24");
      plusSvg.setAttribute("fill", "none");
      plusSvg.setAttribute("stroke", "currentColor");
      plusSvg.setAttribute("stroke-width", "2.2");
      plusSvg.setAttribute("stroke-linecap", "round");
      plusSvg.setAttribute("stroke-linejoin", "round");
      plusSvg.setAttribute("aria-hidden", "true");
      ["M12 5v14", "M5 12h14"].forEach((d) => {
        const p = document.createElementNS(svgNS, "path");
        p.setAttribute("d", d);
        plusSvg.appendChild(p);
      });

      const labelSpan = document.createElement("span");
      labelSpan.textContent = "Agregar cargo";

      addBtn.appendChild(plusSvg);
      addBtn.appendChild(labelSpan);
      addBtn.addEventListener("click", () => {
        if (getTemplateRoles().length >= MAX_TEMPLATE_SLOTS) return;
        const result = addTemplateRole("Nuevo cargo");
        if (!result || !result.ok) return;
        editingTemplateRoleId = result.role.id;
        renderSection1();
      });

      btnLi.appendChild(addBtn);
      s1SelectedList.appendChild(btnLi);
    }
  }
  function renderSection1() {
    const extraSlotsList = Array.isArray(state.extraTenidaSlots) ? state.extraTenidaSlots : [];
    const totalRoles = getRoles().length + extraSlotsList.length;
    const occupiedCount =
      state.slots.filter((slot) => slot && slot.personId !== null).length +
      extraSlotsList.filter((slot) => slot && slot.personId !== null).length;
    registeredCount.textContent = occupiedCount + " de " + totalRoles + " cargos ocupados";

    renderSection1Boxes();
    renderSection1Selected();
  }

  function formatPeruDateTime(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  function closeViewActaModal() {
    if (!viewActaModal) return;
    viewActaModal.hidden = true;
    if (viewActaReturnFocus && viewActaReturnFocus.isConnected) {
      viewActaReturnFocus.focus();
    }
    viewActaReturnFocus = null;
  }

  if (viewActaModalClose) viewActaModalClose.addEventListener("click", closeViewActaModal);
  if (viewActaModalOk) viewActaModalOk.addEventListener("click", closeViewActaModal);
  if (viewActaModal) {
    viewActaModal.addEventListener("click", (e) => {
      if (e.target === viewActaModal) closeViewActaModal();
    });
    viewActaModal.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeViewActaModal();
      }
    });
  }

  function openViewActaModal(acta, triggerBtn) {
    if (!viewActaModal || !viewActaModalBody) return;
    viewActaReturnFocus = triggerBtn || null;
    if (viewActaModalTitle) {
      viewActaModalTitle.textContent =
        "Asamblea N.º " + (acta.numeroAsamblea || "S/N") + " — " + (acta.tipo || "");
    }
    viewActaModalBody.innerHTML = "";

    const meta = document.createElement("div");
    meta.className = "view-acta-meta";
    [
      "Fecha: " + isoToDisplayDate(acta.fecha || ""),
      "Grado: " + (acta.gradoTrabajo || ""),
      "Guardada: " + formatPeruDateTime(acta.creadoEn || acta.createdAt),
    ].forEach((line) => {
      const p = document.createElement("p");
      p.textContent = line;
      meta.appendChild(p);
    });
    viewActaModalBody.appendChild(meta);

    // Sección APERTURA oculta temporalmente de la vista previa.
    // const apTitle = document.createElement("h4");
    // apTitle.textContent = "APERTURA";
    // const apText = document.createElement("p");
    // apText.className = "view-acta-apertura";
    // apText.textContent = acta.apertura || "";
    // viewActaModalBody.appendChild(apTitle);
    // viewActaModalBody.appendChild(apText);

    const rolesTitle = document.createElement("h4");
    rolesTitle.textContent = "CARGOS";
    viewActaModalBody.appendChild(rolesTitle);

    const ul = document.createElement("ul");
    ul.className = "view-acta-roles-list";
    (acta.asignaciones || []).forEach((item) => {
      const li = document.createElement("li");
      const cond = item.condicion ? " (" + item.condicion + ")" : "";
      const occ =
        item.estado === "asignado"
          ? item.personName
          : item.estado === "desierto"
            ? "Desierto"
            : "[Vacante]";
      li.textContent = item.role + cond + ": " + occ;
      ul.appendChild(li);
    });
    viewActaModalBody.appendChild(ul);

    const trazadosTitle = document.createElement("h4");
    trazadosTitle.className = "view-acta-section-title";
    trazadosTitle.textContent = "TRAZADOS ANTERIORES";
    viewActaModalBody.appendChild(trazadosTitle);

    const actaTrazados = Array.isArray(acta.trazadosAnteriores) ? acta.trazadosAnteriores : [];
    if (actaTrazados.length === 0) {
      const emptyTrazados = document.createElement("p");
      emptyTrazados.className = "view-acta-text";
      emptyTrazados.textContent = acta.bajoMallete
        ? "Bajo Mallete."
        : "Sin trazados anteriores registrados.";
      viewActaModalBody.appendChild(emptyTrazados);
    } else {
      const trazadosUl = document.createElement("ul");
      trazadosUl.className = "view-acta-list";
      actaTrazados.forEach((t) => {
        const li = document.createElement("li");
        const fechaDisp = t.fecha ? isoToDisplayDate(t.fecha) : "—";
        const aprobDisp =
          t.aprobacion === "unanimidad"
            ? "Unanimidad"
            : t.aprobacion === "mayoria"
              ? "Mayoría"
              : t.aprobacion === "bajo_mallate"
                ? "Bajo Mallate"
                : "—";
        li.textContent = `${fechaDisp} — ${aprobDisp}`;
        trazadosUl.appendChild(li);
      });
      viewActaModalBody.appendChild(trazadosUl);
    }

    const addPreviewSection = (titleText) => {
      const h = document.createElement("h4");
      h.className = "view-acta-section-title";
      h.textContent = titleText;
      viewActaModalBody.appendChild(h);
    };

    const docsGlp = Array.isArray(acta.documentosGlp) ? acta.documentosGlp : [];
    const docsNorm = Array.isArray(acta.documentosNormativa) ? acta.documentosNormativa : [];
    const docsAuth = Array.isArray(acta.documentosAutorizaciones) ? acta.documentosAutorizaciones : [];
    const actaPlanchas = Array.isArray(acta.planchas) ? acta.planchas : [];
    const hasDespacho =
      Boolean(acta.despachoDesierto) ||
      docsGlp.length > 0 ||
      docsNorm.length > 0 ||
      docsAuth.length > 0 ||
      actaPlanchas.length > 0;

    if (hasDespacho) {
      addPreviewSection("DESPACHO");
      if (acta.despachoDesierto) {
        const p = document.createElement("p");
        p.className = "view-acta-apertura";
        p.textContent = "Desierto.";
        viewActaModalBody.appendChild(p);
      }
      const appendDocList = (heading, arr) => {
        if (!arr.length) return;
        const sub = document.createElement("div");
        sub.style.fontWeight = "600";
        sub.style.marginTop = "6px";
        sub.textContent = heading;
        viewActaModalBody.appendChild(sub);
        const ul = document.createElement("ul");
        ul.className = "view-acta-list";
        arr.forEach((d) => {
          const li = document.createElement("li");
          const parts = [d.tipo, d.referencia].filter(Boolean).join(" — ");
          li.textContent = d.asunto ? `${parts}: ${d.asunto}` : parts || "—";
          ul.appendChild(li);
        });
        viewActaModalBody.appendChild(ul);
      };
      appendDocList(
        acta.dispatchSettings?.documentsTitle || "DECRETOS Y RESOLUCIONES DE GLP",
        docsGlp
      );
      appendDocList(
        acta.dispatchSettings?.normativaTitle || "Normativa, Disposiciones y Ordenamientos de la G∴L∴P∴",
        docsNorm
      );
      appendDocList(
        acta.dispatchSettings?.autorizacionesTitle || "Autorizaciones, Ceses y Quites",
        docsAuth
      );
      if (actaPlanchas.length > 0) {
        const sub = document.createElement("div");
        sub.style.fontWeight = "600";
        sub.style.marginTop = "6px";
        sub.textContent = acta.dispatchSettings?.plansTitle || "PLANCHAS";
        viewActaModalBody.appendChild(sub);
        const ul = document.createElement("ul");
        ul.className = "view-acta-list";
        actaPlanchas.forEach((pl) => {
          const li = document.createElement("li");
          const num = pl.sinNumero ? "S/N" : pl.numero || "S/N";
          const rem = pl.remitenteNombre || "—";
          li.style.whiteSpace = "pre-wrap";
          li.textContent = `Número: ${num} · De: ${rem}${pl.contenido ? `\nContenido: ${pl.contenido}` : ""}`;
          ul.appendChild(li);
        });
        viewActaModalBody.appendChild(ul);
      }
    }

    const actaInformes = Array.isArray(acta.informesPedidos) ? acta.informesPedidos : [];
    if (acta.informesSilencio || actaInformes.length > 0) {
      addPreviewSection("INFORMES Y PEDIDOS");
      if (acta.informesSilencio) {
        const p = document.createElement("p");
        p.className = "view-acta-apertura";
        p.textContent = "Silencio.";
        viewActaModalBody.appendChild(p);
      }
      if (actaInformes.length > 0) {
        const ul = document.createElement("ul");
        ul.className = "view-acta-list";
        actaInformes.forEach((item, idx) => {
          const li = document.createElement("li");
          li.style.whiteSpace = "pre-wrap";
          const isInf = item.tipo === "informe" || item.tipo === "pedido";
          const isTema = item.tipo === "lectura-tema";
          const tipoLabel =
            (Array.isArray(state.informesTypes)
              ? state.informesTypes.find((t) => t && t.id === item.tipo)?.name
              : "") ||
            (isInf ? "Informe" : isTema ? "Lectura de un tema" : "Pasar a grado superior");
          const detalle = isInf
            ? item.personaNombre || "—"
            : isTema
              ? `${item.personaNombre || "—"} — ${item.actividad || "—"}`
              : `${item.personaNombre || "—"} — ${item.gradoDestino || "—"}`;
          const estadoLabel =
            item.estado === "aceptado"
              ? "Pasa a Orden del Día."
              : item.estado === "posponer"
                ? `Se posterga hasta el: ${item.fechaPosposicion ? isoToDisplayDate(item.fechaPosposicion) : "—"}`
                : isInf
                  ? "No confirmado."
                  : "";
          const lines = [`${idx + 1}. ${tipoLabel} — ${detalle}`];
          if ((isTema || isInf) && item.tema) lines.push(`TEMA: ${item.tema}`);
          if (isInf && item.contenido) lines.push(item.contenido);
          if (estadoLabel) lines.push(estadoLabel);
          li.textContent = lines.join("\n");
          ul.appendChild(li);
        });
        viewActaModalBody.appendChild(ul);
      }
    }

    const actaOrdenDia = Array.isArray(acta.ordenDelDia) ? acta.ordenDelDia : [];
    if (actaOrdenDia.length > 0) {
      addPreviewSection("ORDEN DEL DÍA");
      const ul = document.createElement("ul");
      ul.className = "view-acta-list";
      actaOrdenDia.forEach((item, idx) => {
        const li = document.createElement("li");
        li.style.whiteSpace = "pre-wrap";
        const parts = [`${idx + 1}. ${item.title || "—"}`];
        if (item.detail) parts.push(item.detail);
        if (item.contenido) parts.push(item.contenido);
        if (item.acuerdo) parts.push(`ACUERDO:\n${item.acuerdo}`);
        li.textContent = parts.join("\n");
        ul.appendChild(li);
      });
      viewActaModalBody.appendChild(ul);
    }

    const sc = acta.sackCirculation;
    if (sc && (sc.beneficenciaChecked || sc.proSackChecked)) {
      addPreviewSection(acta.sackCirculationTitle || "CIRCULACIÓN DE LOS SACOS");
      const ul = document.createElement("ul");
      ul.className = "view-acta-list";
      const fmtSoles = (v) => {
        const n = Number(String(v ?? "").replace(",", "."));
        return Number.isFinite(n) ? `S/ ${n.toFixed(2)}` : "";
      };
      if (sc.beneficenciaChecked) {
        const li = document.createElement("li");
        const amt = fmtSoles(sc.beneficenciaAmount);
        li.textContent = amt ? `Beneficencia: ${amt}` : "Beneficencia";
        ul.appendChild(li);
      }
      if (sc.proSackChecked) {
        const li = document.createElement("li");
        const amt = fmtSoles(sc.proSackAmount);
        const lbl = acta.proSackLabel || "Logia";
        li.textContent = amt ? `${lbl}: ${amt}` : lbl;
        ul.appendChild(li);
      }
      viewActaModalBody.appendChild(ul);
    }

    if (acta.conclusion === "unanimidad" || acta.conclusion === "mayoria") {
      addPreviewSection("CONCLUSIONES");
      const p = document.createElement("p");
      p.className = "view-acta-apertura";
      p.textContent = acta.conclusion === "unanimidad" ? "Por Unanimidad." : "Por Mayoría.";
      viewActaModalBody.appendChild(p);
    }

    viewActaModal.hidden = false;
    if (viewActaModalOk) viewActaModalOk.focus();
  }

  function loadActaForEditing(acta) {
    editingHistoryId = acta.id;
    isCurrentTenidaDirty = false;
    state.tenida = {
      numeroAsamblea: acta.numeroAsamblea || "",
      tipo: acta.tipo || "",
      fecha: acta.fecha || "",
      gradoTrabajo: acta.gradoTrabajo || "",
      apertura: acta.apertura || "",
      conclusion:
        acta.conclusion === "unanimidad" || acta.conclusion === "mayoria"
          ? acta.conclusion
          : "",
      decretosGlp: {
        referencia:
          typeof acta.decretosGlp?.referencia === "string"
            ? acta.decretosGlp.referencia
            : "",
        descripcion:
          typeof acta.decretosGlp?.descripcion === "string"
            ? acta.decretosGlp.descripcion
            : "",
      },
      documentosGlp: Array.isArray(acta.documentosGlp)
        ? acta.documentosGlp.map((doc, idx) => ({
            id: doc.id || `document_${Date.now()}_${idx}`,
            tipo: typeof doc.tipo === "string" ? doc.tipo : "",
            referencia: typeof doc.referencia === "string" ? doc.referencia : "",
            asunto: typeof doc.asunto === "string" ? doc.asunto : "",
          }))
        : [],
      documentosNormativa: Array.isArray(acta.documentosNormativa)
        ? acta.documentosNormativa.map((doc, idx) => ({
            id: doc.id || `normativa_${Date.now()}_${idx}`,
            tipo: typeof doc.tipo === "string" ? doc.tipo : "",
            referencia: typeof doc.referencia === "string" ? doc.referencia : "",
            asunto: typeof doc.asunto === "string" ? doc.asunto : "",
          }))
        : [],
      documentosAutorizaciones: Array.isArray(acta.documentosAutorizaciones)
        ? acta.documentosAutorizaciones.map((doc, idx) => ({
            id: doc.id || `autorizacion_${Date.now()}_${idx}`,
            tipo: typeof doc.tipo === "string" ? doc.tipo : "",
            referencia: typeof doc.referencia === "string" ? doc.referencia : "",
            asunto: typeof doc.asunto === "string" ? doc.asunto : "",
          }))
        : [],
      despachoDesierto: Boolean(acta.despachoDesierto),
      informesPedidos: Array.isArray(acta.informesPedidos)
        ? acta.informesPedidos.map((item, idx) => ({
            id: item.id || `informe_${Date.now()}_${idx}`,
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
              item.estado === "aceptado" || item.estado === "posponer"
                ? item.estado
                : "",
            fechaPosposicion:
              item.estado === "posponer" && typeof item.fechaPosposicion === "string"
                ? item.fechaPosposicion
                : "",
            orden: typeof item.orden === "number" && item.orden > 0 ? item.orden : idx + 1,
          }))
        : [],
      informesSilencio: Boolean(acta.informesSilencio),
      plancha: {
        sinNumero: Boolean(acta.plancha?.sinNumero),
        numero: acta.plancha?.sinNumero ? "" : acta.plancha?.numero || "",
        tipoRemitente:
          acta.plancha?.tipoRemitente === "mason" || acta.plancha?.tipoRemitente === "institucion"
            ? acta.plancha.tipoRemitente
            : "",
        remitenteId: typeof acta.plancha?.remitenteId === "string" ? acta.plancha.remitenteId : "",
        contenido: typeof acta.plancha?.contenido === "string" ? acta.plancha.contenido : "",
      },
      planchas: Array.isArray(acta.planchas)
        ? acta.planchas.map((pl, idx) => ({
            id: pl.id || `plancha_${Date.now()}_${idx}`,
            orden: typeof pl.orden === "number" && pl.orden > 0 ? pl.orden : idx + 1,
            sinNumero: Boolean(pl.sinNumero),
            numero: pl.sinNumero ? "" : pl.numero || "",
            tipoRemitente:
              pl.tipoRemitente === "mason" || pl.tipoRemitente === "institucion"
                ? pl.tipoRemitente
                : "",
            remitenteId: typeof pl.remitenteId === "string" ? pl.remitenteId : "",
            remitenteNombre: typeof pl.remitenteNombre === "string" ? pl.remitenteNombre : "",
            contenido: typeof pl.contenido === "string" ? pl.contenido : "",
          }))
        : [],
      sackCirculation: {
        beneficenciaChecked: Boolean(acta.sackCirculation?.beneficenciaChecked),
        beneficenciaAmount:
          typeof acta.sackCirculation?.beneficenciaAmount === "string"
            ? acta.sackCirculation.beneficenciaAmount
            : "",
        proSackChecked: Boolean(acta.sackCirculation?.proSackChecked),
        proSackAmount:
          typeof acta.sackCirculation?.proSackAmount === "string"
            ? acta.sackCirculation.proSackAmount
            : "",
      },
    };
    const peopleByName = new Map(
      state.registered.map((p) => [normalizeKey(p.name), p.id])
    );
    state.slots = (acta.asignaciones || []).map((item) => {
      if (item.estado === "desierto") {
        return { role: item.role, personId: DESIERTO_ID };
      }
      if (item.estado === "asignado") {
        const matchedId =
          (item.personId && state.registered.some((p) => p.id === item.personId) && item.personId) ||
          peopleByName.get(normalizeKey(item.personName || "")) ||
          null;
        return { role: item.role, personId: matchedId };
      }
      return { role: item.role, personId: null };
    });
    state.cargoLabelOverrides =
      acta.cargoLabelOverrides && typeof acta.cargoLabelOverrides === "object"
        ? { ...acta.cargoLabelOverrides }
        : {};
    state.extraTenidaSlots = Array.isArray(acta.extraTenidaSlots)
      ? acta.extraTenidaSlots.map((slot) => ({
          id: slot.id || `extra_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          label: slot.label || "",
          personId: slot.personId || null,
        }))
      : [];
    state.trazadosAnteriores = Array.isArray(acta.trazadosAnteriores)
      ? acta.trazadosAnteriores.map((item) => ({
          id: item.id || `trazado_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          fecha: item.fecha || "",
          aprobacion:
            item.aprobacion === "unanimidad" || item.aprobacion === "mayoria"
              ? item.aprobacion
              : "",
        }))
      : [];
    state.bajoMallete =
      typeof acta.bajoMallete === "boolean"
        ? acta.bajoMallete
        : state.trazadosAnteriores.length === 0;
    renderAll();
    if (typeof switchViewHandler === "function") {
      switchViewHandler("acta");
    }
  }

  function renderHistoryList() {
    if (!historyList || !historyCount || !historyEmpty) return;
    const list = [...(state.historialTenidas || [])].sort((a, b) => {
      const ta = new Date(a.creadoEn || a.createdAt || 0).getTime();
      const tb = new Date(b.creadoEn || b.createdAt || 0).getTime();
      return tb - ta;
    });

    historyCount.textContent =
      list.length === 1 ? "1 acta guardada" : list.length + " actas guardadas";
    historyList.innerHTML = "";
    if (list.length === 0) {
      historyEmpty.hidden = false;
      historyList.hidden = true;
      return;
    }
    historyEmpty.hidden = true;
    historyList.hidden = false;

    list.forEach((acta) => {
      const li = document.createElement("li");
      li.className = "person-item history-item";

      const info = document.createElement("div");
      info.className = "history-info";

      const title = document.createElement("strong");
      title.textContent =
        "Asamblea N.º " + (acta.numeroAsamblea || "S/N") + " — " + (acta.tipo || "");
      info.appendChild(title);

      const meta = document.createElement("div");
      meta.className = "history-meta";
      const fechaTenida = isoToDisplayDate(acta.fecha || "");
      const creada = formatPeruDateTime(acta.creadoEn || acta.createdAt);
      const actualizada = formatPeruDateTime(acta.actualizadoEn || acta.updatedAt);
      let metaText =
        (fechaTenida ? fechaTenida + " · " : "") +
        (acta.gradoTrabajo ? acta.gradoTrabajo + " · " : "") +
        "Guardada: " +
        creada;
      if (actualizada && actualizada !== creada) {
        metaText += " · Actualizada: " + actualizada;
      }
      meta.textContent = metaText;
      info.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "history-actions";

      const viewBtn = document.createElement("button");
      viewBtn.type = "button";
      viewBtn.className = "btn-secondary btn-sm";
      viewBtn.textContent = "VER";
      viewBtn.addEventListener("click", () => openViewActaModal(acta, viewBtn));

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-secondary btn-sm";
      editBtn.textContent = "EDITAR";
      editBtn.addEventListener("click", () => {
        if (isCurrentTenidaDirty) {
          openConfirmDialog({
            title: "¿Cargar acta para editar?",
            message: "Existen cambios sin guardar en la tenida actual. Si continúas, se reemplazarán.",
            confirmLabel: "Cargar acta",
            confirmVariant: "primary",
            onConfirm: () => loadActaForEditing(acta),
          });
          return;
        }
        loadActaForEditing(acta);
      });

      const wordBtn = document.createElement("button");
      wordBtn.type = "button";
      wordBtn.className = "btn-secondary btn-sm";
      wordBtn.textContent = "GENERAR WORD";
      wordBtn.setAttribute("aria-label", "Generar Word de esta acta");
      wordBtn.addEventListener("click", async () => {
        const res = await generateWordFromSnapshot(acta);
        if (!res.ok) {
          openAlertDialog({
            title: "Error al generar Word",
            message: res.message,
            type: "error",
            buttonLabel: "Aceptar",
            returnFocusTo: wordBtn,
          });
        }
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-btn delete-btn";
      delBtn.title = "Eliminar acta";
      delBtn.setAttribute("aria-label", "Eliminar acta");
      delBtn.appendChild(createSvgIcon("trash"));
      delBtn.addEventListener("click", () => {
        openConfirmDialog({
          title: "¿Eliminar acta?",
          message: "¿Eliminar esta acta guardada? Esta acción no se puede deshacer.",
          confirmLabel: "Eliminar",
          confirmVariant: "danger",
          onConfirm: () => {
            deleteSavedActa(acta.id);
            if (editingHistoryId === acta.id) {
              editingHistoryId = null;
              isCurrentTenidaDirty = false;
            }
            renderAll();
          },
        });
      });

      actions.appendChild(viewBtn);
      actions.appendChild(editBtn);
      actions.appendChild(wordBtn);
      actions.appendChild(delBtn);

      li.appendChild(info);
      li.appendChild(actions);
      historyList.appendChild(li);
    });
  }

  function addPersonToAADistribution(personId, sourceInput) {
    if (personId === DESIERTO_ID) {
      selectDesiertoInAADistribution();
      return;
    }
    if (!state.attendanceDistribution || !Array.isArray(state.attendanceDistribution.aa)) {
      state.attendanceDistribution = { aa: [] };
    }
    if (state.attendanceDistribution.aa.includes(personId)) {
      openAlertDialog({
        title: "Persona ya añadida",
        message: "Esta persona ya se encuentra en la Col∴ de AA∴.",
        type: "error",
        buttonLabel: "Aceptar",
        returnFocusTo: sourceInput || null,
      });
      return;
    }
    isAddingAAPerson = false;
    state.attendanceDistribution.aa.push(personId);
    persistAppState();
    renderAll();
  }

  function getAvailablePeopleForAA(query = "", rowIndex = -1, currentInputValue = null) {
    const aaList = Array.isArray(state.attendanceDistribution?.aa)
      ? state.attendanceDistribution.aa
      : [];
    const currentPersonId = rowIndex >= 0 ? aaList[rowIndex] : null;
    const currentPerson = currentPersonId ? getPeople().find((p) => p.id === currentPersonId) : null;
    const inputWasModified =
      rowIndex >= 0 &&
      currentInputValue !== null &&
      normalizeSearch(currentInputValue) !== normalizeSearch(currentPerson ? currentPerson.name : "");

    const otherAAIds = new Set(aaList.filter((_, idx) => idx !== rowIndex));
    const slotOccupiedIds = new Set(
      state.slots
        .filter((s) => s && s.personId && s.personId !== DESIERTO_ID)
        .map((s) => s.personId)
    );

    return getFilteredSortedPeople(query).filter((person) => {
      if (rowIndex >= 0 && person.id === currentPersonId) {
        return inputWasModified;
      }
      if (rowIndex < 0 && aaList.includes(person.id)) {
        return false;
      }
      return (
        !otherAAIds.has(person.id) &&
        !slotOccupiedIds.has(person.id) &&
        !isPersonFixed(person.id)
      );
    });
  }

  function getAttendanceGroupMeta(groupKey) {
    return ATTENDANCE_GROUPS.find((g) => g.key === groupKey) || ATTENDANCE_GROUPS[0];
  }

  function ensureAttendanceGroupArray(groupKey) {
    if (!state.attendanceDistribution || typeof state.attendanceDistribution !== "object") {
      state.attendanceDistribution = { aa: [], cc: [], mm: [], oriente: [] };
    }
    if (!Array.isArray(state.attendanceDistribution[groupKey])) {
      state.attendanceDistribution[groupKey] = [];
    }
    return state.attendanceDistribution[groupKey];
  }

  function getUsedAttendanceIds(excludeGroupKey = null, excludeRowIndex = -1) {
    const used = new Set();
    ATTENDANCE_GROUPS.forEach(({ key }) => {
      const list = (state.attendanceDistribution && state.attendanceDistribution[key]) || [];
      list.forEach((id, idx) => {
        if (key === excludeGroupKey && idx === excludeRowIndex) return;
        if (id && id !== DESIERTO_ID) used.add(id);
      });
    });
    return used;
  }

  function getAvailablePeopleForAttendance(groupKey, query = "", rowIndex = -1, currentInputValue = null) {
    const groupList = ensureAttendanceGroupArray(groupKey);
    const currentPersonId = rowIndex >= 0 ? groupList[rowIndex] : null;
    const currentPerson = currentPersonId ? getPeople().find((p) => p.id === currentPersonId) : null;
    const inputWasModified =
      rowIndex >= 0 &&
      currentInputValue !== null &&
      normalizeSearch(currentInputValue) !== normalizeSearch(currentPerson ? currentPerson.name : "");

    const usedIds = getUsedAttendanceIds(groupKey, rowIndex);
    const slotOccupiedIds = new Set(
      state.slots
        .filter((s) => s && s.personId && s.personId !== DESIERTO_ID)
        .map((s) => s.personId)
    );

    return getFilteredSortedPeople(query).filter((person) => {
      if (rowIndex >= 0 && person.id === currentPersonId) {
        return inputWasModified;
      }
      return (
        !usedIds.has(person.id) &&
        !slotOccupiedIds.has(person.id) &&
        !isPersonFixed(person.id)
      );
    });
  }

  function selectDesiertoInAttendance(groupKey) {
    const meta = getAttendanceGroupMeta(groupKey);
    const groupList = ensureAttendanceGroupArray(groupKey);
    const hasPeople = groupList.some((id) => id && id !== DESIERTO_ID);
    if (hasPeople) {
      openConfirmDialog({
        title: "¿Marcar la sección como Desierto?",
        message: "Las personas añadidas en " + meta.ariaLabel + " serán retiradas de esta sección.",
        confirmLabel: "Marcar como Desierto",
        confirmVariant: "primary",
        onConfirm: () => {
          activeAttendanceComposer = null;
          state.attendanceDistribution[groupKey] = [DESIERTO_ID];
          persistAppState();
          renderAll();
        },
      });
      renderAll();
      return;
    }
    activeAttendanceComposer = null;
    state.attendanceDistribution[groupKey] = [DESIERTO_ID];
    persistAppState();
    renderAll();
  }

  function validateAttendanceCandidate(groupKey, personId, rowIndex, sourceInput) {
    const groupList = ensureAttendanceGroupArray(groupKey);
    const inSameGroupOtherRow = groupList.some((id, idx) => idx !== rowIndex && id === personId);
    if (inSameGroupOtherRow) {
      const meta = getAttendanceGroupMeta(groupKey);
      openAlertDialog({
        title: "Persona ya añadida",
        message: "Esta persona ya se encuentra en " + meta.ariaLabel + ".",
        type: "error",
        buttonLabel: "Aceptar",
        returnFocusTo: sourceInput || null,
      });
      return false;
    }

    const inOtherGroup = ATTENDANCE_GROUPS.some(({ key }) => {
      if (key === groupKey) return false;
      const list = (state.attendanceDistribution && state.attendanceDistribution[key]) || [];
      return list.includes(personId);
    });
    if (inOtherGroup) {
      openAlertDialog({
        title: "Persona no disponible",
        message: "Esta persona ya se encuentra asignada en otra sección de la distribución de asistentes.",
        type: "error",
        buttonLabel: "Aceptar",
        returnFocusTo: sourceInput || null,
      });
      return false;
    }

    const inSlot = state.slots.some((s) => s && s.personId === personId);
    if (inSlot || isPersonFixed(personId)) {
      openAlertDialog({
        title: "Persona no disponible",
        message: "Esta persona ya ocupa un cargo o está fijada en la plantilla maestra.",
        type: "error",
        buttonLabel: "Aceptar",
        returnFocusTo: sourceInput || null,
      });
      return false;
    }

    return true;
  }

  function replacePersonInAttendance(groupKey, rowIndex, selectedValue, sourceInput) {
    const groupList = ensureAttendanceGroupArray(groupKey);
    if (rowIndex < 0 || rowIndex >= groupList.length) return;
    if (selectedValue === DESIERTO_ID) {
      selectDesiertoInAttendance(groupKey);
      return;
    }
    const personId = typeof selectedValue === "string" ? selectedValue : selectedValue?.id;
    const validPerson = getPeople().find((p) => p.id === personId);
    if (!validPerson) {
      renderAll();
      return;
    }
    if (groupList[rowIndex] === validPerson.id) {
      if (sourceInput) sourceInput.value = validPerson.name;
      renderAll();
      return;
    }
    if (!validateAttendanceCandidate(groupKey, validPerson.id, rowIndex, sourceInput)) {
      renderAll();
      return;
    }
    groupList[rowIndex] = validPerson.id;
    persistAppState();
    renderAll();
  }

  function addPersonToAttendance(groupKey, selectedValue, sourceInput) {
    if (selectedValue === DESIERTO_ID) {
      selectDesiertoInAttendance(groupKey);
      return;
    }
    const personId = typeof selectedValue === "string" ? selectedValue : selectedValue?.id;
    const validPerson = getPeople().find((p) => p.id === personId);
    if (!validPerson) {
      renderAll();
      return;
    }
    if (!validateAttendanceCandidate(groupKey, validPerson.id, -1, sourceInput)) {
      renderAll();
      return;
    }
    const groupList = ensureAttendanceGroupArray(groupKey);
    activeAttendanceComposer = null;
    groupList.push(validPerson.id);
    persistAppState();
    renderAll();
  }

  function removePersonFromAttendance(groupKey, rowIndex) {
    const groupList = ensureAttendanceGroupArray(groupKey);
    if (rowIndex < 0 || rowIndex >= groupList.length) return;
    groupList.splice(rowIndex, 1);
    persistAppState();
    renderAll();
  }

  function submitAttendanceInput(groupKey, sourceInput, rowIndex = -1) {
    const cleanName = normalizeDisplay(sourceInput.value);
    if (!cleanName) {
      if (rowIndex >= 0) {
        renderAll();
        return;
      }
      showRegisterFeedback("Por favor, ingresa el nombre y los apellidos.", "error", true, sourceInput);
      return;
    }
    if (!VALID_NAME_REGEX.test(cleanName)) {
      showRegisterFeedback(
        "Solo se permiten letras, espacios, puntos, ∴, guiones y guiones bajos.",
        "error",
        true,
        sourceInput
      );
      return;
    }
    const key = normalizeKey(cleanName);
    if (key === "desierto") {
      selectDesiertoInAttendance(groupKey);
      return;
    }
    const existing = getPeople().find((p) => normalizeKey(p.name) === key);
    if (existing) {
      if (rowIndex >= 0) {
        replacePersonInAttendance(groupKey, rowIndex, existing.id, sourceInput);
      } else {
        addPersonToAttendance(groupKey, existing.id, sourceInput);
      }
      return;
    }
    const created = savePerson(cleanName);
    if (!created.ok) {
      showRegisterFeedback(created.message, "error", true, sourceInput);
      return;
    }
    showRegisterFeedback("Añadido: " + created.person.name, "success", false);
    if (rowIndex >= 0) {
      replacePersonInAttendance(groupKey, rowIndex, created.person.id, sourceInput);
    } else {
      addPersonToAttendance(groupKey, created.person.id, sourceInput);
    }
  }

  function renderAttendanceGroup(groupMeta, personById) {
    const { key: groupKey, label, ariaLabel, addAriaLabel } = groupMeta;
    const groupList = ensureAttendanceGroupArray(groupKey);
    const isDesierto = groupList.length > 0 && groupList[0] === DESIERTO_ID;
    const isAddingThisGroup = !isDesierto && activeAttendanceComposer === groupKey;

    const sectionEl = document.createElement("div");
    const attCfg = (state.attendanceSettings && state.attendanceSettings[groupKey]) || null;
    sectionEl.className = "attendance-group";
    sectionEl.dataset.group = groupKey;
    if (attCfg && attCfg.visible === false) {
      sectionEl.hidden = true;
    }

    const headerRow = document.createElement("div");
    headerRow.className = "aa-header-row";

    const labelEl = document.createElement("label");
    labelEl.className = "field-label";
    labelEl.setAttribute("for", "att-input-" + groupKey);
    labelEl.textContent = (attCfg && attCfg.label) ? attCfg.label : label;
    headerRow.appendChild(labelEl);

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn-secondary btn-sm btn-add-aa";
    addBtn.title = "Añadir persona";
    addBtn.setAttribute("aria-label", addAriaLabel);
    addBtn.hidden = isDesierto || isAddingThisGroup;

    const svgNS = "http://www.w3.org/2000/svg";
    const plusSvg = document.createElementNS(svgNS, "svg");
    plusSvg.setAttribute("width", "15");
    plusSvg.setAttribute("height", "15");
    plusSvg.setAttribute("viewBox", "0 0 24 24");
    plusSvg.setAttribute("fill", "none");
    plusSvg.setAttribute("stroke", "currentColor");
    plusSvg.setAttribute("stroke-width", "2.2");
    plusSvg.setAttribute("stroke-linecap", "round");
    plusSvg.setAttribute("stroke-linejoin", "round");
    plusSvg.setAttribute("aria-hidden", "true");
    ["M12 5v14", "M5 12h14"].forEach((d) => {
      const p = document.createElementNS(svgNS, "path");
      p.setAttribute("d", d);
      plusSvg.appendChild(p);
    });
    const addSpan = document.createElement("span");
    addSpan.textContent = "Añadir";
    addBtn.appendChild(plusSvg);
    addBtn.appendChild(addSpan);

    addBtn.addEventListener("click", () => {
      activeAttendanceComposer = groupKey;
      // --- ASISTENTES (Plantilla maestra: renombrar y ocultar/mostrar) ---
    const ensureAttendanceSettings = () => {
      const defaults = {
        aa: { label: "En la Col∴ de AA∴:", visible: true },
        cc: { label: "En la Col∴ de CC∴:", visible: true },
        mm: { label: "En la Col∴ de MM∴:", visible: true },
        oriente: { label: "En el Or∴:", visible: true },
      };
      if (!state.attendanceSettings || typeof state.attendanceSettings !== "object") {
        state.attendanceSettings = defaults;
      }
      ["aa", "cc", "mm", "oriente"].forEach((k) => {
        if (!state.attendanceSettings[k] || typeof state.attendanceSettings[k] !== "object") {
          state.attendanceSettings[k] = { ...defaults[k] };
        }
      });
      return state.attendanceSettings;
    };
    const asistentesConfigListEl = document.getElementById("asistentes-config-list");
    let editingAsistenteCfgKey = null;
    const renderAsistentesConfigList = () => {
      if (!asistentesConfigListEl) return;
      const cfg = ensureAttendanceSettings();
      asistentesConfigListEl.innerHTML = "";
      ["aa", "cc", "mm", "oriente"].forEach((key) => {
        const item = cfg[key];
        const li = document.createElement("li");
        li.className = "doc-type-master-item";
        li.style.display = "flex";
        li.style.alignItems = "center";
        li.style.gap = "0.5rem";
        li.style.padding = "0.4rem 0.65rem";
        li.style.opacity = item.visible === false ? "0.55" : "1";

        if (editingAsistenteCfgKey === key) {
          const inp = document.createElement("input");
          inp.type = "text";
          inp.className = "combo-input";
          inp.style.flex = "1 1 auto";
          inp.style.minWidth = "0";
          inp.style.minHeight = "34px";
          inp.style.height = "34px";
          inp.value = item.label;
          inp.addEventListener("input", () => applyCeremonialInputConversion(inp));
          attachCeremonialPasteHandler(inp, () => {});
          const commit = () => {
            const val = String(inp.value || "").trim();
            if (!val) {
              openAlertDialog({ title: "Valor requerido", message: "El nombre no puede quedar vacío." });
              return;
            }
            item.label = val;
            editingAsistenteCfgKey = null;
            persistAppState();
            renderAsistentesConfigList();
            renderAttendanceDistribution();
          };
          const cancel = () => {
            editingAsistenteCfgKey = null;
            renderAsistentesConfigList();
          };
          inp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") { ev.preventDefault(); commit(); }
            else if (ev.key === "Escape") { ev.preventDefault(); cancel(); }
          });
          const saveB = document.createElement("button");
          saveB.type = "button";
          saveB.className = "icon-btn icon-btn-sm check-btn";
          saveB.title = "Guardar";
          saveB.appendChild(createSvgIcon("check"));
          saveB.addEventListener("click", commit);
          const cancelB = document.createElement("button");
          cancelB.type = "button";
          cancelB.className = "icon-btn icon-btn-sm close-btn";
          cancelB.title = "Cancelar";
          cancelB.appendChild(createSvgIcon("close"));
          cancelB.addEventListener("click", cancel);
          li.appendChild(inp);
          li.appendChild(saveB);
          li.appendChild(cancelB);
          setTimeout(() => inp.focus(), 0);
        } else {
          const span = document.createElement("span");
          span.style.flex = "1 1 auto";
          span.style.minWidth = "0";
          span.style.fontWeight = "500";
          span.textContent = item.label;
          const editB = document.createElement("button");
          editB.type = "button";
          editB.className = "icon-btn icon-btn-sm edit-btn";
          editB.title = "Editar nombre";
          editB.appendChild(createSvgIcon("edit"));
          editB.addEventListener("click", () => {
            editingAsistenteCfgKey = key;
            renderAsistentesConfigList();
          });
          const visB = document.createElement("button");
          visB.type = "button";
          visB.className = "icon-btn icon-btn-sm";
          visB.title = item.visible === false ? "Mostrar sección" : "Ocultar sección";
          visB.setAttribute("aria-label", item.visible === false ? "Mostrar sección" : "Ocultar sección");
          visB.innerHTML = item.visible === false
            ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
          visB.addEventListener("click", () => {
            item.visible = item.visible === false;
            persistAppState();
            renderAsistentesConfigList();
            renderAttendanceDistribution();
          });
          li.appendChild(span);
          li.appendChild(editB);
          li.appendChild(visB);
        }
        asistentesConfigListEl.appendChild(li);
      });
    };
    renderAsistentesConfigList();

    renderAttendanceDistribution();
      const inp = document.getElementById("att-input-" + groupKey);
      if (inp) inp.focus();
    });

    headerRow.appendChild(addBtn);
    sectionEl.appendChild(headerRow);

    const stackEl = document.createElement("div");
    stackEl.className = "textbox-stack";

    if (isDesierto) {
      const row = document.createElement("div");
      row.className = "textbox-row is-desierto";

      const rowWrapper = document.createElement("div");
      rowWrapper.className = "combo-wrapper person-combo-wrapper";

      const rowInput = document.createElement("input");
      rowInput.type = "text";
      rowInput.className = "combo-input";
      rowInput.value = DESIERTO_LABEL;
      rowInput.setAttribute("role", "combobox");
      rowInput.setAttribute("aria-expanded", "false");
      rowInput.setAttribute("aria-autocomplete", "list");
      rowInput.setAttribute("aria-label", "Cambiar Desierto en " + ariaLabel);

      const rowToggle = document.createElement("button");
      rowToggle.type = "button";
      rowToggle.className = "combo-toggle";
      rowToggle.setAttribute("aria-label", "Abrir menú para reemplazar Desierto en " + ariaLabel);
      rowToggle.appendChild(createChevronSvg());

      const rowListbox = document.createElement("ul");
      const rowListboxId = "att-listbox-" + groupKey + "-0";
      rowListbox.id = rowListboxId;
      rowListbox.className = "combo-listbox";
      rowListbox.setAttribute("role", "listbox");
      rowListbox.hidden = true;
      rowInput.setAttribute("aria-controls", rowListboxId);

      rowWrapper.appendChild(rowInput);
      rowWrapper.appendChild(rowToggle);
      rowWrapper.appendChild(rowListbox);

      const rowComboCtrl = createComboController({
        wrapper: rowWrapper,
        inputEl: rowInput,
        toggleEl: rowToggle,
        listboxEl: rowListbox,
        allowNewEntry: true,
        includeDesierto: false,
        getInitialDisplay: () => DESIERTO_LABEL,
        getPeopleList: (query) => getAvailablePeopleForAttendance(groupKey, query),
        getEmptyMessage: (query) => {
          if (getPeople().length === 0) return "No hay personas registradas.";
          if (!query || !query.trim()) return "No hay personas disponibles.";
          return "No se encontraron personas disponibles.";
        },
        onSelect: (newPersonId) => {
          replacePersonInAttendance(groupKey, 0, newPersonId, rowInput);
        },
      });
      s1ComboControllers.push(rowComboCtrl);

      let isSelectingOption = false;
      rowListbox.addEventListener("pointerdown", () => {
        isSelectingOption = true;
      });
      rowInput.addEventListener("blur", () => {
        setTimeout(() => {
          if (isSelectingOption) {
            isSelectingOption = false;
            return;
          }
          if (rowInput.isConnected) {
            rowInput.value = DESIERTO_LABEL;
          }
        }, 120);
      });
      rowInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.defaultPrevented) {
          e.preventDefault();
          rowComboCtrl.close();
          submitAttendanceInput(groupKey, rowInput, 0);
        } else if (e.key === "Tab" && !e.shiftKey) {
          const current = normalizeDisplay(rowInput.value);
          if (current === "") {
            rowComboCtrl.close();
            rowInput.value = DESIERTO_LABEL;
          } else if (current !== DESIERTO_LABEL) {
            e.preventDefault();
            rowComboCtrl.close();
            submitAttendanceInput(groupKey, rowInput, 0);
          }
        }
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "icon-btn delete-btn";
      removeBtn.title = "Quitar Desierto de " + ariaLabel;
      removeBtn.setAttribute("aria-label", "Quitar Desierto de " + ariaLabel);
      removeBtn.appendChild(createSvgIcon("trash"));
      removeBtn.addEventListener("click", () => {
        removePersonFromAttendance(groupKey, 0);
      });

      row.appendChild(rowWrapper);
      row.appendChild(removeBtn);
      stackEl.appendChild(row);
    } else {
      groupList.forEach((personId, rowIndex) => {
        const person = personById.get(personId);
        if (!person) return;

        const row = document.createElement("div");
        row.className = "textbox-row";

        const rowWrapper = document.createElement("div");
        rowWrapper.className = "combo-wrapper person-combo-wrapper";

        const rowInput = document.createElement("input");
        rowInput.type = "text";
        rowInput.className = "combo-input";
        rowInput.value = person.name;
        rowInput.setAttribute("role", "combobox");
        rowInput.setAttribute("aria-expanded", "false");
        rowInput.setAttribute("aria-autocomplete", "list");
        rowInput.setAttribute(
          "aria-label",
          "Cambiar persona " + (rowIndex + 1) + " de " + ariaLabel
        );

        const rowToggle = document.createElement("button");
        rowToggle.type = "button";
        rowToggle.className = "combo-toggle";
        rowToggle.setAttribute("aria-label", "Abrir menú para cambiar a " + person.name + " en " + ariaLabel);
        rowToggle.appendChild(createChevronSvg());

        const rowListbox = document.createElement("ul");
        const rowListboxId = "att-listbox-" + groupKey + "-" + rowIndex;
        rowListbox.id = rowListboxId;
        rowListbox.className = "combo-listbox";
        rowListbox.setAttribute("role", "listbox");
        rowListbox.hidden = true;
        rowInput.setAttribute("aria-controls", rowListboxId);

        rowWrapper.appendChild(rowInput);
        rowWrapper.appendChild(rowToggle);
        rowWrapper.appendChild(rowListbox);

        const rowComboCtrl = createComboController({
          wrapper: rowWrapper,
          inputEl: rowInput,
          toggleEl: rowToggle,
          listboxEl: rowListbox,
          allowNewEntry: true,
          includeDesierto: true,
          getInitialDisplay: () => person.name,
          getPeopleList: (query) => getAvailablePeopleForAttendance(groupKey, query, rowIndex, rowInput.value),
          getEmptyMessage: (query) => {
            if (getPeople().length === 0) return "No hay personas registradas.";
            if (!query || !query.trim()) return "No hay personas disponibles.";
            return "No se encontraron personas disponibles.";
          },
          onSelect: (newPersonId) => {
            replacePersonInAttendance(groupKey, rowIndex, newPersonId, rowInput);
          },
        });
        s1ComboControllers.push(rowComboCtrl);

        rowInput.addEventListener("input", () => {
          applyCeremonialInputConversion(rowInput);
          const checkVal = rowInput.value.replace(/:$/, "");
          if (checkVal && INVALID_CHAR_REGEX.test(checkVal)) {
            rowInput.classList.add("is-error");
            rowInput.setAttribute("aria-invalid", "true");
            return;
          }
          rowInput.classList.remove("is-error", "shake");
          rowInput.removeAttribute("aria-invalid");
          delete rowInput.dataset.errorNotified;
        });

        let isSelectingOption = false;
        rowListbox.addEventListener("pointerdown", () => {
          isSelectingOption = true;
        });

        rowInput.addEventListener("blur", () => {
          setTimeout(() => {
            if (isSelectingOption) {
              isSelectingOption = false;
              return;
            }
            if (rowInput.isConnected) {
              rowInput.value = person.name;
            }
          }, 120);
        });

        rowInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.defaultPrevented) {
            e.preventDefault();
            rowComboCtrl.close();
            submitAttendanceInput(groupKey, rowInput, rowIndex);
          } else if (e.key === "Tab" && !e.shiftKey) {
            const current = normalizeDisplay(rowInput.value);
            if (current === "") {
              rowComboCtrl.close();
              rowInput.value = person.name;
            } else if (current !== person.name) {
              e.preventDefault();
              rowComboCtrl.close();
              submitAttendanceInput(groupKey, rowInput, rowIndex);
            }
          }
        });

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "icon-btn delete-btn";
        removeBtn.title = "Quitar de " + ariaLabel;
        removeBtn.setAttribute("aria-label", "Quitar a " + person.name + " de " + ariaLabel);
        removeBtn.appendChild(createSvgIcon("trash"));
        removeBtn.addEventListener("click", () => {
          removePersonFromAttendance(groupKey, rowIndex);
        });

        row.appendChild(rowWrapper);
        row.appendChild(removeBtn);
        stackEl.appendChild(row);
      });

      if (groupList.length === 0 && !isAddingThisGroup) {
        const emptyDiv = document.createElement("div");
        emptyDiv.className = "empty-state";
        emptyDiv.textContent = "No hay personas añadidas.";
        stackEl.appendChild(emptyDiv);
      }

      if (isAddingThisGroup) {
        const wrapper = document.createElement("div");
        wrapper.className = "combo-wrapper person-combo-wrapper";

        const inputEl = document.createElement("input");
        inputEl.type = "text";
        inputEl.id = "att-input-" + groupKey;
        inputEl.className = "combo-input";
        inputEl.placeholder = "Escribe o selecciona una persona...";
        inputEl.setAttribute("role", "combobox");
        inputEl.setAttribute("aria-expanded", "false");
        inputEl.setAttribute("aria-autocomplete", "list");
        inputEl.setAttribute("aria-label", "Agregar persona en " + ariaLabel);

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "combo-toggle";
        toggleBtn.setAttribute("aria-label", "Abrir menú desplegable de personas para " + ariaLabel);
        toggleBtn.appendChild(createChevronSvg());

        const listbox = document.createElement("ul");
        listbox.id = "att-listbox-" + groupKey + "-new";
        listbox.className = "combo-listbox";
        listbox.setAttribute("role", "listbox");
        listbox.hidden = true;
        inputEl.setAttribute("aria-controls", listbox.id);

        wrapper.appendChild(inputEl);
        wrapper.appendChild(toggleBtn);
        wrapper.appendChild(listbox);

        const comboCtrl = createComboController({
          wrapper,
          inputEl,
          toggleEl: toggleBtn,
          listboxEl: listbox,
          allowNewEntry: true,
          includeDesierto: true,
          getPeopleList: (query) => getAvailablePeopleForAttendance(groupKey, query, -1),
          getEmptyMessage: (query) => {
            if (getPeople().length === 0) return "No hay personas registradas.";
            if (!query || !query.trim()) return "No hay personas disponibles.";
            return "No se encontraron personas disponibles.";
          },
          onSelect: (personId) => {
            addPersonToAttendance(groupKey, personId, inputEl);
          },
        });
        s1ComboControllers.push(comboCtrl);

        inputEl.addEventListener("input", () => {
          applyCeremonialInputConversion(inputEl);
          const checkVal = inputEl.value.replace(/:$/, "");
          if (checkVal && INVALID_CHAR_REGEX.test(checkVal)) {
            inputEl.classList.add("is-error");
            inputEl.setAttribute("aria-invalid", "true");
            return;
          }
          inputEl.classList.remove("is-error", "shake");
          inputEl.removeAttribute("aria-invalid");
          delete inputEl.dataset.errorNotified;
        });

        let isSelectingNewOption = false;
        listbox.addEventListener("pointerdown", () => {
          isSelectingNewOption = true;
        });

        const cancelAdd = () => {
          if (activeAttendanceComposer !== groupKey) return;
          activeAttendanceComposer = null;
          // --- ASISTENTES (Plantilla maestra: renombrar y ocultar/mostrar) ---
    const ensureAttendanceSettings = () => {
      const defaults = {
        aa: { label: "En la Col∴ de AA∴:", visible: true },
        cc: { label: "En la Col∴ de CC∴:", visible: true },
        mm: { label: "En la Col∴ de MM∴:", visible: true },
        oriente: { label: "En el Or∴:", visible: true },
      };
      if (!state.attendanceSettings || typeof state.attendanceSettings !== "object") {
        state.attendanceSettings = defaults;
      }
      ["aa", "cc", "mm", "oriente"].forEach((k) => {
        if (!state.attendanceSettings[k] || typeof state.attendanceSettings[k] !== "object") {
          state.attendanceSettings[k] = { ...defaults[k] };
        }
      });
      return state.attendanceSettings;
    };
    const asistentesConfigListEl = document.getElementById("asistentes-config-list");
    let editingAsistenteCfgKey = null;
    const renderAsistentesConfigList = () => {
      if (!asistentesConfigListEl) return;
      const cfg = ensureAttendanceSettings();
      asistentesConfigListEl.innerHTML = "";
      ["aa", "cc", "mm", "oriente"].forEach((key) => {
        const item = cfg[key];
        const li = document.createElement("li");
        li.className = "doc-type-master-item";
        li.style.display = "flex";
        li.style.alignItems = "center";
        li.style.gap = "0.5rem";
        li.style.padding = "0.4rem 0.65rem";
        li.style.opacity = item.visible === false ? "0.55" : "1";

        if (editingAsistenteCfgKey === key) {
          const inp = document.createElement("input");
          inp.type = "text";
          inp.className = "combo-input";
          inp.style.flex = "1 1 auto";
          inp.style.minWidth = "0";
          inp.style.minHeight = "34px";
          inp.style.height = "34px";
          inp.value = item.label;
          inp.addEventListener("input", () => applyCeremonialInputConversion(inp));
          attachCeremonialPasteHandler(inp, () => {});
          const commit = () => {
            const val = String(inp.value || "").trim();
            if (!val) {
              openAlertDialog({ title: "Valor requerido", message: "El nombre no puede quedar vacío." });
              return;
            }
            item.label = val;
            editingAsistenteCfgKey = null;
            persistAppState();
            renderAsistentesConfigList();
            renderAttendanceDistribution();
          };
          const cancel = () => {
            editingAsistenteCfgKey = null;
            renderAsistentesConfigList();
          };
          inp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") { ev.preventDefault(); commit(); }
            else if (ev.key === "Escape") { ev.preventDefault(); cancel(); }
          });
          const saveB = document.createElement("button");
          saveB.type = "button";
          saveB.className = "icon-btn icon-btn-sm check-btn";
          saveB.title = "Guardar";
          saveB.appendChild(createSvgIcon("check"));
          saveB.addEventListener("click", commit);
          const cancelB = document.createElement("button");
          cancelB.type = "button";
          cancelB.className = "icon-btn icon-btn-sm close-btn";
          cancelB.title = "Cancelar";
          cancelB.appendChild(createSvgIcon("close"));
          cancelB.addEventListener("click", cancel);
          li.appendChild(inp);
          li.appendChild(saveB);
          li.appendChild(cancelB);
          setTimeout(() => inp.focus(), 0);
        } else {
          const span = document.createElement("span");
          span.style.flex = "1 1 auto";
          span.style.minWidth = "0";
          span.style.fontWeight = "500";
          span.textContent = item.label;
          const editB = document.createElement("button");
          editB.type = "button";
          editB.className = "icon-btn icon-btn-sm edit-btn";
          editB.title = "Editar nombre";
          editB.appendChild(createSvgIcon("edit"));
          editB.addEventListener("click", () => {
            editingAsistenteCfgKey = key;
            renderAsistentesConfigList();
          });
          const visB = document.createElement("button");
          visB.type = "button";
          visB.className = "icon-btn icon-btn-sm";
          visB.title = item.visible === false ? "Mostrar sección" : "Ocultar sección";
          visB.setAttribute("aria-label", item.visible === false ? "Mostrar sección" : "Ocultar sección");
          visB.innerHTML = item.visible === false
            ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
          visB.addEventListener("click", () => {
            item.visible = item.visible === false;
            persistAppState();
            renderAsistentesConfigList();
            renderAttendanceDistribution();
          });
          li.appendChild(span);
          li.appendChild(editB);
          li.appendChild(visB);
        }
        asistentesConfigListEl.appendChild(li);
      });
    };
    renderAsistentesConfigList();

    renderAttendanceDistribution();
          const nextAddBtn = attendanceGroupsContainer.querySelector(
            '.attendance-group[data-group="' + groupKey + '"] .btn-add-aa'
          );
          if (nextAddBtn && !nextAddBtn.hidden) {
            nextAddBtn.focus();
          }
        };

        const addRow = document.createElement("div");
        addRow.className = "textbox-row";
        addRow.appendChild(wrapper);

        addRow.addEventListener("focusout", () => {
          setTimeout(() => {
            if (isSelectingNewOption) {
              isSelectingNewOption = false;
              return;
            }
            if (addRow.contains(document.activeElement)) {
              return;
            }
            if (inputEl.isConnected && activeAttendanceComposer === groupKey) {
              cancelAdd();
            }
          }, 0);
        });

        inputEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.defaultPrevented) {
            e.preventDefault();
            comboCtrl.close();
            if (normalizeDisplay(inputEl.value) === "") {
              cancelAdd();
            } else {
              submitAttendanceInput(groupKey, inputEl);
            }
          } else if (e.key === "Tab" && !e.shiftKey) {
            comboCtrl.close();
            if (normalizeDisplay(inputEl.value) === "") {
              cancelAdd();
            } else {
              e.preventDefault();
              submitAttendanceInput(groupKey, inputEl);
            }
          } else if (e.key === "Escape") {
            e.preventDefault();
            comboCtrl.close();
            cancelAdd();
          }
        });

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "icon-btn cancel-btn";
        cancelBtn.title = "Cancelar";
        cancelBtn.setAttribute("aria-label", "Cancelar nueva persona en " + ariaLabel);
        cancelBtn.appendChild(createSvgIcon("close"));
        cancelBtn.addEventListener("click", cancelAdd);

        addRow.appendChild(cancelBtn);
        stackEl.appendChild(addRow);
      }
    }

    sectionEl.appendChild(stackEl);
    return sectionEl;
  }

  function renderAttendanceDistribution() {
    if (!attendanceGroupsContainer) return;
    attendanceGroupsContainer.innerHTML = "";
    const personById = new Map(getPeople().map((p) => [p.id, p]));
    ATTENDANCE_GROUPS.forEach((groupMeta) => {
      attendanceGroupsContainer.appendChild(renderAttendanceGroup(groupMeta, personById));
    });
  }

  function validateTrazadosAnteriores() {
    const list = Array.isArray(state.trazadosAnteriores) ? state.trazadosAnteriores : [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item.fecha || !/^\d{4}-\d{2}-\d{2}$/.test(item.fecha)) {
        if (typeof switchViewHandler === "function") {
          switchViewHandler("acta");
        }
        const focusTarget = document.getElementById(`trazado-fecha-${item.id}`);
        openAlertDialog({
          title: "Trazado incompleto",
          message: "Completa la fecha del trazado anterior.",
        });
        if (focusTarget) setTimeout(() => focusTarget.focus(), 0);
        return false;
      }
      if (item.aprobacion !== "unanimidad" && item.aprobacion !== "mayoria") {
        if (typeof switchViewHandler === "function") {
          switchViewHandler("acta");
        }
        const focusTarget = document.getElementById(`trazado-unanimidad-${item.id}`);
        openAlertDialog({
          title: "Trazado incompleto",
          message: "Selecciona si el trazado fue aprobado por Unanimidad o Mayoría.",
        });
        if (focusTarget) setTimeout(() => focusTarget.focus(), 0);
        return false;
      }
    }
    return true;
  }

  function syncTrazadosAddButtonState() {
    const trazados = Array.isArray(state.trazadosAnteriores)
      ? state.trazadosAnteriores
      : [];
    const hasActas = trazados.length > 0;
    const maxActasReached = trazados.length >= MAX_TRAZADOS_ANTERIORES;
    const bajoMalleteActivo = state.bajoMallete === true;

    if (btnAddTrazado) {
      btnAddTrazado.disabled = bajoMalleteActivo || maxActasReached;
      btnAddTrazado.classList.toggle("is-active", hasActas);
    }
    if (bajoMalleteControl) {
      bajoMalleteControl.classList.toggle("is-disabled", hasActas);
    }
    if (toggleBajoMalleteEl) {
      toggleBajoMalleteEl.checked = bajoMalleteActivo;
      toggleBajoMalleteEl.disabled = hasActas;
    }
    if (trazadosLimitNote) {
      trazadosLimitNote.hidden = !maxActasReached;
    }
  }

  function renderTrazadosAnteriores(focusId = null) {
    if (!trazadosList) return;
    trazadosList.innerHTML = "";
    const list = Array.isArray(state.trazadosAnteriores) ? state.trazadosAnteriores : [];
    trazadosList.hidden = list.length === 0;
    syncTrazadosAddButtonState();

    list.forEach((item, index) => {
      const rowNum = index + 1;
      const row = document.createElement("div");
      row.className = "trazado-row";
      row.dataset.trazadoId = item.id;

      const dateGroup = document.createElement("div");
      dateGroup.className = "trazado-field-group trazado-date-group";

      const dateLabel = document.createElement("label");
      dateLabel.className = "trazado-field-label";
      dateLabel.htmlFor = `trazado-fecha-${item.id}`;
      dateLabel.textContent = "FECHA";

      const dateWrap = document.createElement("div");
      dateWrap.className = "date-input-wrapper";

      const dateInput = document.createElement("input");
      dateInput.type = "text";
      dateInput.id = `trazado-fecha-${item.id}`;
      dateInput.className = "combo-input";
      dateInput.inputMode = "numeric";
      dateInput.maxLength = 10;
      dateInput.placeholder = "dd/mm/aaaa";
      dateInput.autocomplete = "off";
      dateInput.setAttribute("aria-label", `Fecha del trazado anterior ${rowNum}`);
      dateInput.value = item.fecha ? isoToDisplayDate(item.fecha) : "";

      const pickerInput = document.createElement("input");
      pickerInput.type = "date";
      pickerInput.id = `trazado-fecha-picker-${item.id}`;
      pickerInput.className = "sr-only-date-input";
      pickerInput.min = "1000-01-01";
      pickerInput.max = "9999-12-31";
      pickerInput.tabIndex = -1;
      pickerInput.setAttribute("aria-hidden", "true");
      pickerInput.value = item.fecha || "";

      const calBtn = document.createElement("button");
      calBtn.type = "button";
      calBtn.className = "combo-toggle date-picker-btn";
      calBtn.title = "Seleccionar fecha del trazado";
      calBtn.setAttribute("aria-label", `Seleccionar fecha del trazado anterior ${rowNum}`);
      calBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`;

      calBtn.addEventListener("click", () => {
        if (typeof pickerInput.showPicker === "function") {
          try {
            pickerInput.showPicker();
            return;
          } catch (_) {}
        }
        pickerInput.focus();
        pickerInput.click();
      });

      pickerInput.addEventListener("change", () => {
        const val = pickerInput.value;
        if (val && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
          const res = updateTrazadoAnterior(item.id, { fecha: val });
          if (res.ok) {
            dateInput.value = isoToDisplayDate(val);
            isCurrentTenidaDirty = true;
          }
        }
      });

      dateInput.addEventListener("input", () => {
        const prevPos = dateInput.selectionStart ?? dateInput.value.length;
        const digitsBefore = dateInput.value.slice(0, prevPos).replace(/\D/g, "").length;
        const formatted = formatDateDigits(dateInput.value);
        if (dateInput.value !== formatted) {
          dateInput.value = formatted;
          let nextPos = 0;
          let seen = 0;
          while (nextPos < formatted.length && seen < digitsBefore) {
            if (/\d/.test(formatted[nextPos])) seen++;
            nextPos++;
          }
          if (formatted[nextPos] === "/" && digitsBefore > 0 && seen === digitsBefore) {
            nextPos++;
          }
          dateInput.setSelectionRange(nextPos, nextPos);
        }
        if (formatted.length === 10) {
          const iso = parseDisplayDateToIso(formatted);
          if (iso) {
            const res = updateTrazadoAnterior(item.id, { fecha: iso });
            if (res.ok) {
              pickerInput.value = iso;
              isCurrentTenidaDirty = true;
            }
          }
        } else if (formatted === "") {
          const res = updateTrazadoAnterior(item.id, { fecha: "" });
          if (res.ok) {
            pickerInput.value = "";
            isCurrentTenidaDirty = true;
          }
        }
      });

      const commitTrazadoDate = () => {
        const raw = dateInput.value.trim();
        if (!raw) {
          const res = updateTrazadoAnterior(item.id, { fecha: "" });
          if (res.ok) {
            pickerInput.value = "";
            isCurrentTenidaDirty = true;
          }
          return;
        }
        const iso = parseDisplayDateToIso(raw);
        if (!iso) {
          openAlertDialog({
            title: "Fecha inválida",
            message: "Ingresa una fecha válida en formato dd/mm/aaaa (ejemplo: 20/10/2026).",
          });
          if (dateInput) setTimeout(() => dateInput.focus(), 0);
          return;
        }
        const res = updateTrazadoAnterior(item.id, { fecha: iso });
        if (res.ok) {
          pickerInput.value = iso;
          dateInput.value = isoToDisplayDate(iso);
          isCurrentTenidaDirty = true;
        } else {
          openAlertDialog({
            title: "No se pudo actualizar el trazado",
            message: res.message || "Error al guardar la fecha.",
          });
          if (dateInput) setTimeout(() => dateInput.focus(), 0);
        }
      };

      dateInput.addEventListener("blur", commitTrazadoDate);
      dateInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitTrazadoDate();
        }
      });

      dateWrap.appendChild(dateInput);
      dateWrap.appendChild(calBtn);
      dateWrap.appendChild(pickerInput);
      dateGroup.appendChild(dateLabel);
      dateGroup.appendChild(dateWrap);

      const aprobadoGroup = document.createElement("fieldset");
      aprobadoGroup.className = "trazado-field-group trazado-aprobado-group";

      const legend = document.createElement("legend");
      legend.className = "trazado-field-label";
      legend.textContent = "APROBACIÓN";
      aprobadoGroup.appendChild(legend);

      const radioOptions = document.createElement("div");
      radioOptions.className = "trazado-radio-options";

      const radioName = `aprobacion-${item.id}`;

      const makeRadio = (value, labelText, idPrefix, ariaLabel) => {
        const label = document.createElement("label");
        label.className = "trazado-radio-label";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.id = `${idPrefix}-${item.id}`;
        radio.name = radioName;
        radio.value = value;
        radio.checked = item.aprobacion === value;
        radio.setAttribute("aria-label", ariaLabel);

        radio.addEventListener("change", () => {
          if (radio.checked) {
            const res = updateTrazadoAnterior(item.id, { aprobacion: value });
            if (res.ok) {
              isCurrentTenidaDirty = true;
              syncTrazadosAddButtonState();
            } else {
              openAlertDialog({
                title: "No se pudo actualizar el trazado",
                message: res.message || "Error al guardar la aprobación.",
              });
              if (radio) setTimeout(() => radio.focus(), 0);
            }
          }
        });

        const span = document.createElement("span");
        span.textContent = labelText;

        label.appendChild(radio);
        label.appendChild(span);
        return label;
      };

      radioOptions.appendChild(
        makeRadio(
          "unanimidad",
          "Unanimidad",
          "trazado-unanimidad",
          `Aprobado por Unanimidad en trazado ${rowNum}`
        )
      );
      radioOptions.appendChild(
        makeRadio(
          "mayoria",
          "Mayoría",
          "trazado-mayoria",
          `Aprobado por Mayoría en trazado ${rowNum}`
        )
      );
      aprobadoGroup.appendChild(radioOptions);

      row.appendChild(dateGroup);
      row.appendChild(aprobadoGroup);

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "icon-btn delete-btn trazado-delete-btn";
      deleteBtn.setAttribute("aria-label", "Eliminar acta anterior");
      deleteBtn.title = "Eliminar acta anterior";
      deleteBtn.appendChild(createSvgIcon("trash"));

      deleteBtn.addEventListener("click", () => {
        const hasData = Boolean(item.fecha || item.aprobacion);
        const doDelete = () => {
          const res = deleteTrazadoAnterior(item.id);
          if (res.ok) {
            isCurrentTenidaDirty = true;
            renderTrazadosAnteriores();
          } else {
            openAlertDialog({
              title: "No se pudo eliminar el trazado",
              message: res.message || "Error al eliminar el trazado.",
            });
            if (deleteBtn) setTimeout(() => deleteBtn.focus(), 0);
          }
        };
        if (!hasData) {
          doDelete();
          return;
        }
        openConfirmDialog({
          title: "¿Eliminar este trazado?",
          message: "Se eliminarán la fecha y la aprobación registradas en esta fila.",
          confirmLabel: "Eliminar",
          confirmVariant: "danger",
          onConfirm: doDelete,
        });
      });

      row.appendChild(deleteBtn);
      trazadosList.appendChild(row);
    });

    if (focusId) {
      const target = document.getElementById(`trazado-fecha-${focusId}`);
      if (target) target.focus();
    }
  }

  if (toggleBajoMalleteEl) {
    toggleBajoMalleteEl.addEventListener("change", () => {
      const res = setBajoMallete(toggleBajoMalleteEl.checked);
      if (res.ok) {
        isCurrentTenidaDirty = true;
      }
      syncTrazadosAddButtonState();
    });
  }

  if (btnAddTrazado) {
    btnAddTrazado.addEventListener("click", () => {
      const result = addTrazadoAnterior();
      if (!result.ok) {
        openAlertDialog({
          title: "No se pudo añadir el trazado",
          message: result.message || "Error al añadir el trazado.",
        });
        if (btnAddTrazado) setTimeout(() => btnAddTrazado.focus(), 0);
        return;
      }
      isCurrentTenidaDirty = true;
      renderTrazadosAnteriores(result.trazado.id);
    });
  }

  if (proTemporeInput) {
    const syncProTemporeBadgesLive = () => {
      const nextLabel = getProTemporeLabel();
      document.querySelectorAll(".slot-condition.is-pt").forEach((el) => {
        el.textContent = nextLabel;
      });
    };
    proTemporeInput.addEventListener("input", () => {
      applyCeremonialInputConversion(proTemporeInput);
      updateProTemporeText(proTemporeInput.value);
      syncProTemporeBadgesLive();
    });
    proTemporeInput.addEventListener("paste", (e) => {
      const pasted = e.clipboardData ? e.clipboardData.getData("text/plain") : "";
      if (!pasted) return;
      const converted = convertCeremonialSymbols(pasted);
      if (converted === pasted) return;
      e.preventDefault();
      const start =
        typeof proTemporeInput.selectionStart === "number"
          ? proTemporeInput.selectionStart
          : proTemporeInput.value.length;
      const end =
        typeof proTemporeInput.selectionEnd === "number"
          ? proTemporeInput.selectionEnd
          : start;
      const val = proTemporeInput.value;
      proTemporeInput.value = val.slice(0, start) + converted + val.slice(end);
      const nextPos = start + converted.length;
      proTemporeInput.setSelectionRange(nextPos, nextPos);
      updateProTemporeText(proTemporeInput.value);
      syncProTemporeBadgesLive();
    });
  }

  function sanitizeMonetaryInput(raw) {
    const cleaned = String(raw || "").replace(/[^0-9.]/g, "");
    const parts = cleaned.split(".");
    if (parts.length === 1) return parts[0];
    return parts[0] + "." + parts.slice(1).join("").slice(0, 2);
  }

  function renderSackCirculation() {
    if (sackCirculationTitleEl) {
      sackCirculationTitleEl.textContent = getSackCirculationTitle();
    }
    if (sackProLabelTextEl) {
      sackProLabelTextEl.textContent = getProSackLabel();
    }
    if (sackCirculationTitleInput && document.activeElement !== sackCirculationTitleInput) {
      sackCirculationTitleInput.value = state.sackCirculationTitle ?? "CIRCULACIÓN DE LOS SACOS";
    }
    if (proSackLabelInput && document.activeElement !== proSackLabelInput) {
      proSackLabelInput.value = state.proSackLabel ?? "Logia";
    }
    const sc = state.tenida?.sackCirculation || {
      beneficenciaChecked: false,
      beneficenciaAmount: "",
      proSackChecked: false,
      proSackAmount: "",
    };
    if (sackBeneficenciaCheck) {
      sackBeneficenciaCheck.checked = Boolean(sc.beneficenciaChecked);
    }
    if (sackBeneficenciaAmount) {
      sackBeneficenciaAmount.disabled = !sc.beneficenciaChecked;
      if (document.activeElement !== sackBeneficenciaAmount) {
        sackBeneficenciaAmount.value = sc.beneficenciaChecked ? sc.beneficenciaAmount || "" : "";
      }
    }
    if (sackProCheck) {
      sackProCheck.checked = Boolean(sc.proSackChecked);
    }
    if (sackProAmount) {
      sackProAmount.disabled = !sc.proSackChecked;
      if (document.activeElement !== sackProAmount) {
        sackProAmount.value = sc.proSackChecked ? sc.proSackAmount || "" : "";
      }
    }
  }

  const attachCeremonialPasteHandler = (inputEl, onUpdate) => {
    inputEl.addEventListener("paste", (e) => {
      const pasted = e.clipboardData ? e.clipboardData.getData("text/plain") : "";
      if (!pasted) return;
      const converted = convertCeremonialSymbols(pasted);
      if (converted === pasted) return;
      e.preventDefault();
      const start =
        typeof inputEl.selectionStart === "number"
          ? inputEl.selectionStart
          : inputEl.value.length;
      const end =
        typeof inputEl.selectionEnd === "number"
          ? inputEl.selectionEnd
          : start;
      const val = inputEl.value;
      inputEl.value = val.slice(0, start) + converted + val.slice(end);
      const nextPos = start + converted.length;
      inputEl.setSelectionRange(nextPos, nextPos);
      onUpdate();
    });
  };

  function formatMonetaryAmount(raw) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) return "";
    if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) return null;
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num < 0) return null;
    return num.toFixed(2);
  }

  const attachSackEnterCommit = (inputEl, syncFn) => {
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        applyCeremonialInputConversion(inputEl);
        syncFn();
        inputEl.blur();
      }
    });
  };

  if (sackCirculationTitleInput) {
    const syncTitle = () => {
      updateSackCirculationTitle(sackCirculationTitleInput.value);
      if (sackCirculationTitleEl) {
        sackCirculationTitleEl.textContent = getSackCirculationTitle();
      }
    };
    sackCirculationTitleInput.addEventListener("input", () => {
      applyCeremonialInputConversion(sackCirculationTitleInput);
      syncTitle();
    });
    attachCeremonialPasteHandler(sackCirculationTitleInput, syncTitle);
    attachSackEnterCommit(sackCirculationTitleInput, syncTitle);
  }

  if (proSackLabelInput) {
    const syncProSackLabel = () => {
      updateProSackLabel(proSackLabelInput.value);
      if (sackProLabelTextEl) {
        sackProLabelTextEl.textContent = getProSackLabel();
      }
    };
    proSackLabelInput.addEventListener("input", () => {
      applyCeremonialInputConversion(proSackLabelInput);
      syncProSackLabel();
    });
    attachCeremonialPasteHandler(proSackLabelInput, syncProSackLabel);
    attachSackEnterCommit(proSackLabelInput, syncProSackLabel);
  }

  if (sackBeneficenciaCheck) {
    sackBeneficenciaCheck.addEventListener("change", () => {
      const checked = sackBeneficenciaCheck.checked;
      updateSackCirculation({ beneficenciaChecked: checked });
      isCurrentTenidaDirty = true;
      renderSackCirculation();
      if (checked && sackBeneficenciaAmount) {
        sackBeneficenciaAmount.focus();
      }
    });
  }

  const attachMonetaryCommitHandlers = (inputEl, fieldKey) => {
    const commitAmount = () => {
      const formatted = formatMonetaryAmount(inputEl.value);
      if (formatted === null) {
        inputEl.setAttribute("aria-invalid", "true");
        return false;
      }
      inputEl.removeAttribute("aria-invalid");
      if (inputEl.value !== formatted) {
        inputEl.value = formatted;
      }
      const currentVal = state.tenida?.sackCirculation?.[fieldKey] || "";
      if (currentVal !== formatted) {
        updateSackCirculation({ [fieldKey]: formatted });
        isCurrentTenidaDirty = true;
      }
      return true;
    };
    inputEl.addEventListener("blur", () => {
      commitAmount();
    });
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (commitAmount()) {
          inputEl.blur();
        }
      }
    });
  };

  if (sackBeneficenciaAmount) {
    sackBeneficenciaAmount.addEventListener("input", () => {
      const sanitized = sanitizeMonetaryInput(sackBeneficenciaAmount.value);
      if (sackBeneficenciaAmount.value !== sanitized) {
        sackBeneficenciaAmount.value = sanitized;
      }
      sackBeneficenciaAmount.removeAttribute("aria-invalid");
      updateSackCirculation({ beneficenciaAmount: sanitized });
      isCurrentTenidaDirty = true;
    });
    attachMonetaryCommitHandlers(sackBeneficenciaAmount, "beneficenciaAmount");
  }

  if (sackProCheck) {
    sackProCheck.addEventListener("change", () => {
      const checked = sackProCheck.checked;
      updateSackCirculation({ proSackChecked: checked });
      isCurrentTenidaDirty = true;
      renderSackCirculation();
      if (checked && sackProAmount) {
        sackProAmount.focus();
      }
    });
  }

  if (sackProAmount) {
    sackProAmount.addEventListener("input", () => {
      const sanitized = sanitizeMonetaryInput(sackProAmount.value);
      if (sackProAmount.value !== sanitized) {
        sackProAmount.value = sanitized;
      }
      sackProAmount.removeAttribute("aria-invalid");
      updateSackCirculation({ proSackAmount: sanitized });
      isCurrentTenidaDirty = true;
    });
    attachMonetaryCommitHandlers(sackProAmount, "proSackAmount");
  }

  if (Array.isArray(conclusionRadios)) {
    conclusionRadios.forEach((radio) => {
      radio.addEventListener("change", () => {
        if (radio.checked) {
          updateConclusion(radio.value);
          isCurrentTenidaDirty = true;
        }
      });
    });
  }

  function renderConclusion() {
    if (!Array.isArray(conclusionRadios)) return;
    const val = state.tenida?.conclusion || "";
    conclusionRadios.forEach((radio) => {
      radio.checked = radio.value === val;
    });
  }

  let planchaDropdownOpen = false;
  let planchaEditingId = null;
  let planchaCommitting = false;

  function commitPlanchaNewEntry(rawText) {
    if (planchaCommitting) return false;
    const pl = state.tenida?.plancha || {};
    const cleanText = String(rawText || "").trim().replace(/\s+/g, " ");
    if (!cleanText || !pl.tipoRemitente) return false;
    planchaCommitting = true;
    try {
      const qNorm = normalizeKey(cleanText);
      if (pl.tipoRemitente === "mason") {
        const existing = (state.registered || []).find((p) => p && normalizeKey(p.name) === qNorm);
        if (existing) {
          updatePlancha({ remitenteId: existing.id });
          isCurrentTenidaDirty = true;
          closePlanchaDropdown();
          if (planchaRemitenteInput) {
            planchaRemitenteInput.value = existing.name;
            planchaRemitenteInput.title = existing.name;
          }
          return true;
        }
        const res = savePerson(cleanText);
        if (res && res.ok && res.person) {
          updatePlancha({ remitenteId: res.person.id });
          isCurrentTenidaDirty = true;
          closePlanchaDropdown();
          renderAll();
          if (planchaRemitenteInput) {
            planchaRemitenteInput.value = res.person.name;
            planchaRemitenteInput.title = res.person.name;
          }
          return true;
        }
        if (res && res.message) {
          openAlertDialog({
            title: "No se pudo añadir el usuario",
            message: res.message,
          });
          if (planchaRemitenteInput) setTimeout(() => planchaRemitenteInput.focus(), 0);
        }
        return false;
      }
      if (pl.tipoRemitente === "institucion") {
        const existing = (state.institutions || []).find((i) => i && normalizeKey(i.name) === qNorm);
        if (existing) {
          updatePlancha({ remitenteId: existing.id });
          isCurrentTenidaDirty = true;
          closePlanchaDropdown();
          if (planchaRemitenteInput) {
            planchaRemitenteInput.value = existing.name;
            planchaRemitenteInput.title = existing.name;
          }
          return true;
        }
        const res = addInstitution(cleanText);
        if (res && res.ok && res.institution) {
          updatePlancha({ remitenteId: res.institution.id });
          isCurrentTenidaDirty = true;
          closePlanchaDropdown();
          renderPlancha();
          if (planchaRemitenteInput) {
            planchaRemitenteInput.value = res.institution.name;
            planchaRemitenteInput.title = res.institution.name;
          }
          return true;
        }
        if (res && res.message) {
          openAlertDialog({
            title: "No se pudo añadir la institución",
            message: res.message,
          });
          if (planchaRemitenteInput) setTimeout(() => planchaRemitenteInput.focus(), 0);
        }
        return false;
      }
      return false;
    } finally {
      planchaCommitting = false;
    }
  }
  function getPlanchaCatalogItems(query = "") {
    const pl = state.tenida?.plancha || {};
    const qNorm = normalizeKey(query || "");
    if (pl.tipoRemitente === "mason") {
      return (Array.isArray(state.registered) ? state.registered : [])
        .filter((p) => p && p.id && p.name)
        .filter((p) => !qNorm || normalizeKey(p.name).includes(qNorm))
        .sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" }));
    }
    if (pl.tipoRemitente === "institucion") {
      return (Array.isArray(state.institutions) ? state.institutions : [])
        .filter((i) => i && i.id && i.name)
        .filter((i) => !qNorm || normalizeKey(i.name).includes(qNorm))
        .sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" }));
    }
    return [];
  }

  function resolvePlanchaRemitenteName() {
    const pl = state.tenida?.plancha || {};
    if (!pl.remitenteId) return "";
    if (pl.tipoRemitente === "mason") {
      return (state.registered || []).find((p) => p.id === pl.remitenteId)?.name || "";
    }
    if (pl.tipoRemitente === "institucion") {
      return (state.institutions || []).find((i) => i.id === pl.remitenteId)?.name || "";
    }
    return "";
  }

  function renderPlanchaListbox(query = "") {
    if (!planchaRemitenteListbox) return;
    const pl = state.tenida?.plancha || {};
    planchaRemitenteListbox.innerHTML = "";
    const items = getPlanchaCatalogItems(query);
    if (items.length === 0) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "combo-empty";
      emptyLi.textContent =
        pl.tipoRemitente === "institucion"
          ? "No hay instituciones registradas. Escribe un nombre y presiona Enter o Tab para añadirla."
          : "No hay usuarios registrados. Escribe un nombre y presiona Enter o Tab para añadirlo.";
      planchaRemitenteListbox.appendChild(emptyLi);
      return;
    }
    items.forEach((item) => {
      const li = document.createElement("li");
      li.className = "combo-option" + (item.id === pl.remitenteId ? " is-current-selection" : "");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(item.id === pl.remitenteId));

      if (planchaEditingId === item.id) {
        const inlineInput = document.createElement("input");
        inlineInput.type = "text";
        inlineInput.className = "combo-inline-input";
        inlineInput.value = item.name;
        inlineInput.setAttribute("aria-label", "Editar " + item.name);

        let committed = false;
        const saveInline = () => {
          if (committed) return;
          committed = true;
          applyCeremonialInputConversion(inlineInput);
          const nextName = inlineInput.value.trim();
          if (!nextName) {
            planchaEditingId = null;
            renderPlanchaListbox(query);
            return;
          }
          const res =
            pl.tipoRemitente === "mason"
              ? updateRegisteredPerson(item.id, nextName)
              : updateInstitution(item.id, nextName);
          if (!res.ok) {
            openAlertDialog({
              title: "No se pudo actualizar",
              message: res.message,
            });
            if (inlineInput) setTimeout(() => inlineInput.focus(), 0);
            committed = false;
            return;
          }
          planchaEditingId = null;
          if (pl.tipoRemitente === "mason") {
            renderAll();
          } else {
            renderPlancha();
          }
          openPlanchaDropdown(query);
        };

        const saveBtn = document.createElement("button");
        saveBtn.type = "button";
        saveBtn.className = "icon-btn icon-btn-sm check-btn";
        saveBtn.title = "Guardar";
        saveBtn.setAttribute("aria-label", "Guardar cambios");
        saveBtn.appendChild(createSvgIcon("check"));
        saveBtn.addEventListener("mousedown", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          saveInline();
        });

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "icon-btn icon-btn-sm close-btn";
        cancelBtn.title = "Cancelar";
        cancelBtn.setAttribute("aria-label", "Cancelar edición");
        cancelBtn.appendChild(createSvgIcon("close"));
        cancelBtn.addEventListener("mousedown", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          committed = true;
          planchaEditingId = null;
          renderPlanchaListbox(query);
        });

        inlineInput.addEventListener("input", () => applyCeremonialInputConversion(inlineInput));
        attachCeremonialPasteHandler(inlineInput, () => {});
        inlineInput.addEventListener("mousedown", (ev) => ev.stopPropagation());
        inlineInput.addEventListener("click", (ev) => ev.stopPropagation());
        inlineInput.addEventListener("keydown", (ev) => {
          ev.stopPropagation();
          if (ev.key === "Enter" || ev.key === "Tab") {
            ev.preventDefault();
            saveInline();
          } else if (ev.key === "Escape") {
            ev.preventDefault();
            committed = true;
            planchaEditingId = null;
            renderPlanchaListbox(query);
          }
        });

        li.classList.add("combo-option-editing");
        li.appendChild(inlineInput);
        const editActions = document.createElement("div");
        editActions.className = "combo-option-actions";
        editActions.appendChild(saveBtn);
        editActions.appendChild(cancelBtn);
        li.appendChild(editActions);
        planchaRemitenteListbox.appendChild(li);
        requestAnimationFrame(() => {
          inlineInput.focus();
          inlineInput.select();
        });
        return;
      }

      const span = document.createElement("span");
      span.className = "combo-option-name";
      span.textContent = item.name;
      span.title = item.name;
      li.appendChild(span);

      const actionsWrap = document.createElement("div");
      actionsWrap.className = "combo-option-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "icon-btn icon-btn-sm edit-btn";
      editBtn.title = pl.tipoRemitente === "mason" ? "Editar usuario" : "Editar institución";
      editBtn.setAttribute("aria-label", "Editar " + item.name);
      editBtn.appendChild(createSvgIcon("edit"));
      editBtn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      editBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        planchaEditingId = item.id;
        renderPlanchaListbox(query);
      });
      actionsWrap.appendChild(editBtn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "icon-btn icon-btn-sm delete-btn";
      delBtn.title = pl.tipoRemitente === "mason" ? "Eliminar usuario" : "Eliminar institución";
      delBtn.setAttribute("aria-label", "Eliminar " + item.name);
      delBtn.appendChild(createSvgIcon("trash"));
      delBtn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      delBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        closePlanchaDropdown();
        const isMason = pl.tipoRemitente === "mason";
        openConfirmDialog({
          title: isMason ? "¿Eliminar usuario?" : "¿Eliminar institución?",
          message: isMason
            ? `Se eliminará permanentemente a “${item.name}” y se retirará de todos los cargos y listas donde aparezca.`
            : `Se eliminará “${item.name}” del catálogo de instituciones.`,
          confirmLabel: isMason ? "Eliminar usuario" : "Eliminar",
          confirmVariant: "danger",
          onConfirm: () => {
            if (isMason) {
              deletePerson(item.id);
              if (state.tenida?.plancha?.tipoRemitente === "mason" && state.tenida.plancha.remitenteId === item.id) {
                updatePlancha({ remitenteId: "" });
              }
              renderAll();
            } else {
              deleteInstitution(item.id);
              renderPlancha();
            }
          },
        });
      });
      actionsWrap.appendChild(delBtn);

      li.appendChild(actionsWrap);

      li.addEventListener("mousedown", (e) => {
        if (e.target.closest("button") || e.target.closest("input")) return;
        e.preventDefault();
        updatePlancha({ remitenteId: item.id });
        isCurrentTenidaDirty = true;
        closePlanchaDropdown();
        if (planchaRemitenteInput) {
          planchaRemitenteInput.value = item.name;
          planchaRemitenteInput.title = item.name;
        }
      });
      planchaRemitenteListbox.appendChild(li);
    });
  }

  function openPlanchaDropdown(query = "") {
    if (!planchaRemitenteListbox || !planchaRemitenteInput || planchaRemitenteInput.disabled) return;
    planchaDropdownOpen = true;
    planchaRemitenteListbox.hidden = false;
    planchaRemitenteInput.setAttribute("aria-expanded", "true");
    planchaRemitenteWrapper?.classList.add("open");
    renderPlanchaListbox(query);
  }

  function closePlanchaDropdown() {
    if (!planchaRemitenteListbox || !planchaRemitenteInput) return;
    planchaDropdownOpen = false;
    planchaRemitenteListbox.hidden = true;
    planchaRemitenteInput.setAttribute("aria-expanded", "false");
    planchaRemitenteWrapper?.classList.remove("open");
  }

  function renderPlancha() {
    const pl = state.tenida?.plancha || {
      sinNumero: false,
      numero: "",
      tipoRemitente: "",
      remitenteId: "",
      contenido: "",
    };
    if (planchaSinNumero) planchaSinNumero.checked = Boolean(pl.sinNumero);
    if (planchaNumero) {
      planchaNumero.disabled = Boolean(pl.sinNumero);
      if (document.activeElement !== planchaNumero) {
        planchaNumero.value = pl.sinNumero ? "" : pl.numero || "";
      }
    }
    if (Array.isArray(planchaTipoRadios)) {
      planchaTipoRadios.forEach((r) => {
        r.checked = r.value === pl.tipoRemitente;
      });
    }
    const hasTipo = pl.tipoRemitente === "mason" || pl.tipoRemitente === "institucion";
    if (planchaRemitenteInput) {
      planchaRemitenteInput.disabled = !hasTipo;
      planchaRemitenteInput.placeholder =
        pl.tipoRemitente === "mason"
          ? "Buscar H∴ Masón..."
          : pl.tipoRemitente === "institucion"
            ? "Buscar institución o cuerpo..."
            : "Selecciona primero una opción...";
      if (document.activeElement !== planchaRemitenteInput) {
        const display = resolvePlanchaRemitenteName();
        planchaRemitenteInput.value = display;
        planchaRemitenteInput.title = display;
      }
    }
    if (planchaRemitenteToggle) planchaRemitenteToggle.disabled = !hasTipo;
    if (!hasTipo) closePlanchaDropdown();
    if (planchaContenido && document.activeElement !== planchaContenido) {
      planchaContenido.value = pl.contenido || "";
    }
  }

  if (planchaSinNumero) {
    planchaSinNumero.addEventListener("change", () => {
      updatePlancha({ sinNumero: planchaSinNumero.checked });
      isCurrentTenidaDirty = true;
      renderPlancha();
    });
  }

  if (planchaNumero) {
    planchaNumero.addEventListener("input", () => {
      updatePlancha({ numero: planchaNumero.value.trim() });
      isCurrentTenidaDirty = true;
    });
    planchaNumero.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        planchaNumero.value = planchaNumero.value.trim();
        updatePlancha({ numero: planchaNumero.value });
        planchaNumero.blur();
      }
    });
  }

  if (Array.isArray(planchaTipoRadios)) {
    planchaTipoRadios.forEach((radio) => {
      radio.addEventListener("change", () => {
        if (radio.checked) {
          updatePlancha({ tipoRemitente: radio.value });
          isCurrentTenidaDirty = true;
          closePlanchaDropdown();
          if (planchaRemitenteInput) planchaRemitenteInput.value = "";
          renderPlancha();
        }
      });
    });
  }

  if (planchaRemitenteInput) {
    planchaRemitenteInput.addEventListener("focus", () => openPlanchaDropdown(""));
    planchaRemitenteInput.addEventListener("input", () => {
      applyCeremonialInputConversion(planchaRemitenteInput);
      openPlanchaDropdown(planchaRemitenteInput.value);
    });
    attachCeremonialPasteHandler(planchaRemitenteInput, () => openPlanchaDropdown(planchaRemitenteInput.value));
    planchaRemitenteInput.addEventListener("blur", () => {
      setTimeout(() => {
        if (planchaEditingId) return;
        closePlanchaDropdown();
        const display = resolvePlanchaRemitenteName();
        planchaRemitenteInput.value = display;
        planchaRemitenteInput.title = display;
      }, 150);
    });
    planchaRemitenteInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closePlanchaDropdown();
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        commitPlanchaNewEntry(planchaRemitenteInput.value);
        return;
      }
      if (e.key === "Tab" && !e.shiftKey) {
        const val = planchaRemitenteInput.value.trim();
        const curDisplay = resolvePlanchaRemitenteName();
        if (val && val !== curDisplay) {
          commitPlanchaNewEntry(val);
        }
      }
    });
  }

  if (planchaRemitenteToggle) {
    planchaRemitenteToggle.addEventListener("mousedown", (e) => e.preventDefault());
    planchaRemitenteToggle.addEventListener("click", () => {
      if (planchaDropdownOpen) closePlanchaDropdown();
      else {
        planchaRemitenteInput?.focus();
        openPlanchaDropdown("");
      }
    });
  }

  if (planchaContenido) {
    const syncContenido = () => {
      updatePlancha({ contenido: planchaContenido.value });
      isCurrentTenidaDirty = true;
    };
    planchaContenido.addEventListener("input", () => {
      applyCeremonialInputConversion(planchaContenido);
      syncContenido();
    });
    attachCeremonialPasteHandler(planchaContenido, syncContenido);
  }

  const expandedPlanchaIds = new Set();
  let editingPlanchaId = null;
  let editingPlanchaDraft = null;
  let isSavingPlancha = false;
  const btnToggleNewPlancha = document.getElementById("btn-toggle-new-plancha");
  const newPlanchaPanel = document.getElementById("new-plancha-panel");

  function hasPlanchaDraftContent() {
    const p = state.tenida?.plancha;
    if (!p) return false;
    if (Boolean(p.sinNumero)) return true;
    if (String(p.numero || "").trim() !== "") return true;
    if (String(p.tipoRemitente || "").trim() !== "") return true;
    if (String(p.remitenteId || "").trim() !== "") return true;
    if (String(p.contenido || "").trim() !== "") return true;
    return false;
  }

  let isNewPlanchaOpen = hasPlanchaDraftContent();

  function syncNewPlanchaPanel() {
    if (newPlanchaPanel) {
      newPlanchaPanel.hidden = !isNewPlanchaOpen;
    }
    if (btnToggleNewPlancha) {
      btnToggleNewPlancha.setAttribute("aria-expanded", String(isNewPlanchaOpen));
      btnToggleNewPlancha.textContent = isNewPlanchaOpen
        ? "− Cancelar nueva plancha"
        : "+ Nueva Plancha";
    }
  }

  function clearPlanchaDraft() {
    if (!state.tenida) return;
    state.tenida.plancha = {
      sinNumero: false,
      numero: "",
      tipoRemitente: "",
      remitenteId: "",
      contenido: "",
    };
    persistAppState();
    renderPlancha();
  }

  if (btnToggleNewPlancha) {
    btnToggleNewPlancha.addEventListener("click", () => {
      if (!isNewPlanchaOpen) {
        if (editingPlanchaId) {
          openAlertDialog({
            title: "Edición en curso",
            message: "Guarda o cancela la plancha que estás editando antes de crear una nueva.",
          });
          return;
        }
        isNewPlanchaOpen = true;
        syncNewPlanchaPanel();
        setTimeout(() => {
          const isSN = Boolean(state.tenida?.plancha?.sinNumero);
          if (!isSN && planchaNumero && !planchaNumero.disabled) {
            planchaNumero.focus();
          } else if (planchaSinNumero) {
            planchaSinNumero.focus();
          }
        }, 0);
        return;
      }

      if (!hasPlanchaDraftContent()) {
        isNewPlanchaOpen = false;
        syncNewPlanchaPanel();
        return;
      }

      openConfirmDialog({
        title: "¿Descartar nueva plancha?",
        message: "Se perderán los datos que todavía no fueron guardados.",
        confirmLabel: "Descartar",
        confirmVariant: "danger",
        onConfirm: () => {
          clearPlanchaDraft();
          isNewPlanchaOpen = false;
          syncNewPlanchaPanel();
        },
      });
    });
  }

  function resolvePlanchaRemitenteNameFor(tipo, remId, fallbackName = "") {
    if (!remId) return "";
    if (tipo === "mason") {
      return (state.registered || []).find((p) => p && p.id === remId)?.name || fallbackName;
    }
    if (tipo === "institucion") {
      return (state.institutions || []).find((i) => i && i.id === remId)?.name || fallbackName;
    }
    return fallbackName;
  }

  function renderPlanchasAccordion() {
    if (!planchasList) return;
    const list = Array.isArray(state.tenida?.planchas) ? state.tenida.planchas : [];
    planchasList.hidden = list.length === 0;
    planchasList.innerHTML = "";

    list.forEach((pl) => {
      const isEditingThis = editingPlanchaId === pl.id && editingPlanchaDraft;
      const isExpanded = expandedPlanchaIds.has(pl.id) || isEditingThis;
      const headerLabel = pl.sinNumero ? "S/N" : pl.numero || "S/N";

      const item = document.createElement("div");
      item.className = "plancha-accordion-item";

      const headerRow = document.createElement("div");
      headerRow.className = "plancha-accordion-header-row";

      const headerBtn = document.createElement("button");
      headerBtn.type = "button";
      headerBtn.className = "plancha-accordion-header";
      headerBtn.setAttribute("aria-expanded", String(isExpanded));

      const titleSpan = document.createElement("span");
      titleSpan.className = "plancha-accordion-title";
      titleSpan.textContent = headerLabel;
      titleSpan.title = headerLabel;
      headerBtn.appendChild(titleSpan);

      const controlsWrap = document.createElement("div");
      controlsWrap.className = "plancha-header-controls";
      const odPlLabel = document.createElement("label");
      odPlLabel.className = "despacho-orden-dia-label";
      odPlLabel.addEventListener("click", (ev) => ev.stopPropagation());
      const odPlCheck = document.createElement("input");
      odPlCheck.type = "checkbox";
      odPlCheck.checked = Boolean(pl.pasaOrdenDia);
      odPlCheck.addEventListener("change", (ev) => {
        ev.stopPropagation();
        pl.pasaOrdenDia = odPlCheck.checked;
        isCurrentTenidaDirty = true;
        persistAppState();
        odPlLabel.classList.toggle("is-checked", odPlCheck.checked);
        if (typeof window.__syncOrdenDelDia === "function") window.__syncOrdenDelDia();
      });
      odPlLabel.classList.toggle("is-checked", Boolean(pl.pasaOrdenDia));
      odPlLabel.appendChild(odPlCheck);
      odPlLabel.appendChild(document.createTextNode("Pasa a Orden del Día"));
      controlsWrap.appendChild(odPlLabel);

      const chevron = createChevronSvg();
      chevron.classList.add("plancha-accordion-chevron");

      const body = document.createElement("div");
      body.className = "plancha-accordion-body";
      body.hidden = !isExpanded;

      const toggleReadView = () => {
        if (isEditingThis) return;
        const nextOpen = !expandedPlanchaIds.has(pl.id);
        if (nextOpen) expandedPlanchaIds.add(pl.id);
        else expandedPlanchaIds.delete(pl.id);
        headerBtn.setAttribute("aria-expanded", String(nextOpen));
        body.hidden = !nextOpen;
      };

      headerBtn.addEventListener("click", toggleReadView);
      headerRow.appendChild(headerBtn);

      const chevronBtn = document.createElement("button");
      chevronBtn.type = "button";
      chevronBtn.className = "icon-btn icon-btn-sm";
      chevronBtn.title = isExpanded ? "Contraer" : "Ver plancha";
      chevronBtn.setAttribute("aria-label", isExpanded ? "Contraer" : "Ver plancha");
      chevronBtn.setAttribute("aria-expanded", String(isExpanded));
      chevronBtn.appendChild(chevron);
      chevronBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleReadView();
      });
      controlsWrap.appendChild(chevronBtn);

      if (isEditingThis) {
        const saveEditBtn = document.createElement("button");
        saveEditBtn.type = "button";
        saveEditBtn.className = "icon-btn icon-btn-sm check-btn";
        saveEditBtn.title = "Guardar cambios";
        saveEditBtn.setAttribute("aria-label", "Guardar cambios");
        saveEditBtn.appendChild(createSvgIcon("check"));
        saveEditBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const d = editingPlanchaDraft;
          if (!d.sinNumero && !String(d.numero || "").trim()) {
            openAlertDialog({ title: "Plancha incompleta", message: "Ingresa el número de plancha o marca S/N." });
            return;
          }
          if (!d.tipoRemitente) {
            openAlertDialog({ title: "Plancha incompleta", message: "Selecciona H∴ Masón o Cuerpo o Autoridad." });
            return;
          }
          if (!d.remitenteId) {
            openAlertDialog({ title: "Plancha incompleta", message: "Selecciona el remitente de la plancha." });
            return;
          }
          if (!String(d.contenido || "").trim()) {
            openAlertDialog({ title: "Plancha incompleta", message: "Ingresa el contenido de la plancha." });
            return;
          }
          updateSavedPlancha(pl.id, {
            sinNumero: Boolean(d.sinNumero),
            numero: d.sinNumero ? "" : String(d.numero || "").trim(),
            tipoRemitente: d.tipoRemitente,
            remitenteId: d.remitenteId,
            contenido: d.contenido,
          });
          editingPlanchaId = null;
          editingPlanchaDraft = null;
          isCurrentTenidaDirty = true;
          renderPlanchasAccordion();
        });
        controlsWrap.appendChild(saveEditBtn);

        const cancelEditBtn = document.createElement("button");
        cancelEditBtn.type = "button";
        cancelEditBtn.className = "icon-btn icon-btn-sm close-btn";
        cancelEditBtn.title = "Cancelar edición";
        cancelEditBtn.setAttribute("aria-label", "Cancelar edición");
        cancelEditBtn.appendChild(createSvgIcon("close"));
        cancelEditBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          editingPlanchaId = null;
          editingPlanchaDraft = null;
          renderPlanchasAccordion();
        });
        controlsWrap.appendChild(cancelEditBtn);
      } else {
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "icon-btn icon-btn-sm edit-btn";
        editBtn.title = "Editar plancha";
        editBtn.setAttribute("aria-label", `Editar plancha ${headerLabel}`);
        editBtn.appendChild(createSvgIcon("edit"));
        editBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (editingPlanchaId && editingPlanchaId !== pl.id) {
            openAlertDialog({
              title: "Edición en curso",
              message: "Guarda o cancela la plancha que estás editando antes de editar otra.",
            });
            return;
          }
          if (isNewPlanchaOpen && hasPlanchaDraftContent()) {
            openAlertDialog({
              title: "Borrador en curso",
              message: "Guarda o cancela la nueva plancha antes de editar otra.",
            });
            return;
          }
          editingPlanchaId = pl.id;
          editingPlanchaDraft = {
            sinNumero: Boolean(pl.sinNumero),
            numero: pl.sinNumero ? "" : pl.numero || "",
            tipoRemitente: pl.tipoRemitente || "",
            remitenteId: pl.remitenteId || "",
            contenido: pl.contenido || "",
          };
          expandedPlanchaIds.add(pl.id);
          renderPlanchasAccordion();
        });
        controlsWrap.appendChild(editBtn);
      }

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "plancha-delete-btn";
      delBtn.title = "Eliminar plancha";
      delBtn.setAttribute("aria-label", `Eliminar plancha ${headerLabel}`);
      delBtn.appendChild(createSvgIcon("trash"));
      delBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openConfirmDialog({
          title: "¿Eliminar plancha?",
          message: `Se eliminará la plancha “${headerLabel}” y toda su información. Esta acción no se puede deshacer.`,
          confirmLabel: "Eliminar",
          confirmVariant: "danger",
          onConfirm: () => {
            if (editingPlanchaId === pl.id) {
              editingPlanchaId = null;
              editingPlanchaDraft = null;
            }
            expandedPlanchaIds.delete(pl.id);
            deleteSavedPlancha(pl.id);
            isCurrentTenidaDirty = true;
            renderPlanchasAccordion();
            {
              const toggleEl = document.getElementById("toggle-despacho-desierto");
              const btnDoc = document.getElementById("btn-toggle-new-doc-glp");
              const btnNorm = document.getElementById("btn-toggle-new-normativa");
              const btnPlan = document.getElementById("btn-toggle-new-plancha");
              const hasDocs =
                Array.isArray(state.tenida?.documentosGlp) && state.tenida.documentosGlp.length > 0;
              const hasNorm =
                Array.isArray(state.tenida?.documentosNormativa) &&
                state.tenida.documentosNormativa.length > 0;
              const hasPlans =
                Array.isArray(state.tenida?.planchas) && state.tenida.planchas.length > 0;
              const hasDispatchRecords = hasDocs || hasNorm || hasPlans;
              if (hasDispatchRecords && state.tenida?.despachoDesierto) {
                state.tenida.despachoDesierto = false;
                persistAppState();
              }
              const isDesierto = !hasDispatchRecords && Boolean(state.tenida?.despachoDesierto);
              if (toggleEl) {
                toggleEl.checked = isDesierto;
                toggleEl.disabled = hasDispatchRecords;
                const lbl = toggleEl.closest(".despacho-desierto-label");
                if (lbl) lbl.classList.toggle("is-disabled", hasDispatchRecords);
              }
              if (btnDoc) btnDoc.disabled = isDesierto;
              if (btnNorm) btnNorm.disabled = isDesierto;
              if (btnPlan) btnPlan.disabled = isDesierto;
            }
          },
        });
      });
      controlsWrap.appendChild(delBtn);

      headerRow.appendChild(controlsWrap);

      if (isEditingThis) {
        const d = editingPlanchaDraft;

        const numRow = document.createElement("div");
        numRow.className = "plancha-number-row";
        const numInput = document.createElement("input");
        numInput.type = "text";
        numInput.className = "combo-input plancha-numero-input";
        numInput.autocomplete = "off";
        numInput.disabled = Boolean(d.sinNumero);
        numInput.value = d.sinNumero ? "" : d.numero || "";
        numInput.setAttribute("aria-label", "Número de plancha");
        numRow.appendChild(numInput);

        const snLabel = document.createElement("label");
        snLabel.className = "plancha-sn-label";
        snLabel.title = "Sin número";
        const snCheck = document.createElement("input");
        snCheck.type = "checkbox";
        snCheck.checked = Boolean(d.sinNumero);
        const snText = document.createElement("span");
        snText.textContent = "S/N";
        snLabel.appendChild(snCheck);
        snLabel.appendChild(snText);
        numRow.appendChild(snLabel);

        snCheck.addEventListener("change", () => {
          d.sinNumero = snCheck.checked;
          if (d.sinNumero) d.numero = "";
          numInput.disabled = d.sinNumero;
          if (d.sinNumero) numInput.value = "";
        });
        numInput.addEventListener("input", () => {
          d.numero = numInput.value.trim();
        });
        body.appendChild(numRow);

        const deBlock = document.createElement("div");
        deBlock.className = "plancha-de-block";
        const deRow = document.createElement("div");
        deRow.className = "plancha-de-row";
        const deLabel = document.createElement("span");
        deLabel.className = "field-label";
        deLabel.style.margin = "0";
        deLabel.textContent = "DE:";
        deRow.appendChild(deLabel);

        const deOpts = document.createElement("div");
        deOpts.className = "plancha-de-options";
        const radioName = `edit-plancha-tipo-${pl.id}`;

        const remSelect = document.createElement("select");
        remSelect.className = "combo-input";
        const fillRemSelect = () => {
          remSelect.innerHTML = "";
          const hasTipo = d.tipoRemitente === "mason" || d.tipoRemitente === "institucion";
          remSelect.disabled = !hasTipo;
          const ph = document.createElement("option");
          ph.value = "";
          ph.textContent =
            d.tipoRemitente === "mason"
              ? "Seleccionar H∴ Masón..."
              : d.tipoRemitente === "institucion"
                ? "Seleccionar institución o cuerpo..."
                : "Selecciona primero una opción...";
          remSelect.appendChild(ph);
          const source =
            d.tipoRemitente === "mason"
              ? (state.registered || []).slice()
              : d.tipoRemitente === "institucion"
                ? (state.institutions || []).slice()
                : [];
          source
            .filter((x) => x && x.id && x.name)
            .sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" }))
            .forEach((x) => {
              const opt = document.createElement("option");
              opt.value = x.id;
              opt.textContent = x.name;
              remSelect.appendChild(opt);
            });
          remSelect.value = d.remitenteId || "";
        };

        const makeDeRadio = (value, text) => {
          const lbl = document.createElement("label");
          lbl.className = "trazado-radio-label";
          const r = document.createElement("input");
          r.type = "radio";
          r.name = radioName;
          r.value = value;
          r.checked = d.tipoRemitente === value;
          r.addEventListener("change", () => {
            if (r.checked) {
              d.tipoRemitente = value;
              d.remitenteId = "";
              fillRemSelect();
            }
          });
          const sp = document.createElement("span");
          sp.textContent = text;
          lbl.appendChild(r);
          lbl.appendChild(sp);
          return lbl;
        };

        deOpts.appendChild(makeDeRadio("mason", "H∴ Masón"));
        deOpts.appendChild(makeDeRadio("institucion", "Cuerpo o Autoridad"));
        deRow.appendChild(deOpts);
        deBlock.appendChild(deRow);

        fillRemSelect();
        remSelect.addEventListener("change", () => {
          d.remitenteId = remSelect.value;
        });
        deBlock.appendChild(remSelect);
        const secondaryFields = document.createElement("div");
        secondaryFields.className = "plancha-secondary-fields";
        secondaryFields.appendChild(deBlock);

        const contentBlock = document.createElement("div");
        contentBlock.className = "plancha-content-block";
        const contentLabel = document.createElement("label");
        contentLabel.className = "field-label";
        contentLabel.textContent = "CONTENIDO";
        const contentTextarea = document.createElement("textarea");
        contentTextarea.className = "plancha-contenido-textarea";
        contentTextarea.rows = 4;
        contentTextarea.value = d.contenido || "";
        contentTextarea.addEventListener("input", () => {
          applyCeremonialInputConversion(contentTextarea);
          d.contenido = contentTextarea.value;
        });
        attachCeremonialPasteHandler(contentTextarea, () => {
          d.contenido = contentTextarea.value;
        });
        contentBlock.appendChild(contentLabel);
        contentBlock.appendChild(contentTextarea);
        secondaryFields.appendChild(contentBlock);
        body.appendChild(secondaryFields);
      } else {
        const readView = document.createElement("div");
        readView.className = "plancha-readonly-view";

        const addLine = (lbl, val, extraClass = "") => {
          const div = document.createElement("div");
          div.className = extraClass
            ? `plancha-readonly-line ${extraClass}`
            : "plancha-readonly-line";
          const l = document.createElement("strong");
          l.className = "plancha-readonly-label";
          l.textContent = lbl;
          const v = document.createElement("span");
          if (extraClass === "plancha-readonly-content-row") {
            v.className = "plancha-readonly-content";
          }
          v.textContent = val;
          div.appendChild(l);
          div.appendChild(document.createTextNode(" "));
          div.appendChild(v);
          readView.appendChild(div);
        };

        const remitenteDisplay =
          (pl.remitenteNombre && String(pl.remitenteNombre).trim()) ||
          resolvePlanchaRemitenteNameFor(pl.tipoRemitente, pl.remitenteId) ||
          "No disponible";

        addLine("Número:", pl.sinNumero ? "S/N" : pl.numero || "S/N");
        addLine("De:", remitenteDisplay, "plancha-readonly-line-de");
        addLine("Contenido:", pl.contenido || "—", "plancha-readonly-content-row");

        body.appendChild(readView);
      }

      item.appendChild(headerRow);
      item.appendChild(body);
      planchasList.appendChild(item);
    });
  }

  if (btnSavePlancha) {
    btnSavePlancha.addEventListener("click", () => {
      if (isSavingPlancha) return;
      isSavingPlancha = true;
      try {
        const res = savePlanchaDraft();
        if (!res.ok) {
          const focusMap = {
            numero: planchaNumero,
            remitenteId: planchaRemitenteInput,
            contenido: planchaContenido,
          };
          const targetEl = focusMap[res.field] || null;
          openAlertDialog({
            title: "Plancha incompleta",
            message: res.message,
          });
          if (targetEl) {
            setTimeout(() => targetEl.focus(), 0);
          }
          return;
        }
        isCurrentTenidaDirty = true;
        isNewPlanchaOpen = false;
        renderPlancha();
        renderPlanchasAccordion();
        syncNewPlanchaPanel();
        {
          const toggleEl = document.getElementById("toggle-despacho-desierto");
          const btnDoc = document.getElementById("btn-toggle-new-doc-glp");
          const btnNorm = document.getElementById("btn-toggle-new-normativa");
          const btnPlan = document.getElementById("btn-toggle-new-plancha");
          const hasDocs =
            Array.isArray(state.tenida?.documentosGlp) && state.tenida.documentosGlp.length > 0;
          const hasNorm =
            Array.isArray(state.tenida?.documentosNormativa) &&
            state.tenida.documentosNormativa.length > 0;
          const hasPlans =
            Array.isArray(state.tenida?.planchas) && state.tenida.planchas.length > 0;
          const hasDispatchRecords = hasDocs || hasNorm || hasPlans;
          if (hasDispatchRecords && state.tenida?.despachoDesierto) {
            state.tenida.despachoDesierto = false;
            persistAppState();
          }
          const isDesierto = !hasDispatchRecords && Boolean(state.tenida?.despachoDesierto);
          if (toggleEl) {
            toggleEl.checked = isDesierto;
            toggleEl.disabled = hasDispatchRecords;
            const lbl = toggleEl.closest(".despacho-desierto-label");
            if (lbl) lbl.classList.toggle("is-disabled", hasDispatchRecords);
          }
          if (btnDoc) btnDoc.disabled = isDesierto;
          if (btnNorm) btnNorm.disabled = isDesierto;
          if (btnPlan) btnPlan.disabled = isDesierto;
        }
      } finally {
        isSavingPlancha = false;
      }
    });
  }

  function renderAll() {
    updateEditingActaUI();
    renderTenida();
    renderSection1();
    renderSackCirculation();
    renderConclusion();
    renderPlancha();
    renderPlanchasAccordion();
    syncNewPlanchaPanel();

    const decretosGlpRefInput = document.getElementById("decretos-glp-referencia");
    const decretosGlpDescInput = document.getElementById("decretos-glp-descripcion");

    const ensureDecretosGlp = () => {
      if (!state.tenida) return { referencia: "", descripcion: "" };
      if (!state.tenida.decretosGlp || typeof state.tenida.decretosGlp !== "object") {
        state.tenida.decretosGlp = { referencia: "", descripcion: "" };
      }
      return state.tenida.decretosGlp;
    };

    const renderDecretosGlp = () => {
      const d = ensureDecretosGlp();
      if (decretosGlpRefInput && document.activeElement !== decretosGlpRefInput) {
        decretosGlpRefInput.value = d.referencia || "";
      }
      if (decretosGlpDescInput && document.activeElement !== decretosGlpDescInput) {
        decretosGlpDescInput.value = d.descripcion || "";
      }
    };

    const bindDecretosGlpInput = (el, key) => {
      if (!el) return;
      el.addEventListener("input", () => {
        applyCeremonialInputConversion(el);
        const d = ensureDecretosGlp();
        d[key] = el.value;
        isCurrentTenidaDirty = true;
        persistAppState();
      });
      attachCeremonialPasteHandler(el, () => {
        const d = ensureDecretosGlp();
        d[key] = el.value;
        isCurrentTenidaDirty = true;
        persistAppState();
      });
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyCeremonialInputConversion(el);
          const d = ensureDecretosGlp();
          d[key] = el.value;
          isCurrentTenidaDirty = true;
          persistAppState();
          el.blur();
        }
      });
    };

    bindDecretosGlpInput(decretosGlpRefInput, "referencia");
    bindDecretosGlpInput(decretosGlpDescInput, "descripcion");
    renderDecretosGlp();

    const DEFAULT_GLP_DOC_TYPES = [
      "Decretos",
      "Resoluciones",
    ];
    const DEFAULT_NORMATIVA_TYPES = [
      "J∴ E∴ A∴",
      "Circulares",
      "Gran Tesorería",
      "Tribunal de Justicia",
      "Relación de Profanos",
      "Reg∴ Extra∴",
      "Afil∴ Extra∴",
    ];
    const GLP_DOC_TYPES = [...DEFAULT_GLP_DOC_TYPES];
    const NORMATIVA_DOC_TYPES = [...DEFAULT_NORMATIVA_TYPES];
    const btnToggleNewDocGlp = document.getElementById("btn-toggle-new-doc-glp");
    const newDocGlpPanel = document.getElementById("new-doc-glp-panel");
    const docsGlpList = document.getElementById("documentos-glp-list");
    const docGlpTipo = document.getElementById("doc-glp-tipo");
    const docGlpRef = document.getElementById("doc-glp-referencia");
    const docGlpAsunto = document.getElementById("doc-glp-asunto");
    const btnSaveDocGlp = document.getElementById("btn-save-doc-glp");
    const btnCancelDocGlp = document.getElementById("btn-cancel-doc-glp");

    const expandedDocGlpIds = new Set();
    let editingDocGlpId = null;
    let editingDocGlpDraft = null;
    let isNewDocGlpOpen = false;
    let isSavingDocGlp = false;

    const ensureDocumentosGlp = () => {
      if (!state.tenida) return [];
      if (!Array.isArray(state.tenida.documentosGlp)) state.tenida.documentosGlp = [];
      return state.tenida.documentosGlp;
    };

    const syncNewDocGlpPanel = () => {
      if (newDocGlpPanel) newDocGlpPanel.hidden = !isNewDocGlpOpen;
      if (btnToggleNewDocGlp) {
        btnToggleNewDocGlp.setAttribute("aria-expanded", String(isNewDocGlpOpen));
        btnToggleNewDocGlp.textContent = isNewDocGlpOpen
          ? "− Cancelar"
          : "+ Añadir Documento";
      }
    };

    const clearNewDocGlpForm = () => {
      if (docGlpTipo) docGlpTipo.value = "";
      if (docGlpRef) docGlpRef.value = "";
      if (docGlpAsunto) docGlpAsunto.value = "";
    };

    const renderDocumentosGlp = () => {
      if (!docsGlpList) return;
      const list = ensureDocumentosGlp();
      docsGlpList.hidden = list.length === 0;
      docsGlpList.innerHTML = "";

      list.forEach((doc) => {
        const isEditingThis = editingDocGlpId === doc.id && editingDocGlpDraft;
        const isExpanded = expandedDocGlpIds.has(doc.id) || isEditingThis;
        const headerLabel = `${doc.tipo || "Documento"} — ${doc.referencia || "S/N"}`;

        const item = document.createElement("div");
        item.className = "plancha-accordion-item";

        const headerRow = document.createElement("div");
        headerRow.className = "plancha-accordion-header-row";

        const headerBtn = document.createElement("button");
        headerBtn.type = "button";
        headerBtn.className = "plancha-accordion-header";
        headerBtn.setAttribute("aria-expanded", String(isExpanded));

        const titleSpan = document.createElement("span");
        titleSpan.className = "plancha-accordion-title";
        titleSpan.textContent = headerLabel;
        titleSpan.title = headerLabel;
        headerBtn.appendChild(titleSpan);

        const body = document.createElement("div");
        body.className = "plancha-accordion-body";
        body.hidden = !isExpanded;

        const toggleReadView = () => {
          if (isEditingThis) return;
          const nextOpen = !expandedDocGlpIds.has(doc.id);
          if (nextOpen) expandedDocGlpIds.add(doc.id);
          else expandedDocGlpIds.delete(doc.id);
          headerBtn.setAttribute("aria-expanded", String(nextOpen));
          body.hidden = !nextOpen;
        };
        headerBtn.addEventListener("click", toggleReadView);
        headerRow.appendChild(headerBtn);

        const controlsWrap = document.createElement("div");
        controlsWrap.className = "plancha-header-controls";
        const odGlpLabel = document.createElement("label");
        odGlpLabel.className = "despacho-orden-dia-label";
        odGlpLabel.addEventListener("click", (ev) => ev.stopPropagation());
        const odGlpCheck = document.createElement("input");
        odGlpCheck.type = "checkbox";
        odGlpCheck.checked = Boolean(doc.pasaOrdenDia);
        odGlpCheck.addEventListener("change", (ev) => {
          ev.stopPropagation();
          doc.pasaOrdenDia = odGlpCheck.checked;
          isCurrentTenidaDirty = true;
          persistAppState();
          odGlpLabel.classList.toggle("is-checked", odGlpCheck.checked);
          if (typeof window.__syncOrdenDelDia === "function") window.__syncOrdenDelDia();
        });
        odGlpLabel.classList.toggle("is-checked", Boolean(doc.pasaOrdenDia));
        odGlpLabel.appendChild(odGlpCheck);
        odGlpLabel.appendChild(document.createTextNode("Pasa a Orden del Día"));
        controlsWrap.appendChild(odGlpLabel);

        const chevronBtn = document.createElement("button");
        chevronBtn.type = "button";
        chevronBtn.className = "icon-btn icon-btn-sm";
        chevronBtn.title = isExpanded ? "Contraer" : "Ver documento";
        chevronBtn.setAttribute("aria-label", isExpanded ? "Contraer" : "Ver documento");
        const chevron = createChevronSvg();
        chevron.classList.add("plancha-accordion-chevron");
        chevronBtn.appendChild(chevron);
        chevronBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleReadView();
        });
        controlsWrap.appendChild(chevronBtn);

        if (isEditingThis) {
          const saveEditBtn = document.createElement("button");
          saveEditBtn.type = "button";
          saveEditBtn.className = "icon-btn icon-btn-sm check-btn";
          saveEditBtn.title = "Guardar cambios";
          saveEditBtn.setAttribute("aria-label", "Guardar cambios");
          saveEditBtn.appendChild(createSvgIcon("check"));
          saveEditBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const d = editingDocGlpDraft;
            if (!String(d.tipo || "").trim()) {
              openAlertDialog({ title: "Documento incompleto", message: "Selecciona el tipo de documento." });
              return;
            }
            if (!String(d.referencia || "").trim()) {
              openAlertDialog({ title: "Documento incompleto", message: "Ingresa el número o referencia." });
              return;
            }
            if (!String(d.asunto || "").trim()) {
              openAlertDialog({ title: "Documento incompleto", message: "Ingresa el título, asunto o descripción." });
              return;
            }
            doc.tipo = d.tipo.trim();
            doc.referencia = d.referencia.trim();
            doc.asunto = d.asunto.trim();
            editingDocGlpId = null;
            editingDocGlpDraft = null;
            isCurrentTenidaDirty = true;
            persistAppState();
            renderDocumentosGlp();
          });
          controlsWrap.appendChild(saveEditBtn);

          const cancelEditBtn = document.createElement("button");
          cancelEditBtn.type = "button";
          cancelEditBtn.className = "icon-btn icon-btn-sm close-btn";
          cancelEditBtn.title = "Cancelar edición";
          cancelEditBtn.setAttribute("aria-label", "Cancelar edición");
          cancelEditBtn.appendChild(createSvgIcon("close"));
          cancelEditBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            editingDocGlpId = null;
            editingDocGlpDraft = null;
            renderDocumentosGlp();
          });
          controlsWrap.appendChild(cancelEditBtn);
        } else {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "icon-btn icon-btn-sm edit-btn";
          editBtn.title = "Editar documento";
          editBtn.setAttribute("aria-label", `Editar documento ${headerLabel}`);
          editBtn.appendChild(createSvgIcon("edit"));
          editBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            editingDocGlpId = doc.id;
            editingDocGlpDraft = {
              tipo: doc.tipo || "",
              referencia: doc.referencia || "",
              asunto: doc.asunto || "",
            };
            expandedDocGlpIds.add(doc.id);
            renderDocumentosGlp();
          });
          controlsWrap.appendChild(editBtn);
        }

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "plancha-delete-btn";
        delBtn.title = "Eliminar documento";
        delBtn.setAttribute("aria-label", `Eliminar documento ${headerLabel}`);
        delBtn.appendChild(createSvgIcon("trash"));
        delBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          openConfirmDialog({
            title: "¿Eliminar documento?",
            message: `Se eliminará “${headerLabel}”. Esta acción no se puede deshacer.`,
            confirmLabel: "Eliminar",
            confirmVariant: "danger",
            onConfirm: () => {
              state.tenida.documentosGlp = ensureDocumentosGlp().filter((x) => x.id !== doc.id);
              if (editingDocGlpId === doc.id) {
                editingDocGlpId = null;
                editingDocGlpDraft = null;
              }
              expandedDocGlpIds.delete(doc.id);
              isCurrentTenidaDirty = true;
              persistAppState();
              renderDocumentosGlp();
              syncDespachoDesiertoUI();
            },
          });
        });
        controlsWrap.appendChild(delBtn);

        headerRow.appendChild(controlsWrap);

        if (isEditingThis) {
          const d = editingDocGlpDraft;
          const row = document.createElement("div");
          row.className = "doc-glp-form-row";

          const sel = document.createElement("select");
          sel.className = "combo-input doc-glp-tipo-select";
          const ph = document.createElement("option");
          ph.value = "";
          ph.textContent = "Selecciona el tipo de documento...";
          ph.disabled = true;
          ph.hidden = true;
          sel.appendChild(ph);
          GLP_DOC_TYPES.forEach((t) => {
            const opt = document.createElement("option");
            opt.value = t;
            opt.textContent = t;
            sel.appendChild(opt);
          });
          sel.value = d.tipo || "";
          sel.addEventListener("change", () => {
            d.tipo = sel.value;
          });

          const refIn = document.createElement("input");
          refIn.type = "text";
          refIn.className = "combo-input doc-glp-ref-input";
          refIn.value = d.referencia || "";
          refIn.placeholder = "Número o referencia";
          refIn.addEventListener("input", () => {
            applyCeremonialInputConversion(refIn);
            d.referencia = refIn.value;
          });
          attachCeremonialPasteHandler(refIn, () => {
            d.referencia = refIn.value;
          });

          const asuntoIn = document.createElement("input");
          asuntoIn.type = "text";
          asuntoIn.className = "combo-input doc-glp-asunto-input";
          asuntoIn.value = d.asunto || "";
          asuntoIn.placeholder = "Título, asunto o descripción";
          asuntoIn.addEventListener("input", () => {
            applyCeremonialInputConversion(asuntoIn);
            d.asunto = asuntoIn.value;
          });
          attachCeremonialPasteHandler(asuntoIn, () => {
            d.asunto = asuntoIn.value;
          });

          row.appendChild(sel);
          row.appendChild(refIn);
          row.appendChild(asuntoIn);
          body.appendChild(row);
        } else {
          const readView = document.createElement("div");
          readView.className = "plancha-readonly-view";
          const addLine = (lbl, val) => {
            const div = document.createElement("div");
            div.className = "plancha-readonly-line";
            const l = document.createElement("strong");
            l.className = "plancha-readonly-label";
            l.textContent = lbl;
            const v = document.createElement("span");
            v.textContent = val;
            div.appendChild(l);
            div.appendChild(document.createTextNode(" "));
            div.appendChild(v);
            readView.appendChild(div);
          };
          addLine("Tipo:", doc.tipo || "—");
          addLine("Número o referencia:", doc.referencia || "—");
          addLine("Asunto:", doc.asunto || "—");
          body.appendChild(readView);
        }

        item.appendChild(headerRow);
        item.appendChild(body);
        docsGlpList.appendChild(item);
      });
    };

    if (docGlpRef) {
      docGlpRef.addEventListener("input", () => applyCeremonialInputConversion(docGlpRef));
      attachCeremonialPasteHandler(docGlpRef, () => {});
    }
    if (docGlpAsunto) {
      docGlpAsunto.addEventListener("input", () => applyCeremonialInputConversion(docGlpAsunto));
      attachCeremonialPasteHandler(docGlpAsunto, () => {});
    }

    if (btnToggleNewDocGlp && !btnToggleNewDocGlp.dataset.docGlpBound) {
      btnToggleNewDocGlp.dataset.docGlpBound = "1";
      btnToggleNewDocGlp.addEventListener("click", () => {
        isNewDocGlpOpen = !isNewDocGlpOpen;
        if (!isNewDocGlpOpen) clearNewDocGlpForm();
        syncNewDocGlpPanel();
        if (isNewDocGlpOpen && docGlpTipo) setTimeout(() => docGlpTipo.focus(), 0);
      });
    }

    if (btnCancelDocGlp) {
      btnCancelDocGlp.addEventListener("click", () => {
        clearNewDocGlpForm();
        isNewDocGlpOpen = false;
        syncNewDocGlpPanel();
      });
    }

    if (btnSaveDocGlp && !btnSaveDocGlp.dataset.docGlpBound) {
      btnSaveDocGlp.dataset.docGlpBound = "1";
      btnSaveDocGlp.addEventListener("click", () => {
        if (isSavingDocGlp) return;
        isSavingDocGlp = true;
        try {
          const tipo = String(docGlpTipo?.value || "").trim();
          const referencia = String(docGlpRef?.value || "").trim();
          const asunto = String(docGlpAsunto?.value || "").trim();
          if (!tipo) {
            openAlertDialog({ title: "Documento incompleto", message: "Selecciona el tipo de documento." });
            return;
          }
          if (!referencia) {
            openAlertDialog({ title: "Documento incompleto", message: "Ingresa el número o referencia." });
            return;
          }
          if (!asunto) {
            openAlertDialog({ title: "Documento incompleto", message: "Ingresa el título, asunto o descripción." });
            return;
          }
          const list = ensureDocumentosGlp();
          list.push({
            id: `document-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            tipo,
            referencia,
            asunto,
          });
          isCurrentTenidaDirty = true;
          persistAppState();
          clearNewDocGlpForm();
          isNewDocGlpOpen = false;
          syncNewDocGlpPanel();
          renderDocumentosGlp();
          syncDespachoDesiertoUI();
        } finally {
          isSavingDocGlp = false;
        }
      });
    }

    syncNewDocGlpPanel();
    renderDocumentosGlp();

    // --- Configuración maestra DESPACHO (títulos y tipos de documento) ---
    const DEFAULT_DOCS_TITLE = "DECRETOS Y RESOLUCIONES DE GLP";
    const DEFAULT_PLANS_TITLE = "PLANCHAS";
    const dispatchDocsTitleInput = document.getElementById("dispatch-docs-title-input");
    const dispatchPlansTitleInput = document.getElementById("dispatch-plans-title-input");
    const docsGlpSectionTitleEl = document.getElementById("docs-glp-section-title");
    const planchasSectionTitleEl = document.getElementById("planchas-section-title");
    const newDocTypeInput = document.getElementById("new-doc-type-input");
    const btnAddDocType = document.getElementById("btn-add-doc-type");
    const docTypesCountPill = document.getElementById("doc-types-count-pill");
    const docTypesList = document.getElementById("doc-types-list");
    const docTypesComboWrapper = document.getElementById("doc-types-combo-wrapper");
    const docTypesComboInput = document.getElementById("doc-types-combo-input");
    const docTypesComboToggle = document.getElementById("doc-types-combo-toggle");
    const docTypesComboMenu = document.getElementById("doc-types-combo-menu");
    let selectedDocTypePreview = "";
    let isDocTypesMenuOpen = false;
    let docTypesFilterQuery = "";

    const syncDocTypesMenu = () => {
      if (docTypesComboMenu) docTypesComboMenu.hidden = !isDocTypesMenuOpen;
      if (docTypesComboInput) docTypesComboInput.setAttribute("aria-expanded", String(isDocTypesMenuOpen));
    };

    const syncDocTypeComboLabel = () => {
      if (!docTypesComboInput) return;
      if (document.activeElement === docTypesComboInput) return;
      if (selectedDocTypePreview && GLP_DOC_TYPES.includes(selectedDocTypePreview)) {
        docTypesComboInput.value = selectedDocTypePreview;
      } else if (!docTypesFilterQuery) {
        selectedDocTypePreview = "";
        docTypesComboInput.value = "";
      }
    };

    const formatDocTypesCount = (n) => (n === 1 ? "1 registrado" : `${n} registrados`);

    if (docTypesComboToggle) {
      docTypesComboToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        isDocTypesMenuOpen = !isDocTypesMenuOpen;
        if (isDocTypesMenuOpen) {
          docTypesFilterQuery = "";
          renderDocTypesCatalog();
          if (docTypesComboInput) docTypesComboInput.focus();
        }
        syncDocTypesMenu();
      });
    }

    if (docTypesComboInput) {
      docTypesComboInput.addEventListener("focus", () => {
        isDocTypesMenuOpen = true;
        docTypesFilterQuery = "";
        renderDocTypesCatalog();
        syncDocTypesMenu();
      });
      docTypesComboInput.addEventListener("input", () => {
        applyCeremonialInputConversion(docTypesComboInput);
        docTypesFilterQuery = docTypesComboInput.value;
        isDocTypesMenuOpen = true;
        renderDocTypesCatalog();
        syncDocTypesMenu();
      });
      attachCeremonialPasteHandler(docTypesComboInput, () => {
        docTypesFilterQuery = docTypesComboInput.value;
        isDocTypesMenuOpen = true;
        renderDocTypesCatalog();
        syncDocTypesMenu();
      });
      docTypesComboInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyCeremonialInputConversion(docTypesComboInput);
          const raw = docTypesComboInput.value.replace(/\s+/g, " ").trim();
          if (!raw) return;
          const key = normalizeDocTypeKey(raw);
          const existing = ensureDocumentTypes().find((x) => normalizeDocTypeKey(x.name) === key);
          if (existing) {
            selectedDocTypePreview = existing.name;
            docTypesComboInput.value = existing.name;
            docTypesFilterQuery = "";
            isDocTypesMenuOpen = false;
            syncDocTypesMenu();
            return;
          }
          ensureDocumentTypes().push({
            id: `doctype-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: raw,
          });
          selectedDocTypePreview = raw;
          docTypesComboInput.value = raw;
          docTypesFilterQuery = "";
          persistAppState();
          renderDocTypesCatalog();
          isDocTypesMenuOpen = false;
          syncDocTypesMenu();
        } else if (e.key === "Escape") {
          isDocTypesMenuOpen = false;
          syncDocTypesMenu();
        }
      });
    }

    document.addEventListener("click", (e) => {
      if (!isDocTypesMenuOpen) return;
      if (docTypesComboWrapper && docTypesComboWrapper.contains(e.target)) return;
      isDocTypesMenuOpen = false;
      docTypesFilterQuery = "";
      syncDocTypeComboLabel();
      syncDocTypesMenu();
    });

    const normalizeDocTypeKey = (str) =>
      String(str || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

    const ensureDispatchSettings = () => {
      if (!state.dispatchSettings || typeof state.dispatchSettings !== "object") {
        state.dispatchSettings = {
          documentsTitle: DEFAULT_DOCS_TITLE,
          plansTitle: DEFAULT_PLANS_TITLE,
        };
      }
      return state.dispatchSettings;
    };

    const ensureDocumentTypes = () => {
      if (!Array.isArray(state.documentTypes)) {
        state.documentTypes = GLP_DOC_TYPES.map((name, idx) => ({
          id: `doctype-${idx}`,
          name,
        }));
      }
      return state.documentTypes;
    };

    const sortDocTypesFixedOrder = (items) => items.slice();

    const syncDocumentTypeNames = () => {
      const ordered = sortDocTypesFixedOrder(ensureDocumentTypes())
        .map((t) => String(t?.name || "").trim())
        .filter(Boolean);
      GLP_DOC_TYPES.length = 0;
      ordered.forEach((n) => GLP_DOC_TYPES.push(n));

      if (docGlpTipo) {
        const prev = docGlpTipo.value;
        docGlpTipo.innerHTML = "";
        const ph = document.createElement("option");
        ph.value = "";
        ph.textContent = "Selecciona el tipo de documento...";
        ph.disabled = true;
        ph.hidden = true;
        docGlpTipo.appendChild(ph);
        GLP_DOC_TYPES.forEach((name) => {
          const opt = document.createElement("option");
          opt.value = name;
          opt.textContent = name;
          opt.title = name;
          docGlpTipo.appendChild(opt);
        });
        if (prev && GLP_DOC_TYPES.includes(prev)) {
          docGlpTipo.value = prev;
        } else {
          docGlpTipo.value = "";
        }
      }

      syncDocTypeComboLabel();
    };

    const renderDispatchSettings = () => {
      const s = ensureDispatchSettings();
      const docsTitle = String(s.documentsTitle || "").trim() || DEFAULT_DOCS_TITLE;
      const plansTitle = String(s.plansTitle || "").trim() || DEFAULT_PLANS_TITLE;
      if (docsGlpSectionTitleEl) docsGlpSectionTitleEl.textContent = docsTitle;
      if (planchasSectionTitleEl) planchasSectionTitleEl.textContent = plansTitle;
      if (dispatchDocsTitleInput && document.activeElement !== dispatchDocsTitleInput) {
        dispatchDocsTitleInput.value = s.documentsTitle ?? DEFAULT_DOCS_TITLE;
      }
      if (dispatchPlansTitleInput && document.activeElement !== dispatchPlansTitleInput) {
        dispatchPlansTitleInput.value = s.plansTitle ?? DEFAULT_PLANS_TITLE;
      }
    };

    const bindDispatchTitleInput = (el, key, fallback) => {
      if (!el) return;
      const apply = () => {
        const s = ensureDispatchSettings();
        s[key] = el.value;
        persistAppState();
        renderDispatchSettings();
      };
      el.addEventListener("input", () => {
        applyCeremonialInputConversion(el);
        apply();
      });
      attachCeremonialPasteHandler(el, apply);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyCeremonialInputConversion(el);
          if (!el.value.trim()) el.value = fallback;
          apply();
          el.blur();
        }
      });
    };

    let editingDocTypeId = null;

    const renderDocTypesCatalog = () => {
      syncDocumentTypeNames();
      const allSorted = sortDocTypesFixedOrder(ensureDocumentTypes());
      if (docTypesCountPill) {
        docTypesCountPill.textContent = formatDocTypesCount(allSorted.length);
      }
      const filterKey = normalizeDocTypeKey(docTypesFilterQuery);
      const list = filterKey
        ? allSorted.filter((x) => normalizeDocTypeKey(x.name).includes(filterKey))
        : allSorted;
      if (!docTypesList) return;
      docTypesList.innerHTML = "";
      if (list.length === 0) {
        const emptyLi = document.createElement("li");
        emptyLi.className = "dispatch-doctype-item";
        emptyLi.textContent = "No hay tipos registrados.";
        docTypesList.appendChild(emptyLi);
        return;
      }
      list.forEach((entry) => {
        const li = document.createElement("li");
        li.className = "dispatch-doctype-item";

        if (editingDocTypeId === entry.id) {
          const inp = document.createElement("input");
          inp.type = "text";
          inp.className = "combo-input";
          inp.value = entry.name || "";
          inp.style.flex = "1 1 auto";
          inp.style.minWidth = "0";
          inp.addEventListener("input", () => applyCeremonialInputConversion(inp));
          attachCeremonialPasteHandler(inp, () => {});

          const saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "icon-btn icon-btn-sm check-btn";
          saveBtn.title = "Guardar";
          saveBtn.setAttribute("aria-label", "Guardar tipo de documento");
          saveBtn.appendChild(createSvgIcon("check"));
          saveBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const next = inp.value.trim();
            if (!next) {
              openAlertDialog({ title: "Nombre vacío", message: "Ingresa un nombre válido." });
              return;
            }
            const nextKey = normalizeDocTypeKey(next);
            const dup = ensureDocumentTypes().some(
              (x) => x.id !== entry.id && normalizeDocTypeKey(x.name) === nextKey
            );
            if (dup) {
              openAlertDialog({ title: "Tipo duplicado", message: "Ya existe un tipo de documento con ese nombre." });
              return;
            }
            entry.name = next;
            editingDocTypeId = null;
            persistAppState();
            renderDocTypesCatalog();
          });

          const cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.className = "icon-btn icon-btn-sm close-btn";
          cancelBtn.title = "Cancelar";
          cancelBtn.setAttribute("aria-label", "Cancelar edición");
          cancelBtn.appendChild(createSvgIcon("close"));
          cancelBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            editingDocTypeId = null;
            renderDocTypesCatalog();
          });

          inp.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              saveBtn.click();
            } else if (e.key === "Escape") {
              cancelBtn.click();
            }
          });

          const actions = document.createElement("div");
          actions.className = "dispatch-doctype-actions";
          actions.appendChild(saveBtn);
          actions.appendChild(cancelBtn);
          li.appendChild(inp);
          li.appendChild(actions);
          setTimeout(() => inp.focus(), 0);
        } else {
          li.draggable = true;
          li.dataset.entryId = entry.id;
          li.addEventListener("dragstart", (e) => {
            li.classList.add("is-dragging");
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", entry.id);
            }
          });
          li.addEventListener("dragend", () => {
            li.classList.remove("is-dragging");
            docTypesList.querySelectorAll(".is-drag-over").forEach((el) => el.classList.remove("is-drag-over"));
          });
          li.addEventListener("dragover", (e) => {
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
            li.classList.add("is-drag-over");
          });
          li.addEventListener("dragleave", () => {
            li.classList.remove("is-drag-over");
          });
          li.addEventListener("drop", (e) => {
            e.preventDefault();
            e.stopPropagation();
            li.classList.remove("is-drag-over");
            const draggedId = e.dataTransfer ? e.dataTransfer.getData("text/plain") : "";
            if (!draggedId || draggedId === entry.id) return;
            const arr = ensureDocumentTypes();
            const fromIdx = arr.findIndex((x) => x.id === draggedId);
            const toIdx = arr.findIndex((x) => x.id === entry.id);
            if (fromIdx === -1 || toIdx === -1) return;
            const [moved] = arr.splice(fromIdx, 1);
            arr.splice(toIdx, 0, moved);
            persistAppState();
            renderDocTypesCatalog();
          });

          const dragHandle = document.createElement("span");
          dragHandle.className = "dispatch-doctype-drag-handle";
          dragHandle.textContent = "⋮⋮";
          dragHandle.title = "Arrastrar para reordenar";
          dragHandle.setAttribute("aria-hidden", "true");
          li.appendChild(dragHandle);

          const span = document.createElement("span");
          span.className = "dispatch-doctype-name";
          span.textContent = entry.name;
          span.title = entry.name;
          span.style.cursor = "pointer";
          span.addEventListener("click", () => {
            selectedDocTypePreview = entry.name;
            docTypesFilterQuery = "";
            if (docTypesComboInput) docTypesComboInput.value = entry.name;
            syncDocTypeComboLabel();
            isDocTypesMenuOpen = false;
            syncDocTypesMenu();
          });

          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "icon-btn icon-btn-sm edit-btn";
          editBtn.title = "Editar tipo";
          editBtn.setAttribute("aria-label", `Editar ${entry.name}`);
          editBtn.appendChild(createSvgIcon("edit"));
          editBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            editingDocTypeId = entry.id;
            isDocTypesMenuOpen = true;
            syncDocTypesMenu();
            renderDocTypesCatalog();
          });

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "icon-btn icon-btn-sm delete-btn";
          delBtn.title = "Eliminar tipo";
          delBtn.setAttribute("aria-label", `Eliminar ${entry.name}`);
          delBtn.appendChild(createSvgIcon("trash"));
          delBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            openConfirmDialog({
              title: "¿Eliminar tipo de documento?",
              message: `Se eliminará “${entry.name}” del catálogo.`,
              confirmLabel: "Eliminar",
              confirmVariant: "danger",
              onConfirm: () => {
                state.documentTypes = ensureDocumentTypes().filter((x) => x.id !== entry.id);
                if (editingDocTypeId === entry.id) editingDocTypeId = null;
                persistAppState();
                renderDocTypesCatalog();
              },
            });
          });

          const actions = document.createElement("div");
          actions.className = "dispatch-doctype-actions";
          actions.appendChild(editBtn);
          actions.appendChild(delBtn);
          li.appendChild(span);
          li.appendChild(actions);
        }
        docTypesList.appendChild(li);
      });
    };

    const handleAddDocType = () => {
      if (!newDocTypeInput) return;
      applyCeremonialInputConversion(newDocTypeInput);
      const val = newDocTypeInput.value.trim();
      if (!val) {
        openAlertDialog({ title: "Nombre vacío", message: "Ingresa el nombre del tipo de documento." });
        return;
      }
      const key = normalizeDocTypeKey(val);
      const dup = ensureDocumentTypes().some((x) => normalizeDocTypeKey(x.name) === key);
      if (dup) {
        openAlertDialog({ title: "Tipo duplicado", message: "Ya existe un tipo de documento con ese nombre." });
        return;
      }
      ensureDocumentTypes().push({
        id: `doctype-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: val,
      });
      newDocTypeInput.value = "";
      if (docTypesAddInline) docTypesAddInline.hidden = true;
      if (btnToggleAddDocType) btnToggleAddDocType.hidden = false;
      persistAppState();
      renderDocTypesCatalog();
    };

    if (newDocTypeInput) {
      newDocTypeInput.addEventListener("input", () => applyCeremonialInputConversion(newDocTypeInput));
      attachCeremonialPasteHandler(newDocTypeInput, () => {});
      newDocTypeInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleAddDocType();
        }
      });
    }
    if (btnAddDocType) {
      btnAddDocType.addEventListener("click", handleAddDocType);
    }

    bindDispatchTitleInput(dispatchDocsTitleInput, "documentsTitle", DEFAULT_DOCS_TITLE);
    bindDispatchTitleInput(dispatchPlansTitleInput, "plansTitle", DEFAULT_PLANS_TITLE);
    renderDispatchSettings();
    renderDocTypesCatalog();

    // --- Despacho: Checkbox "Desierto" (independiente de Bajo Mallete) ---
    const toggleDespachoDesiertoEl = document.getElementById("toggle-despacho-desierto");
    const syncDespachoDesiertoUI = () => {
      const hasDocuments =
        Array.isArray(state.tenida?.documentosGlp) && state.tenida.documentosGlp.length > 0;
      const hasPlans =
        Array.isArray(state.tenida?.planchas) && state.tenida.planchas.length > 0;
      if (state.tenida) {
        state.tenida.documentosNormativa = Array.isArray(state.tenida.documentosNormativa)
          ? state.tenida.documentosNormativa
          : [];
      }
      const hasNormativa =
        Array.isArray(state.tenida?.documentosNormativa) &&
        state.tenida.documentosNormativa.length > 0;
      const hasAuth =
        Array.isArray(state.tenida?.documentosAutorizaciones) &&
        state.tenida.documentosAutorizaciones.length > 0;
      const hasRecords = hasDocuments || hasPlans || hasNormativa || hasAuth;

      if (hasRecords && state.tenida?.despachoDesierto) {
        state.tenida.despachoDesierto = false;
        persistAppState();
      }

      const isDesierto = !hasRecords && Boolean(state.tenida?.despachoDesierto);
      if (toggleDespachoDesiertoEl) {
        toggleDespachoDesiertoEl.checked = isDesierto;
        toggleDespachoDesiertoEl.disabled = hasRecords;
        const lbl = toggleDespachoDesiertoEl.closest(".despacho-desierto-label");
        if (lbl) lbl.classList.toggle("is-disabled", hasRecords);
      }
      if (btnToggleNewDocGlp) {
        btnToggleNewDocGlp.disabled = isDesierto;
        if (isDesierto) {
          isNewDocGlpOpen = false;
          syncNewDocGlpPanel();
        }
      }
      if (btnToggleNewPlancha) {
        btnToggleNewPlancha.disabled = isDesierto;
        if (isDesierto) {
          isNewPlanchaOpen = false;
          syncNewPlanchaPanel();
        }
      }
      const btnNormToggle = document.getElementById("btn-toggle-new-normativa");
      const panelNorm = document.getElementById("new-normativa-panel");
      if (btnNormToggle) {
        btnNormToggle.disabled = isDesierto;
        if (isDesierto && panelNorm) {
          panelNorm.hidden = true;
          btnNormToggle.setAttribute("aria-expanded", "false");
          btnNormToggle.textContent = "+ Añadir Documento";
        }
      }
      const btnAuthToggle = document.getElementById("btn-toggle-new-autorizaciones");
      const panelAuth = document.getElementById("new-autorizaciones-panel");
      if (btnAuthToggle) {
        btnAuthToggle.disabled = isDesierto;
        if (isDesierto && panelAuth) {
          panelAuth.hidden = true;
          btnAuthToggle.setAttribute("aria-expanded", "false");
          btnAuthToggle.textContent = "+ Añadir Documento";
        }
      }
    };
    if (toggleDespachoDesiertoEl && !toggleDespachoDesiertoEl.dataset.desiertoBound) {
      toggleDespachoDesiertoEl.dataset.desiertoBound = "1";
      toggleDespachoDesiertoEl.addEventListener("change", () => {
        if (!state.tenida) return;
        const hasRecords =
          (Array.isArray(state.tenida.documentosGlp) && state.tenida.documentosGlp.length > 0) ||
          (Array.isArray(state.tenida.planchas) && state.tenida.planchas.length > 0);
        if (hasRecords) {
          state.tenida.despachoDesierto = false;
          toggleDespachoDesiertoEl.checked = false;
          syncDespachoDesiertoUI();
          return;
        }
        state.tenida.despachoDesierto = toggleDespachoDesiertoEl.checked;
        isCurrentTenidaDirty = true;
        persistAppState();
        syncDespachoDesiertoUI();
      });
    }
    syncDespachoDesiertoUI();

    // --- Normativa, Disposiciones y Ordenamientos de la G∴L∴P∴ ---
    const DEFAULT_NORMATIVA_TITLE = "Normativa, Disposiciones y Ordenamientos de la G∴L∴P∴";
    const normativaSectionTitleEl = document.getElementById("normativa-section-title");
    const dispatchNormativaTitleInput = document.getElementById("dispatch-normativa-title-input");
    const btnToggleNewNormativa = document.getElementById("btn-toggle-new-normativa");
    const newNormativaPanel = document.getElementById("new-normativa-panel");
    const normativaListEl = document.getElementById("documentos-normativa-list");
    const normativaTipoEl = document.getElementById("normativa-tipo");
    const normativaRefEl = document.getElementById("normativa-referencia");
    const normativaAsuntoEl = document.getElementById("normativa-asunto");
    const btnSaveNormativa = document.getElementById("btn-save-normativa");
    const normTypesCountPill = document.getElementById("normativa-types-count-pill");
    const normTypesListEl = document.getElementById("normativa-types-list");
    const normTypesComboWrapper = document.getElementById("normativa-types-combo-wrapper");
    const normTypesComboInput = document.getElementById("normativa-types-combo-input");
    const normTypesComboToggle = document.getElementById("normativa-types-combo-toggle");
    const normTypesComboMenu = document.getElementById("normativa-types-combo-menu");

    const ensureNormativaDocs = () => {
      if (!state.tenida) return [];
      if (!Array.isArray(state.tenida.documentosNormativa)) {
        state.tenida.documentosNormativa = [];
      }
      return state.tenida.documentosNormativa;
    };

    const ensureNormativaTypes = () => {
      if (!Array.isArray(state.normativaTypes)) {
        state.normativaTypes = DEFAULT_NORMATIVA_TYPES.map((name, idx) => ({
          id: `normtype-${idx}`,
          name,
        }));
      }
      return state.normativaTypes;
    };

    const sortNormTypesFixedOrder = (items) => items.slice();

    const syncNormativaTitleUI = () => {
      const s = ensureDispatchSettings();
      const title = String(s.normativaTitle || "").trim() || DEFAULT_NORMATIVA_TITLE;
      if (normativaSectionTitleEl) normativaSectionTitleEl.textContent = title;
      if (dispatchNormativaTitleInput && document.activeElement !== dispatchNormativaTitleInput) {
        dispatchNormativaTitleInput.value = s.normativaTitle ?? DEFAULT_NORMATIVA_TITLE;
      }
    };

    if (dispatchNormativaTitleInput && !dispatchNormativaTitleInput.dataset.normTitleBound) {
      dispatchNormativaTitleInput.dataset.normTitleBound = "1";
      const applyNormTitle = () => {
        const s = ensureDispatchSettings();
        s.normativaTitle = dispatchNormativaTitleInput.value;
        persistAppState();
        syncNormativaTitleUI();
      };
      dispatchNormativaTitleInput.addEventListener("input", () => {
        applyCeremonialInputConversion(dispatchNormativaTitleInput);
        applyNormTitle();
      });
      attachCeremonialPasteHandler(dispatchNormativaTitleInput, applyNormTitle);
      dispatchNormativaTitleInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyCeremonialInputConversion(dispatchNormativaTitleInput);
          if (!dispatchNormativaTitleInput.value.trim()) {
            dispatchNormativaTitleInput.value = DEFAULT_NORMATIVA_TITLE;
          }
          applyNormTitle();
          dispatchNormativaTitleInput.blur();
        }
      });
    }
    syncNormativaTitleUI();

    const syncNormativaTypeSelect = () => {
      const ordered = sortNormTypesFixedOrder(ensureNormativaTypes())
        .map((t) => String(t?.name || "").trim())
        .filter(Boolean);
      NORMATIVA_DOC_TYPES.length = 0;
      ordered.forEach((n) => NORMATIVA_DOC_TYPES.push(n));
      if (normativaTipoEl) {
        const prev = normativaTipoEl.value;
        normativaTipoEl.innerHTML = "";
        const ph = document.createElement("option");
        ph.value = "";
        ph.textContent = "Selecciona el tipo de documento...";
        ph.disabled = true;
        ph.hidden = true;
        normativaTipoEl.appendChild(ph);
        NORMATIVA_DOC_TYPES.forEach((name) => {
          const opt = document.createElement("option");
          opt.value = name;
          opt.textContent = name;
          opt.title = name;
          normativaTipoEl.appendChild(opt);
        });
        normativaTipoEl.value = prev && NORMATIVA_DOC_TYPES.includes(prev) ? prev : "";
      }
      if (normTypesCountPill) {
        const count = ensureNormativaTypes().length;
        normTypesCountPill.textContent = count === 1 ? "1 registrado" : `${count} registrados`;
      }
    };

    let editingNormTypeId = null;

    const renderNormativaTypesCatalog = (skipFilter = false) => {
      syncNormativaTypeSelect();
      if (!normTypesListEl) return;
      const filterKey = skipFilter ? "" : normalizeDocTypeKey(normTypesComboInput?.value || "");
      const allSorted = sortNormTypesFixedOrder(ensureNormativaTypes());
      const list = filterKey
        ? allSorted.filter((x) => normalizeDocTypeKey(x.name).includes(filterKey))
        : allSorted;
      normTypesListEl.innerHTML = "";
      list.forEach((entry) => {
        const li = document.createElement("li");
        li.className = "dispatch-doctype-item";

        if (editingNormTypeId === entry.id) {
          const inp = document.createElement("input");
          inp.type = "text";
          inp.className = "combo-input";
          inp.value = entry.name || "";
          inp.style.flex = "1 1 auto";
          inp.style.minWidth = "0";
          inp.addEventListener("input", () => applyCeremonialInputConversion(inp));
          attachCeremonialPasteHandler(inp, () => {});

          const saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "icon-btn icon-btn-sm check-btn";
          saveBtn.title = "Guardar";
          saveBtn.setAttribute("aria-label", "Guardar tipo de normativa");
          saveBtn.appendChild(createSvgIcon("check"));
          saveBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const next = inp.value.trim();
            if (!next) {
              openAlertDialog({ title: "Nombre vacío", message: "Ingresa un nombre válido." });
              return;
            }
            const nextKey = normalizeDocTypeKey(next);
            const dup = ensureNormativaTypes().some(
              (x) => x.id !== entry.id && normalizeDocTypeKey(x.name) === nextKey
            );
            if (dup) {
              openAlertDialog({ title: "Tipo duplicado", message: "Ya existe un tipo de normativa con ese nombre." });
              return;
            }
            entry.name = next;
            editingNormTypeId = null;
            persistAppState();
            renderNormativaTypesCatalog();
          });

          const cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.className = "icon-btn icon-btn-sm close-btn";
          cancelBtn.title = "Cancelar";
          cancelBtn.setAttribute("aria-label", "Cancelar edición");
          cancelBtn.appendChild(createSvgIcon("close"));
          cancelBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            editingNormTypeId = null;
            renderNormativaTypesCatalog();
          });

          inp.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              saveBtn.click();
            } else if (e.key === "Escape") {
              cancelBtn.click();
            }
          });

          const actions = document.createElement("div");
          actions.className = "dispatch-doctype-actions";
          actions.appendChild(saveBtn);
          actions.appendChild(cancelBtn);
          li.appendChild(inp);
          li.appendChild(actions);
          setTimeout(() => inp.focus(), 0);
        } else {
          li.draggable = true;
          li.dataset.entryId = entry.id;
          li.addEventListener("dragstart", (e) => {
            li.classList.add("is-dragging");
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", entry.id);
            }
          });
          li.addEventListener("dragend", () => {
            li.classList.remove("is-dragging");
            normTypesListEl.querySelectorAll(".is-drag-over").forEach((el) => el.classList.remove("is-drag-over"));
          });
          li.addEventListener("dragover", (e) => {
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
            li.classList.add("is-drag-over");
          });
          li.addEventListener("dragleave", () => {
            li.classList.remove("is-drag-over");
          });
          li.addEventListener("drop", (e) => {
            e.preventDefault();
            e.stopPropagation();
            li.classList.remove("is-drag-over");
            const draggedId = e.dataTransfer ? e.dataTransfer.getData("text/plain") : "";
            if (!draggedId || draggedId === entry.id) return;
            const arr = ensureNormativaTypes();
            const fromIdx = arr.findIndex((x) => x.id === draggedId);
            const toIdx = arr.findIndex((x) => x.id === entry.id);
            if (fromIdx === -1 || toIdx === -1) return;
            const [moved] = arr.splice(fromIdx, 1);
            arr.splice(toIdx, 0, moved);
            persistAppState();
            renderNormativaTypesCatalog();
          });

          const dragHandle = document.createElement("span");
          dragHandle.className = "dispatch-doctype-drag-handle";
          dragHandle.textContent = "⋮⋮";
          dragHandle.title = "Arrastrar para reordenar";
          dragHandle.setAttribute("aria-hidden", "true");
          li.appendChild(dragHandle);

          const span = document.createElement("span");
          span.className = "dispatch-doctype-name";
          span.textContent = entry.name;
          span.title = entry.name;
          span.style.cursor = "pointer";
          span.addEventListener("click", () => {
            if (normTypesComboInput) normTypesComboInput.value = entry.name;
            if (normTypesComboMenu) normTypesComboMenu.hidden = true;
            if (normTypesComboInput) normTypesComboInput.setAttribute("aria-expanded", "false");
          });

          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "icon-btn icon-btn-sm edit-btn";
          editBtn.title = "Editar tipo";
          editBtn.setAttribute("aria-label", `Editar ${entry.name}`);
          editBtn.appendChild(createSvgIcon("edit"));
          editBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            editingNormTypeId = entry.id;
            if (normTypesComboMenu) normTypesComboMenu.hidden = false;
            if (normTypesComboInput) normTypesComboInput.setAttribute("aria-expanded", "true");
            renderNormativaTypesCatalog();
          });

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "icon-btn icon-btn-sm delete-btn";
          delBtn.title = "Eliminar tipo";
          delBtn.setAttribute("aria-label", `Eliminar ${entry.name}`);
          delBtn.appendChild(createSvgIcon("trash"));
          delBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            openConfirmDialog({
              title: "¿Eliminar tipo de normativa?",
              message: `Se eliminará “${entry.name}” del catálogo.`,
              confirmLabel: "Eliminar",
              confirmVariant: "danger",
              onConfirm: () => {
                state.normativaTypes = ensureNormativaTypes().filter((x) => x.id !== entry.id);
                if (editingNormTypeId === entry.id) editingNormTypeId = null;
                persistAppState();
                renderNormativaTypesCatalog();
              },
            });
          });

          const actions = document.createElement("div");
          actions.className = "dispatch-doctype-actions";
          actions.appendChild(editBtn);
          actions.appendChild(delBtn);
          li.appendChild(span);
          li.appendChild(actions);
        }
        normTypesListEl.appendChild(li);
      });
    };

    if (normTypesComboToggle && !normTypesComboToggle.dataset.normComboBound) {
      normTypesComboToggle.dataset.normComboBound = "1";
      normTypesComboToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!normTypesComboMenu) return;
        const open = normTypesComboMenu.hidden;
        normTypesComboMenu.hidden = !open;
        if (normTypesComboInput) normTypesComboInput.setAttribute("aria-expanded", String(open));
        if (open) renderNormativaTypesCatalog(true);
      });
    }
    if (normTypesComboInput && !normTypesComboInput.dataset.normComboBound) {
      normTypesComboInput.dataset.normComboBound = "1";
      normTypesComboInput.addEventListener("focus", () => {
        if (normTypesComboMenu) normTypesComboMenu.hidden = false;
        normTypesComboInput.setAttribute("aria-expanded", "true");
        renderNormativaTypesCatalog(true);
      });
      normTypesComboInput.addEventListener("input", () => {
        applyCeremonialInputConversion(normTypesComboInput);
        if (normTypesComboMenu) normTypesComboMenu.hidden = false;
        renderNormativaTypesCatalog();
      });
      normTypesComboInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyCeremonialInputConversion(normTypesComboInput);
          const raw = normTypesComboInput.value.replace(/\s+/g, " ").trim();
          if (!raw) return;
          const key = normalizeDocTypeKey(raw);
          const existing = ensureNormativaTypes().find((x) => normalizeDocTypeKey(x.name) === key);
          if (existing) {
            normTypesComboInput.value = existing.name;
          } else {
            ensureNormativaTypes().push({
              id: `normtype-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: raw,
            });
            persistAppState();
            renderNormativaTypesCatalog();
          }
          if (normTypesComboMenu) normTypesComboMenu.hidden = true;
          normTypesComboInput.setAttribute("aria-expanded", "false");
        } else if (e.key === "Escape") {
          if (normTypesComboMenu) normTypesComboMenu.hidden = true;
          normTypesComboInput.setAttribute("aria-expanded", "false");
        }
      });
    }
    if (normTypesComboWrapper && !normTypesComboWrapper.dataset.normDocClickBound) {
      normTypesComboWrapper.dataset.normDocClickBound = "1";
      document.addEventListener("click", (e) => {
        if (!normTypesComboMenu || normTypesComboMenu.hidden) return;
        if (normTypesComboWrapper.contains(e.target)) return;
        normTypesComboMenu.hidden = true;
        if (normTypesComboInput) normTypesComboInput.setAttribute("aria-expanded", "false");
      });
    }

    let editingNormDocId = null;

    const renderNormativaList = () => {
      if (!normativaListEl) return;
      const list = ensureNormativaDocs();
      normativaListEl.hidden = list.length === 0;
      normativaListEl.innerHTML = "";
      list.forEach((doc) => {
        const isEditingThis = editingNormDocId === doc.id;
        const headerLabel = `${doc.tipo || "Documento"} — ${doc.referencia || "S/N"}`;
        const item = document.createElement("div");
        item.className = "plancha-accordion-item";
        const headerRow = document.createElement("div");
        headerRow.className = "plancha-accordion-header-row";
        const headerBtn = document.createElement("button");
        headerBtn.type = "button";
        headerBtn.className = "plancha-accordion-header";
        headerBtn.setAttribute("aria-expanded", String(isEditingThis));
        const titleSpan = document.createElement("span");
        titleSpan.className = "plancha-accordion-title";
        titleSpan.textContent = headerLabel;
        titleSpan.title = headerLabel;
        headerBtn.appendChild(titleSpan);

        const body = document.createElement("div");
        body.className = "plancha-accordion-body";
        body.hidden = !isEditingThis;
        const toggleRead = () => {
          if (isEditingThis) return;
          const open = body.hidden;
          body.hidden = !open;
          headerBtn.setAttribute("aria-expanded", String(open));
        };
        headerBtn.addEventListener("click", toggleRead);
        headerRow.appendChild(headerBtn);

        const controls = document.createElement("div");
        controls.className = "plancha-header-controls";
        const odNormLabel = document.createElement("label");
        odNormLabel.className = "despacho-orden-dia-label";
        odNormLabel.addEventListener("click", (ev) => ev.stopPropagation());
        const odNormCheck = document.createElement("input");
        odNormCheck.type = "checkbox";
        odNormCheck.checked = Boolean(doc.pasaOrdenDia);
        odNormCheck.addEventListener("change", (ev) => {
          ev.stopPropagation();
          doc.pasaOrdenDia = odNormCheck.checked;
          isCurrentTenidaDirty = true;
          persistAppState();
          odNormLabel.classList.toggle("is-checked", odNormCheck.checked);
          if (typeof window.__syncOrdenDelDia === "function") window.__syncOrdenDelDia();
        });
        odNormLabel.classList.toggle("is-checked", Boolean(doc.pasaOrdenDia));
        odNormLabel.appendChild(odNormCheck);
        odNormLabel.appendChild(document.createTextNode("Pasa a Orden del Día"));
        controls.appendChild(odNormLabel);
        const chevBtn = document.createElement("button");
        chevBtn.type = "button";
        chevBtn.className = "icon-btn icon-btn-sm";
        chevBtn.appendChild(createChevronSvg());
        chevBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          toggleRead();
        });
        controls.appendChild(chevBtn);

        if (isEditingThis) {
          const row = document.createElement("div");
          row.className = "doc-glp-form-row";
          const sel = document.createElement("select");
          sel.className = "combo-input doc-glp-tipo-select";
          ensureNormativaTypes().forEach((t) => {
            const opt = document.createElement("option");
            opt.value = t.name;
            opt.textContent = t.name;
            sel.appendChild(opt);
          });
          sel.value = doc.tipo || "";
          const refIn = document.createElement("input");
          refIn.type = "text";
          refIn.className = "combo-input doc-glp-ref-input";
          refIn.value = doc.referencia || "";
          refIn.placeholder = "Número o referencia";
          refIn.addEventListener("input", () => applyCeremonialInputConversion(refIn));
          attachCeremonialPasteHandler(refIn, () => {});
          const asuntoIn = document.createElement("input");
          asuntoIn.type = "text";
          asuntoIn.className = "combo-input doc-glp-asunto-input";
          asuntoIn.value = doc.asunto || "";
          asuntoIn.placeholder = "Título, asunto o descripción";
          asuntoIn.addEventListener("input", () => applyCeremonialInputConversion(asuntoIn));
          attachCeremonialPasteHandler(asuntoIn, () => {});
          row.appendChild(sel);
          row.appendChild(refIn);
          row.appendChild(asuntoIn);
          body.appendChild(row);

          const saveEditBtn = document.createElement("button");
          saveEditBtn.type = "button";
          saveEditBtn.className = "icon-btn icon-btn-sm check-btn";
          saveEditBtn.title = "Guardar cambios";
          saveEditBtn.setAttribute("aria-label", "Guardar cambios");
          saveEditBtn.appendChild(createSvgIcon("check"));
          saveEditBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const tipo = String(sel.value || "").trim();
            const referencia = String(refIn.value || "").trim();
            const asunto = String(asuntoIn.value || "").trim();
            if (!tipo) { openAlertDialog({ title: "Documento incompleto", message: "Selecciona el tipo de documento." }); return; }
            if (!referencia) { openAlertDialog({ title: "Documento incompleto", message: "Ingresa el número o referencia." }); return; }
            if (!asunto) { openAlertDialog({ title: "Documento incompleto", message: "Ingresa el título, asunto o descripción." }); return; }
            doc.tipo = tipo;
            doc.referencia = referencia;
            doc.asunto = asunto;
            editingNormDocId = null;
            isCurrentTenidaDirty = true;
            persistAppState();
            renderNormativaList();
          });
          controls.appendChild(saveEditBtn);

          const cancelEditBtn = document.createElement("button");
          cancelEditBtn.type = "button";
          cancelEditBtn.className = "icon-btn icon-btn-sm close-btn";
          cancelEditBtn.title = "Cancelar edición";
          cancelEditBtn.setAttribute("aria-label", "Cancelar edición");
          cancelEditBtn.appendChild(createSvgIcon("close"));
          cancelEditBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            editingNormDocId = null;
            renderNormativaList();
          });
          controls.appendChild(cancelEditBtn);
        } else {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "icon-btn icon-btn-sm edit-btn";
          editBtn.title = "Editar documento";
          editBtn.setAttribute("aria-label", `Editar ${headerLabel}`);
          editBtn.appendChild(createSvgIcon("edit"));
          editBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            editingNormDocId = doc.id;
            renderNormativaList();
          });
          controls.appendChild(editBtn);

          const readView = document.createElement("div");
          readView.className = "plancha-readonly-view";
          const addLine = (lbl, val) => {
            const div = document.createElement("div");
            div.className = "plancha-readonly-line";
            const l = document.createElement("strong");
            l.className = "plancha-readonly-label";
            l.textContent = lbl;
            const v = document.createElement("span");
            v.textContent = val;
            div.appendChild(l);
            div.appendChild(document.createTextNode(" "));
            div.appendChild(v);
            readView.appendChild(div);
          };
          addLine("Tipo:", doc.tipo || "—");
          addLine("Número o referencia:", doc.referencia || "—");
          addLine("Asunto:", doc.asunto || "—");
          body.appendChild(readView);
        }

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "plancha-delete-btn";
        delBtn.title = "Eliminar documento";
        delBtn.setAttribute("aria-label", `Eliminar ${headerLabel}`);
        delBtn.appendChild(createSvgIcon("trash"));
        delBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          openConfirmDialog({
            title: "¿Eliminar documento?",
            message: `Se eliminará “${headerLabel}”. Esta acción no se puede deshacer.`,
            confirmLabel: "Eliminar",
            confirmVariant: "danger",
            onConfirm: () => {
              state.tenida.documentosNormativa = ensureNormativaDocs().filter((x) => x.id !== doc.id);
              if (editingNormDocId === doc.id) editingNormDocId = null;
              isCurrentTenidaDirty = true;
              persistAppState();
              renderNormativaList();
              syncDespachoDesiertoUI();
            },
          });
        });
        controls.appendChild(delBtn);
        headerRow.appendChild(controls);

        item.appendChild(headerRow);
        item.appendChild(body);
        normativaListEl.appendChild(item);
      });
    };

    if (btnToggleNewNormativa && !btnToggleNewNormativa.dataset.normativaBound) {
      btnToggleNewNormativa.dataset.normativaBound = "1";
      btnToggleNewNormativa.addEventListener("click", () => {
        if (!newNormativaPanel) return;
        const open = newNormativaPanel.hidden;
        newNormativaPanel.hidden = !open;
        btnToggleNewNormativa.setAttribute("aria-expanded", String(open));
        btnToggleNewNormativa.textContent = open ? "− Cancelar" : "+ Añadir Documento";
        if (open && normativaTipoEl) setTimeout(() => normativaTipoEl.focus(), 0);
      });
    }
    if (normativaRefEl && !normativaRefEl.dataset.normativaBound) {
      normativaRefEl.dataset.normativaBound = "1";
      normativaRefEl.addEventListener("input", () => applyCeremonialInputConversion(normativaRefEl));
      attachCeremonialPasteHandler(normativaRefEl, () => {});
    }
    if (normativaAsuntoEl && !normativaAsuntoEl.dataset.normativaBound) {
      normativaAsuntoEl.dataset.normativaBound = "1";
      normativaAsuntoEl.addEventListener("input", () => applyCeremonialInputConversion(normativaAsuntoEl));
      attachCeremonialPasteHandler(normativaAsuntoEl, () => {});
    }
    if (btnSaveNormativa && !btnSaveNormativa.dataset.normativaBound) {
      btnSaveNormativa.dataset.normativaBound = "1";
      btnSaveNormativa.addEventListener("click", () => {
        const tipo = String(normativaTipoEl?.value || "").trim();
        const referencia = String(normativaRefEl?.value || "").trim();
        const asunto = String(normativaAsuntoEl?.value || "").trim();
        if (!tipo) {
          openAlertDialog({ title: "Documento incompleto", message: "Selecciona el tipo de documento." });
          return;
        }
        if (!referencia) {
          openAlertDialog({ title: "Documento incompleto", message: "Ingresa el número o referencia." });
          return;
        }
        if (!asunto) {
          openAlertDialog({ title: "Documento incompleto", message: "Ingresa el título, asunto o descripción." });
          return;
        }
        ensureNormativaDocs().push({
          id: `normativa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          tipo,
          referencia,
          asunto,
        });
        isCurrentTenidaDirty = true;
        persistAppState();
        if (normativaTipoEl) normativaTipoEl.value = "";
        if (normativaRefEl) normativaRefEl.value = "";
        if (normativaAsuntoEl) normativaAsuntoEl.value = "";
        if (newNormativaPanel) newNormativaPanel.hidden = true;
        if (btnToggleNewNormativa) {
          btnToggleNewNormativa.setAttribute("aria-expanded", "false");
          btnToggleNewNormativa.textContent = "+ Añadir Documento";
        }
        renderNormativaList();
        syncDespachoDesiertoUI();
      });
    }

    renderNormativaTypesCatalog();
    renderNormativaList();

    // --- Visibilidad de las 3 secciones de documentos (botón de ojo) ---
    const EYE_OPEN_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
    const EYE_OFF_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;

    const bindSectionVisibilityToggle = (btnId, cardId, settingsKey) => {
      const btn = document.getElementById(btnId);
      const card = document.getElementById(cardId);
      const sync = () => {
        const s = ensureDispatchSettings();
        const visible = s[settingsKey] !== false;
        if (card) card.hidden = !visible;
        if (btn) {
          btn.setAttribute("aria-pressed", String(visible));
          btn.title = visible ? "Ocultar sección" : "Mostrar sección";
          btn.innerHTML = visible ? EYE_OPEN_SVG : EYE_OFF_SVG;
          btn.style.opacity = visible ? "1" : "0.5";
        }
      };
      if (btn && !btn.dataset.visBound) {
        btn.dataset.visBound = "1";
        btn.addEventListener("click", () => {
          const s = ensureDispatchSettings();
          s[settingsKey] = s[settingsKey] === false;
          persistAppState();
          sync();
        });
      }
      sync();
    };

    bindSectionVisibilityToggle("btn-vis-docs", "docs-glp-card", "documentsVisible");
    bindSectionVisibilityToggle("btn-vis-normativa", "normativa-card", "normativaVisible");
    bindSectionVisibilityToggle("btn-vis-autorizaciones", "autorizaciones-card", "autorizacionesVisible");

    // --- Autorizaciones, Ceses y Quites ---
    const closeAllDispatchTypeMenus = (exceptMenuId = "") => {
      [
        ["doc-types-combo-menu", "doc-types-combo-input"],
        ["normativa-types-combo-menu", "normativa-types-combo-input"],
        ["autorizaciones-types-combo-menu", "autorizaciones-types-combo-input"],
      ].forEach(([menuId, inputId]) => {
        if (menuId === exceptMenuId) return;
        const m = document.getElementById(menuId);
        const inp = document.getElementById(inputId);
        if (m) m.hidden = true;
        if (inp) inp.setAttribute("aria-expanded", "false");
      });
    };
    if (!document.body.dataset.dispatchMenusGuard) {
      document.body.dataset.dispatchMenusGuard = "1";
      document.addEventListener(
        "click",
        (e) => {
          const t = e.target;
          if (!t || typeof t.closest !== "function") return;
          if (t.closest("#doc-types-combo-wrapper")) {
            closeAllDispatchTypeMenus("doc-types-combo-menu");
          } else if (t.closest("#normativa-types-combo-wrapper")) {
            closeAllDispatchTypeMenus("normativa-types-combo-menu");
          } else if (t.closest("#autorizaciones-types-combo-wrapper")) {
            closeAllDispatchTypeMenus("autorizaciones-types-combo-menu");
          } else {
            closeAllDispatchTypeMenus("");
          }
        },
        true
      );
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeAllDispatchTypeMenus("");
      });
    }
    const DEFAULT_AUTH_TITLE = "Autorizaciones, Ceses y Quites";
    const DEFAULT_AUTH_TYPES = ["Iniciación", "Adelanto", "Exaltación", "Cese", "Quite"];
    const authSectionTitleEl = document.getElementById("autorizaciones-section-title");
    const dispatchAuthTitleInput = document.getElementById("dispatch-autorizaciones-title-input");
    const btnToggleNewAuth = document.getElementById("btn-toggle-new-autorizaciones");
    const newAuthPanel = document.getElementById("new-autorizaciones-panel");
    const authListEl = document.getElementById("documentos-autorizaciones-list");
    const authTipoEl = document.getElementById("autorizaciones-tipo");
    const authRefEl = document.getElementById("autorizaciones-referencia");
    const authAsuntoEl = document.getElementById("autorizaciones-asunto");
    const btnSaveAuth = document.getElementById("btn-save-autorizaciones");
    const authTypesCountPill = document.getElementById("autorizaciones-types-count-pill");
    const authTypesListEl = document.getElementById("autorizaciones-types-list");
    const authTypesComboWrapper = document.getElementById("autorizaciones-types-combo-wrapper");
    const authTypesComboInput = document.getElementById("autorizaciones-types-combo-input");
    const authTypesComboToggle = document.getElementById("autorizaciones-types-combo-toggle");
    const authTypesComboMenu = document.getElementById("autorizaciones-types-combo-menu");

    const ensureAuthDocs = () => {
      if (!state.tenida) return [];
      if (!Array.isArray(state.tenida.documentosAutorizaciones)) {
        state.tenida.documentosAutorizaciones = [];
      }
      return state.tenida.documentosAutorizaciones;
    };

    const ensureAuthTypes = () => {
      if (!Array.isArray(state.autorizacionesTypes)) {
        state.autorizacionesTypes = DEFAULT_AUTH_TYPES.map((name, idx) => ({
          id: `authtype-${idx}`,
          name,
        }));
      }
      return state.autorizacionesTypes;
    };

    const syncAuthTitleUI = () => {
      const s = ensureDispatchSettings();
      const title = String(s.autorizacionesTitle || "").trim() || DEFAULT_AUTH_TITLE;
      if (authSectionTitleEl) authSectionTitleEl.textContent = title;
      if (dispatchAuthTitleInput && document.activeElement !== dispatchAuthTitleInput) {
        dispatchAuthTitleInput.value = s.autorizacionesTitle ?? DEFAULT_AUTH_TITLE;
      }
    };

    if (dispatchAuthTitleInput && !dispatchAuthTitleInput.dataset.authTitleBound) {
      dispatchAuthTitleInput.dataset.authTitleBound = "1";
      const applyAuthTitle = () => {
        const s = ensureDispatchSettings();
        s.autorizacionesTitle = dispatchAuthTitleInput.value;
        persistAppState();
        syncAuthTitleUI();
      };
      dispatchAuthTitleInput.addEventListener("input", () => {
        applyCeremonialInputConversion(dispatchAuthTitleInput);
        applyAuthTitle();
      });
      attachCeremonialPasteHandler(dispatchAuthTitleInput, applyAuthTitle);
      dispatchAuthTitleInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyCeremonialInputConversion(dispatchAuthTitleInput);
          if (!dispatchAuthTitleInput.value.trim()) dispatchAuthTitleInput.value = DEFAULT_AUTH_TITLE;
          applyAuthTitle();
          dispatchAuthTitleInput.blur();
        }
      });
    }
    syncAuthTitleUI();

    const syncAuthTypeSelect = () => {
      const ordered = ensureAuthTypes().map((t) => String(t?.name || "").trim()).filter(Boolean);
      if (authTipoEl) {
        const prev = authTipoEl.value;
        authTipoEl.innerHTML = "";
        const ph = document.createElement("option");
        ph.value = "";
        ph.textContent = "Selecciona el tipo de documento...";
        ph.disabled = true;
        ph.hidden = true;
        authTipoEl.appendChild(ph);
        ordered.forEach((name) => {
          const opt = document.createElement("option");
          opt.value = name;
          opt.textContent = name;
          opt.title = name;
          authTipoEl.appendChild(opt);
        });
        authTipoEl.value = prev && ordered.includes(prev) ? prev : "";
      }
      if (authTypesCountPill) {
        const count = ensureAuthTypes().length;
        authTypesCountPill.textContent = count === 1 ? "1 registrado" : `${count} registrados`;
      }
    };

    let editingAuthTypeId = null;

    const renderAuthTypesCatalog = (skipFilter = false) => {
      syncAuthTypeSelect();
      if (!authTypesListEl) return;
      const filterKey = skipFilter ? "" : normalizeDocTypeKey(authTypesComboInput?.value || "");
      const all = ensureAuthTypes();
      const list = filterKey ? all.filter((x) => normalizeDocTypeKey(x.name).includes(filterKey)) : all;
      authTypesListEl.innerHTML = "";
      list.forEach((entry) => {
        const li = document.createElement("li");
        li.className = "dispatch-doctype-item";
        if (editingAuthTypeId === entry.id) {
          const inp = document.createElement("input");
          inp.type = "text";
          inp.className = "combo-input";
          inp.value = entry.name || "";
          inp.style.flex = "1 1 auto";
          inp.style.minWidth = "0";
          inp.addEventListener("input", () => applyCeremonialInputConversion(inp));
          attachCeremonialPasteHandler(inp, () => {});
          const saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "icon-btn icon-btn-sm check-btn";
          saveBtn.title = "Guardar";
          saveBtn.setAttribute("aria-label", "Guardar tipo");
          saveBtn.appendChild(createSvgIcon("check"));
          saveBtn.addEventListener("click", (e) => {
            e.preventDefault(); e.stopPropagation();
            const next = inp.value.trim();
            if (!next) { openAlertDialog({ title: "Nombre vacío", message: "Ingresa un nombre válido." }); return; }
            const nextKey = normalizeDocTypeKey(next);
            const dup = ensureAuthTypes().some((x) => x.id !== entry.id && normalizeDocTypeKey(x.name) === nextKey);
            if (dup) { openAlertDialog({ title: "Tipo duplicado", message: "Ya existe un tipo con ese nombre." }); return; }
            entry.name = next;
            editingAuthTypeId = null;
            persistAppState();
            renderAuthTypesCatalog();
          });
          const cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.className = "icon-btn icon-btn-sm close-btn";
          cancelBtn.title = "Cancelar";
          cancelBtn.setAttribute("aria-label", "Cancelar edición");
          cancelBtn.appendChild(createSvgIcon("close"));
          cancelBtn.addEventListener("click", (e) => {
            e.preventDefault(); e.stopPropagation();
            editingAuthTypeId = null;
            renderAuthTypesCatalog();
          });
          inp.addEventListener("keydown", (e) => {
            if (e.key === "Enter") { e.preventDefault(); saveBtn.click(); }
            else if (e.key === "Escape") { cancelBtn.click(); }
          });
          const actions = document.createElement("div");
          actions.className = "dispatch-doctype-actions";
          actions.appendChild(saveBtn);
          actions.appendChild(cancelBtn);
          li.appendChild(inp);
          li.appendChild(actions);
          setTimeout(() => inp.focus(), 0);
        } else {
          li.draggable = true;
          li.addEventListener("dragstart", (e) => {
            li.classList.add("is-dragging");
            if (e.dataTransfer) { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", entry.id); }
          });
          li.addEventListener("dragend", () => {
            li.classList.remove("is-dragging");
            authTypesListEl.querySelectorAll(".is-drag-over").forEach((el) => el.classList.remove("is-drag-over"));
          });
          li.addEventListener("dragover", (e) => { e.preventDefault(); li.classList.add("is-drag-over"); });
          li.addEventListener("dragleave", () => li.classList.remove("is-drag-over"));
          li.addEventListener("drop", (e) => {
            e.preventDefault(); e.stopPropagation(); li.classList.remove("is-drag-over");
            const draggedId = e.dataTransfer ? e.dataTransfer.getData("text/plain") : "";
            if (!draggedId || draggedId === entry.id) return;
            const arr = ensureAuthTypes();
            const fromIdx = arr.findIndex((x) => x.id === draggedId);
            const toIdx = arr.findIndex((x) => x.id === entry.id);
            if (fromIdx === -1 || toIdx === -1) return;
            const [moved] = arr.splice(fromIdx, 1);
            arr.splice(toIdx, 0, moved);
            persistAppState();
            renderAuthTypesCatalog();
          });
          const handle = document.createElement("span");
          handle.className = "dispatch-doctype-drag-handle";
          handle.textContent = "⋮⋮";
          li.appendChild(handle);
          const span = document.createElement("span");
          span.className = "dispatch-doctype-name";
          span.textContent = entry.name;
          span.style.cursor = "pointer";
          span.addEventListener("click", () => {
            if (authTypesComboInput) authTypesComboInput.value = entry.name;
            if (authTypesComboMenu) authTypesComboMenu.hidden = true;
          });
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "icon-btn icon-btn-sm edit-btn";
          editBtn.title = "Editar tipo";
          editBtn.setAttribute("aria-label", `Editar ${entry.name}`);
          editBtn.appendChild(createSvgIcon("edit"));
          editBtn.addEventListener("click", (e) => {
            e.preventDefault(); e.stopPropagation();
            editingAuthTypeId = entry.id;
            if (authTypesComboMenu) authTypesComboMenu.hidden = false;
            renderAuthTypesCatalog();
          });
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "icon-btn icon-btn-sm delete-btn";
          delBtn.title = "Eliminar tipo";
          delBtn.setAttribute("aria-label", `Eliminar ${entry.name}`);
          delBtn.appendChild(createSvgIcon("trash"));
          delBtn.addEventListener("click", (e) => {
            e.preventDefault(); e.stopPropagation();
            openConfirmDialog({
              title: "¿Eliminar tipo?",
              message: `Se eliminará “${entry.name}” del catálogo.`,
              confirmLabel: "Eliminar",
              confirmVariant: "danger",
              onConfirm: () => {
                state.autorizacionesTypes = ensureAuthTypes().filter((x) => x.id !== entry.id);
                if (editingAuthTypeId === entry.id) editingAuthTypeId = null;
                persistAppState();
                renderAuthTypesCatalog();
              },
            });
          });
          const actions = document.createElement("div");
          actions.className = "dispatch-doctype-actions";
          actions.appendChild(editBtn);
          actions.appendChild(delBtn);
          li.appendChild(span);
          li.appendChild(actions);
        }
        authTypesListEl.appendChild(li);
      });
    };

    if (authTypesComboToggle && !authTypesComboToggle.dataset.authComboBound) {
      authTypesComboToggle.dataset.authComboBound = "1";
      authTypesComboToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!authTypesComboMenu) return;
        const open = authTypesComboMenu.hidden;
        authTypesComboMenu.hidden = !open;
        if (open) renderAuthTypesCatalog(true);
      });
    }
    if (authTypesComboInput && !authTypesComboInput.dataset.authComboBound) {
      authTypesComboInput.dataset.authComboBound = "1";
      authTypesComboInput.addEventListener("focus", () => {
        if (authTypesComboMenu) authTypesComboMenu.hidden = false;
        renderAuthTypesCatalog(true);
      });
      authTypesComboInput.addEventListener("input", () => {
        applyCeremonialInputConversion(authTypesComboInput);
        if (authTypesComboMenu) authTypesComboMenu.hidden = false;
        renderAuthTypesCatalog();
      });
      authTypesComboInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          applyCeremonialInputConversion(authTypesComboInput);
          const raw = authTypesComboInput.value.replace(/\s+/g, " ").trim();
          if (!raw) return;
          const key = normalizeDocTypeKey(raw);
          const existing = ensureAuthTypes().find((x) => normalizeDocTypeKey(x.name) === key);
          if (existing) {
            authTypesComboInput.value = existing.name;
          } else {
            ensureAuthTypes().push({ id: `authtype-${Date.now()}`, name: raw });
            persistAppState();
            renderAuthTypesCatalog();
          }
          if (authTypesComboMenu) authTypesComboMenu.hidden = true;
        }
      });
    }
    if (authTypesComboWrapper && !authTypesComboWrapper.dataset.authDocClickBound) {
      authTypesComboWrapper.dataset.authDocClickBound = "1";
      document.addEventListener("click", (e) => {
        if (!authTypesComboMenu || authTypesComboMenu.hidden) return;
        if (authTypesComboWrapper.contains(e.target)) return;
        authTypesComboMenu.hidden = true;
      });
    }

    let editingAuthDocId = null;

    const renderAuthList = () => {
      if (!authListEl) return;
      const list = ensureAuthDocs();
      authListEl.hidden = list.length === 0;
      authListEl.innerHTML = "";
      list.forEach((doc) => {
        const isEditingThis = editingAuthDocId === doc.id;
        const headerLabel = `${doc.tipo || "Documento"} — ${doc.referencia || "S/N"}`;
        const item = document.createElement("div");
        item.className = "plancha-accordion-item";
        const headerRow = document.createElement("div");
        headerRow.className = "plancha-accordion-header-row";
        const headerBtn = document.createElement("button");
        headerBtn.type = "button";
        headerBtn.className = "plancha-accordion-header";
        headerBtn.setAttribute("aria-expanded", String(isEditingThis));
        const titleSpan = document.createElement("span");
        titleSpan.className = "plancha-accordion-title";
        titleSpan.textContent = headerLabel;
        headerBtn.appendChild(titleSpan);
        const body = document.createElement("div");
        body.className = "plancha-accordion-body";
        body.hidden = !isEditingThis;
        const toggleRead = () => {
          if (isEditingThis) return;
          const open = body.hidden;
          body.hidden = !open;
          headerBtn.setAttribute("aria-expanded", String(open));
        };
        headerBtn.addEventListener("click", toggleRead);
        headerRow.appendChild(headerBtn);
        const controls = document.createElement("div");
        controls.className = "plancha-header-controls";
        const odAuthLabel = document.createElement("label");
        odAuthLabel.className = "despacho-orden-dia-label";
        odAuthLabel.addEventListener("click", (ev) => ev.stopPropagation());
        const odAuthCheck = document.createElement("input");
        odAuthCheck.type = "checkbox";
        odAuthCheck.checked = Boolean(doc.pasaOrdenDia);
        odAuthCheck.addEventListener("change", (ev) => {
          ev.stopPropagation();
          doc.pasaOrdenDia = odAuthCheck.checked;
          isCurrentTenidaDirty = true;
          persistAppState();
          odAuthLabel.classList.toggle("is-checked", odAuthCheck.checked);
          if (typeof window.__syncOrdenDelDia === "function") window.__syncOrdenDelDia();
        });
        odAuthLabel.classList.toggle("is-checked", Boolean(doc.pasaOrdenDia));
        odAuthLabel.appendChild(odAuthCheck);
        odAuthLabel.appendChild(document.createTextNode("Pasa a Orden del Día"));
        controls.appendChild(odAuthLabel);
        const chevBtn = document.createElement("button");
        chevBtn.type = "button";
        chevBtn.className = "icon-btn icon-btn-sm";
        chevBtn.appendChild(createChevronSvg());
        chevBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleRead(); });
        controls.appendChild(chevBtn);
        if (isEditingThis) {
          const row = document.createElement("div");
          row.className = "doc-glp-form-row";
          const sel = document.createElement("select");
          sel.className = "combo-input doc-glp-tipo-select";
          ensureAuthTypes().forEach((t) => {
            const opt = document.createElement("option");
            opt.value = t.name;
            opt.textContent = t.name;
            sel.appendChild(opt);
          });
          sel.value = doc.tipo || "";
          const refIn = document.createElement("input");
          refIn.type = "text";
          refIn.className = "combo-input doc-glp-ref-input";
          refIn.value = doc.referencia || "";
          refIn.placeholder = "Número o referencia";
          refIn.addEventListener("input", () => applyCeremonialInputConversion(refIn));
          attachCeremonialPasteHandler(refIn, () => {});
          const asuntoIn = document.createElement("input");
          asuntoIn.type = "text";
          asuntoIn.className = "combo-input doc-glp-asunto-input";
          asuntoIn.value = doc.asunto || "";
          asuntoIn.placeholder = "Título, asunto o descripción";
          asuntoIn.addEventListener("input", () => applyCeremonialInputConversion(asuntoIn));
          attachCeremonialPasteHandler(asuntoIn, () => {});
          row.appendChild(sel); row.appendChild(refIn); row.appendChild(asuntoIn);
          body.appendChild(row);
          const saveEditBtn = document.createElement("button");
          saveEditBtn.type = "button";
          saveEditBtn.className = "icon-btn icon-btn-sm check-btn";
          saveEditBtn.title = "Guardar cambios";
          saveEditBtn.setAttribute("aria-label", "Guardar cambios");
          saveEditBtn.appendChild(createSvgIcon("check"));
          saveEditBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const tipo = String(sel.value || "").trim();
            const referencia = String(refIn.value || "").trim();
            const asunto = String(asuntoIn.value || "").trim();
            if (!tipo) { openAlertDialog({ title: "Documento incompleto", message: "Selecciona el tipo de documento." }); return; }
            if (!referencia) { openAlertDialog({ title: "Documento incompleto", message: "Ingresa el número o referencia." }); return; }
            if (!asunto) { openAlertDialog({ title: "Documento incompleto", message: "Ingresa el título, asunto o descripción." }); return; }
            doc.tipo = tipo; doc.referencia = referencia; doc.asunto = asunto;
            editingAuthDocId = null;
            isCurrentTenidaDirty = true;
            persistAppState();
            renderAuthList();
          });
          controls.appendChild(saveEditBtn);
          const cancelEditBtn = document.createElement("button");
          cancelEditBtn.type = "button";
          cancelEditBtn.className = "icon-btn icon-btn-sm close-btn";
          cancelEditBtn.title = "Cancelar edición";
          cancelEditBtn.setAttribute("aria-label", "Cancelar edición");
          cancelEditBtn.appendChild(createSvgIcon("close"));
          cancelEditBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            editingAuthDocId = null;
            renderAuthList();
          });
          controls.appendChild(cancelEditBtn);
        } else {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "icon-btn icon-btn-sm edit-btn";
          editBtn.title = "Editar documento";
          editBtn.setAttribute("aria-label", `Editar ${headerLabel}`);
          editBtn.appendChild(createSvgIcon("edit"));
          editBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            editingAuthDocId = doc.id;
            renderAuthList();
          });
          controls.appendChild(editBtn);
          const readView = document.createElement("div");
          readView.className = "plancha-readonly-view";
          [["Tipo:", doc.tipo || "—"], ["Número o referencia:", doc.referencia || "—"], ["Asunto:", doc.asunto || "—"]].forEach(([l, v]) => {
            const div = document.createElement("div");
            div.className = "plancha-readonly-line";
            const st = document.createElement("strong");
            st.className = "plancha-readonly-label";
            st.textContent = l;
            const sp = document.createElement("span");
            sp.textContent = v;
            div.appendChild(st); div.appendChild(document.createTextNode(" ")); div.appendChild(sp);
            readView.appendChild(div);
          });
          body.appendChild(readView);
        }
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "plancha-delete-btn";
        delBtn.appendChild(createSvgIcon("trash"));
        delBtn.addEventListener("click", (e) => {
          e.preventDefault(); e.stopPropagation();
          openConfirmDialog({
            title: "¿Eliminar documento?",
            message: `Se eliminará “${headerLabel}”.`,
            confirmLabel: "Eliminar",
            confirmVariant: "danger",
            onConfirm: () => {
              state.tenida.documentosAutorizaciones = ensureAuthDocs().filter((x) => x.id !== doc.id);
              if (editingAuthDocId === doc.id) editingAuthDocId = null;
              isCurrentTenidaDirty = true;
              persistAppState();
              renderAuthList();
              syncDespachoDesiertoUI();
            },
          });
        });
        controls.appendChild(delBtn);
        headerRow.appendChild(controls);
        item.appendChild(headerRow);
        item.appendChild(body);
        authListEl.appendChild(item);
      });
    };

    if (btnToggleNewAuth && !btnToggleNewAuth.dataset.authBound) {
      btnToggleNewAuth.dataset.authBound = "1";
      btnToggleNewAuth.addEventListener("click", () => {
        if (!newAuthPanel) return;
        const open = newAuthPanel.hidden;
        newAuthPanel.hidden = !open;
        btnToggleNewAuth.setAttribute("aria-expanded", String(open));
        btnToggleNewAuth.textContent = open ? "− Cancelar" : "+ Añadir Documento";
        if (open && authTipoEl) setTimeout(() => authTipoEl.focus(), 0);
      });
    }
    if (authRefEl && !authRefEl.dataset.authBound) {
      authRefEl.dataset.authBound = "1";
      authRefEl.addEventListener("input", () => applyCeremonialInputConversion(authRefEl));
      attachCeremonialPasteHandler(authRefEl, () => {});
    }
    if (authAsuntoEl && !authAsuntoEl.dataset.authBound) {
      authAsuntoEl.dataset.authBound = "1";
      authAsuntoEl.addEventListener("input", () => applyCeremonialInputConversion(authAsuntoEl));
      attachCeremonialPasteHandler(authAsuntoEl, () => {});
    }
    if (btnSaveAuth && !btnSaveAuth.dataset.authBound) {
      btnSaveAuth.dataset.authBound = "1";
      btnSaveAuth.addEventListener("click", () => {
        const tipo = String(authTipoEl?.value || "").trim();
        const referencia = String(authRefEl?.value || "").trim();
        const asunto = String(authAsuntoEl?.value || "").trim();
        if (!tipo) { openAlertDialog({ title: "Documento incompleto", message: "Selecciona el tipo de documento." }); return; }
        if (!referencia) { openAlertDialog({ title: "Documento incompleto", message: "Ingresa el número o referencia." }); return; }
        if (!asunto) { openAlertDialog({ title: "Documento incompleto", message: "Ingresa el título, asunto o descripción." }); return; }
        ensureAuthDocs().push({ id: `autorizacion-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, tipo, referencia, asunto });
        isCurrentTenidaDirty = true;
        persistAppState();
        if (authTipoEl) authTipoEl.value = "";
        if (authRefEl) authRefEl.value = "";
        if (authAsuntoEl) authAsuntoEl.value = "";
        if (newAuthPanel) newAuthPanel.hidden = true;
        if (btnToggleNewAuth) { btnToggleNewAuth.setAttribute("aria-expanded", "false"); btnToggleNewAuth.textContent = "+ Añadir Documento"; }
        renderAuthList();
        syncDespachoDesiertoUI();
      });
    }

    renderAuthTypesCatalog();
    renderAuthList();

    // --- INFORMES Y PEDIDOS (Catálogos configurables + formularios) ---
    const getInformesTypes = () => {
      if (!Array.isArray(state.informesTypes) || state.informesTypes.length === 0) {
        state.informesTypes = [
          { id: "pasar-grado-superior", name: "Pasar a grado superior" },
          { id: "lectura-tema", name: "Lectura de un tema" },
          { id: "informe", name: "Informe" },
          { id: "pedido", name: "Pedido" },
        ];
      }
      return state.informesTypes;
    };
    const getInformesTypeLabel = (tipoId) => {
      const found = getInformesTypes().find((t) => t && t.id === tipoId);
      if (found && found.name) return found.name;
      if (tipoId === "informe") return "Informe";
      if (tipoId === "lectura-tema") return "Lectura de un tema";
      if (tipoId === "pedido") return "Pedido";
      return "Pasar a grado superior";
    };
    const getInformesGrados = () => {
      if (!Array.isArray(state.informesGrados) || state.informesGrados.length === 0) {
        state.informesGrados = [
          { id: "grado-companero", name: "Compañero" },
          { id: "grado-maestro", name: "Maestro" },
        ];
      }
      return state.informesGrados;
    };
    const getInformesActividades = () => {
      if (!Array.isArray(state.informesActividades) || state.informesActividades.length === 0) {
        state.informesActividades = [
          { id: "act-trazado", name: "Trazado" },
          { id: "act-trabajo-1", name: "Trabajo 1" },
          { id: "act-trabajo-2", name: "Trabajo 2" },
        ];
      }
      return state.informesActividades;
    };
    const fillSelectFromCatalog = (selectEl, items, placeholder, selectedVal = "") => {
      if (!selectEl) return;
      const prev = selectedVal || selectEl.value || "";
      selectEl.innerHTML = "";
      if (placeholder) {
        const ph = document.createElement("option");
        ph.value = "";
        ph.textContent = placeholder;
        ph.disabled = true;
        ph.hidden = true;
        selectEl.appendChild(ph);
      }
      const values = new Set();
      items.forEach((it) => {
        if (!it || !it.name) return;
        const opt = document.createElement("option");
        opt.value = it.name;
        opt.textContent = it.name;
        selectEl.appendChild(opt);
        values.add(it.name);
      });
      if (prev && values.has(prev)) {
        selectEl.value = prev;
      } else if (placeholder) {
        selectEl.value = "";
      }
    };
    const toggleInformesSilencioEl = document.getElementById("toggle-informes-silencio");
    const btnInformesAdd = document.getElementById("btn-informes-add");
    const informesAddWrapper = document.getElementById("informes-add-wrapper");
    const informesAddMenu = document.getElementById("informes-add-menu");
    const informesGradoPanel = document.getElementById("informes-grado-panel");
    const syncInformesTypeLabels = () => {
      const gLbl = document.getElementById("informes-grado-type-label");
      const tLbl = document.getElementById("informes-tema-type-label");
      const iLbl = document.getElementById("informes-informe-type-label");
      const pLbl = document.getElementById("informes-pedido-type-label");
      if (gLbl) gLbl.textContent = getInformesTypeLabel("pasar-grado-superior");
      if (tLbl) tLbl.textContent = getInformesTypeLabel("lectura-tema");
      if (iLbl) iLbl.textContent = getInformesTypeLabel("informe");
      if (pLbl) pLbl.textContent = getInformesTypeLabel("pedido");
    };
    const renderInformesAddMenu = () => {
      if (!informesAddMenu) return;
      informesAddMenu.innerHTML = "";
      getInformesTypes().forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "informes-add-menu-item";
        b.setAttribute("role", "menuitem");
        b.dataset.informesAction = t.id;
        b.textContent = t.name;
        informesAddMenu.appendChild(b);
      });
      syncInformesTypeLabels();
    };
    const closeAllInformesPanels = () => {
      const gp = document.getElementById("informes-grado-panel");
      const tp = document.getElementById("informes-tema-panel");
      const ip = document.getElementById("informes-informe-panel");
      const pp = document.getElementById("informes-pedido-panel");
      if (gp) gp.hidden = true;
      if (tp) tp.hidden = true;
      if (ip) ip.hidden = true;
      if (pp) pp.hidden = true;
      if (informesAddMenu) informesAddMenu.hidden = true;
      if (btnInformesAdd) btnInformesAdd.setAttribute("aria-expanded", "false");
    };
    const bindSimpleMasterCatalog = ({
      listId,
      addInputId,
      addBtnId,
      getList,
      setList,
      prefix,
      onChange,
      allowAdd = true,
      allowDelete = true,
    }) => {
      const listEl = document.getElementById(listId);
      const addInput = addInputId ? document.getElementById(addInputId) : null;
      const addBtn = addBtnId ? document.getElementById(addBtnId) : null;
      if (!listEl) return;
      let editingId = null;

      const render = () => {
        const items = getList();
        listEl.innerHTML = "";
        items.forEach((item) => {
          const li = document.createElement("li");
          li.className = "doc-type-master-item";
          li.style.display = "flex";
          li.style.alignItems = "center";
          li.style.gap = "0.5rem";
          li.style.padding = "0.35rem 0.5rem";

          if (editingId === item.id) {
            const inp = document.createElement("input");
            inp.type = "text";
            inp.className = "combo-input";
            inp.style.flex = "1 1 auto";
            inp.value = item.name;
            const commitEdit = () => {
              const nextName = String(inp.value || "").trim();
              if (!nextName) {
                openAlertDialog({ title: "Valor requerido", message: "El nombre no puede estar vacío." });
                return;
              }
              const key = normalizeDocTypeKey(nextName);
              const dup = getList().some(
                (x) => x.id !== item.id && normalizeDocTypeKey(x.name) === key
              );
              if (dup) {
                openAlertDialog({ title: "Duplicado", message: "Ya existe una opción con ese nombre." });
                return;
              }
              const next = getList().map((x) => (x.id === item.id ? { ...x, name: nextName } : x));
              setList(next);
              editingId = null;
              persistAppState();
              render();
              if (onChange) onChange();
            };
            inp.addEventListener("keydown", (ev) => {
              if (ev.key === "Enter") {
                ev.preventDefault();
                ev.stopPropagation();
                commitEdit();
              } else if (ev.key === "Escape") {
                ev.preventDefault();
                ev.stopPropagation();
                editingId = null;
                render();
              }
            });
            const saveB = document.createElement("button");
            saveB.type = "button";
            saveB.className = "icon-btn icon-btn-sm check-btn";
            saveB.title = "Guardar";
            saveB.appendChild(createSvgIcon("check"));
            saveB.addEventListener("click", commitEdit);
            const cancelB = document.createElement("button");
            cancelB.type = "button";
            cancelB.className = "icon-btn icon-btn-sm close-btn";
            cancelB.title = "Cancelar";
            cancelB.appendChild(createSvgIcon("close"));
            cancelB.addEventListener("click", () => {
              editingId = null;
              render();
            });
            li.appendChild(inp);
            li.appendChild(saveB);
            li.appendChild(cancelB);
          } else {
            const span = document.createElement("span");
            span.style.flex = "1 1 auto";
            span.textContent = item.name;
            const editB = document.createElement("button");
            editB.type = "button";
            editB.className = "icon-btn icon-btn-sm edit-btn";
            editB.title = "Editar";
            editB.appendChild(createSvgIcon("edit"));
            editB.addEventListener("click", () => {
              editingId = item.id;
              render();
            });
            li.appendChild(span);
            li.appendChild(editB);
            if (allowDelete) {
              const delB = document.createElement("button");
              delB.type = "button";
              delB.className = "icon-btn icon-btn-sm cancel-btn";
              delB.title = "Eliminar";
              delB.appendChild(createSvgIcon("trash"));
              delB.addEventListener("click", () => {
                const next = getList().filter((x) => x.id !== item.id);
                setList(next);
                persistAppState();
                render();
                if (onChange) onChange();
              });
              li.appendChild(delB);
            }
          }
          listEl.appendChild(li);
        });
      };

      if (allowAdd && addBtn && addInput && !addBtn.dataset.infCatBound) {
        addBtn.dataset.infCatBound = "1";
        addBtn.addEventListener("click", () => {
          const name = String(addInput.value || "").trim();
          if (!name) {
            openAlertDialog({ title: "Valor requerido", message: "Escribe un nombre antes de agregar." });
            return;
          }
          const key = normalizeDocTypeKey(name);
          if (getList().some((x) => normalizeDocTypeKey(x.name) === key)) {
            openAlertDialog({ title: "Duplicado", message: "Ya existe una opción con ese nombre." });
            return;
          }
          const next = [
            ...getList(),
            { id: `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name },
          ];
          setList(next);
          addInput.value = "";
          persistAppState();
          render();
          if (onChange) onChange();
        });
      }
      render();
    };
    const informesPersonaWrapper = document.getElementById("informes-persona-wrapper");
    const informesPersonaInput = document.getElementById("informes-persona-input");
    const informesPersonaToggle = document.getElementById("informes-persona-toggle");
    const informesPersonaListbox = document.getElementById("informes-persona-listbox");
    let selectedInformePersonaId = "";
    const getPersonInitials = (name) =>
      String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("") || "?";

    const renderInformesPersonaListbox = (query = "") => {
      if (!informesPersonaListbox) return;
      informesPersonaListbox.innerHTML = "";
      const qKey = normalizeDocTypeKey(query);
      const seen = new Set();
      const people = (Array.isArray(state.registered) ? state.registered : [])
        .filter((p) => p && p.id && p.name && !seen.has(p.id) && (seen.add(p.id), true))
        .filter((p) => !qKey || normalizeDocTypeKey(p.name).includes(qKey))
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "es", { sensitivity: "base" }));
      if (people.length === 0) {
        const empty = document.createElement("li");
        empty.className = "combo-empty";
        empty.textContent = "No se encontraron miembros.";
        informesPersonaListbox.appendChild(empty);
        return;
      }
      people.forEach((p) => {
        const li = document.createElement("li");
        li.className = "informes-persona-option";
        li.setAttribute("role", "option");
        const av = document.createElement("span");
        av.className = "informes-persona-avatar";
        av.textContent = getPersonInitials(p.name);
        const nm = document.createElement("span");
        nm.textContent = p.name;
        li.appendChild(av);
        li.appendChild(nm);
        li.addEventListener("click", () => {
          selectedInformePersonaId = p.id;
          if (informesPersonaInput) informesPersonaInput.value = p.name;
          informesPersonaListbox.hidden = true;
          if (informesPersonaInput) informesPersonaInput.setAttribute("aria-expanded", "false");
        });
        informesPersonaListbox.appendChild(li);
      });
    };

    if (informesPersonaToggle && !informesPersonaToggle.dataset.infPersonaBound) {
      informesPersonaToggle.dataset.infPersonaBound = "1";
      informesPersonaToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!informesPersonaListbox) return;
        const open = informesPersonaListbox.hidden;
        informesPersonaListbox.hidden = !open;
        if (informesPersonaInput) informesPersonaInput.setAttribute("aria-expanded", String(open));
        if (open) renderInformesPersonaListbox("");
      });
    }
    if (informesPersonaInput && !informesPersonaInput.dataset.infPersonaBound) {
      informesPersonaInput.dataset.infPersonaBound = "1";
      informesPersonaInput.addEventListener("focus", () => {
        if (informesPersonaListbox) informesPersonaListbox.hidden = false;
        informesPersonaInput.setAttribute("aria-expanded", "true");
        renderInformesPersonaListbox("");
      });
      informesPersonaInput.addEventListener("input", () => {
        selectedInformePersonaId = "";
        if (informesPersonaListbox) informesPersonaListbox.hidden = false;
        renderInformesPersonaListbox(informesPersonaInput.value);
      });
    }
    if (informesPersonaWrapper && !informesPersonaWrapper.dataset.infPersonaDocBound) {
      informesPersonaWrapper.dataset.infPersonaDocBound = "1";
      document.addEventListener("click", (e) => {
        if (!informesPersonaListbox || informesPersonaListbox.hidden) return;
        if (informesPersonaWrapper.contains(e.target)) return;
        informesPersonaListbox.hidden = true;
        if (informesPersonaInput) informesPersonaInput.setAttribute("aria-expanded", "false");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && informesPersonaListbox && !informesPersonaListbox.hidden) {
          informesPersonaListbox.hidden = true;
          if (informesPersonaInput) informesPersonaInput.setAttribute("aria-expanded", "false");
        }
      });
    }
    const informesGradoDestino = document.getElementById("informes-grado-destino");
    const btnSaveInformesGrado = document.getElementById("btn-save-informes-grado");
    const btnCancelInformesGrado = document.getElementById("btn-cancel-informes-grado");
    const informesEstadoAceptado = document.getElementById("informes-estado-aceptado");
    const informesEstadoPosponer = document.getElementById("informes-estado-posponer");
    const informesFechaPosposicion = document.getElementById("informes-fecha-posposicion");
    const informesListEl = document.getElementById("informes-pedidos-list");

    const syncNewInformeEstadoUI = () => {
      const isPosponer = Boolean(informesEstadoPosponer?.checked);
      if (informesFechaPosposicion) {
        informesFechaPosposicion.hidden = !isPosponer;
        if (!isPosponer) informesFechaPosposicion.value = "";
      }
    };
    if (informesEstadoAceptado && !informesEstadoAceptado.dataset.infEstBound) {
      informesEstadoAceptado.dataset.infEstBound = "1";
      informesEstadoAceptado.addEventListener("change", syncNewInformeEstadoUI);
    }
    if (informesEstadoPosponer && !informesEstadoPosponer.dataset.infEstBound) {
      informesEstadoPosponer.dataset.infEstBound = "1";
      informesEstadoPosponer.addEventListener("change", syncNewInformeEstadoUI);
    }
    const formatInformeFecha = (iso) => {
      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
      const [y, m, d] = iso.split("-");
      return `${d}/${m}/${y}`;
    };
    const isValidIsoDate4 = (iso) => {
      if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
      const [y, m, d] = iso.split("-").map(Number);
      if (y < 1000 || y > 9999 || m < 1 || m > 12 || d < 1 || d > 31) return false;
      const dt = new Date(Date.UTC(y, m - 1, d));
      return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
    };

    const ensureInformesPedidos = () => {
      if (!state.tenida) return [];
      if (!Array.isArray(state.tenida.informesPedidos)) state.tenida.informesPedidos = [];
      return state.tenida.informesPedidos;
    };

    const fillPersonaOptions = (selectEl, selectedId = "") => {
      if (!selectEl) return;
      selectEl.innerHTML = "";
      const ph = document.createElement("option");
      ph.value = "";
      ph.textContent = "Selecciona una persona...";
      ph.disabled = true;
      ph.hidden = true;
      selectEl.appendChild(ph);
      const seen = new Set();
      (Array.isArray(state.registered) ? state.registered : [])
        .filter((p) => p && p.id && p.name && !seen.has(p.id) && (seen.add(p.id), true))
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "es", { sensitivity: "base" }))
        .forEach((p) => {
          const opt = document.createElement("option");
          opt.value = p.id;
          opt.textContent = p.name;
          selectEl.appendChild(opt);
        });
      selectEl.value = selectedId && seen.has(selectedId) ? selectedId : "";
    };

    const syncInformesSilencioUI = () => {
      const hasRecords =
        Array.isArray(state.tenida?.informesPedidos) &&
        state.tenida.informesPedidos.length > 0;
      if (hasRecords && state.tenida?.informesSilencio) {
        state.tenida.informesSilencio = false;
        persistAppState();
      }
      const isSilencio = !hasRecords && Boolean(state.tenida?.informesSilencio);
      if (toggleInformesSilencioEl) {
        toggleInformesSilencioEl.checked = isSilencio;
        toggleInformesSilencioEl.disabled = hasRecords;
        const lbl = toggleInformesSilencioEl.closest(".despacho-desierto-label");
        if (lbl) lbl.classList.toggle("is-disabled", hasRecords);
      }
      if (btnInformesAdd) btnInformesAdd.disabled = isSilencio;
      if (isSilencio) {
        closeAllInformesPanels();
      }
    };

    let editingInformeId = null;

    const renderInformesList = () => {
      if (!informesListEl) return;
      const list = ensureInformesPedidos();
      informesListEl.hidden = list.length === 0;
      informesListEl.innerHTML = "";
      list.forEach((item, idx) => {
        const isEditing = editingInformeId === item.id;
        const isTema = item.tipo === "lectura-tema";
        const isInforme = item.tipo === "informe" || item.tipo === "pedido";
        const row = document.createElement("div");
        row.className = "plancha-accordion-item";
        const headerRow = document.createElement("div");
        headerRow.className = "plancha-accordion-header-row";
        headerRow.style.padding = "10px 12px";

        if (isEditing) {
          headerRow.classList.add("informes-edit-fieldset");
          const typeBadge = document.createElement("div");
          typeBadge.className = "informes-form-type-badge";
          typeBadge.textContent = getInformesTypeLabel(item.tipo);
          headerRow.style.flexDirection = "column";
          headerRow.style.alignItems = "stretch";
          headerRow.appendChild(typeBadge);
          const editRow = document.createElement("div");
          editRow.className = "informes-grado-row";
          const pSel = document.createElement("select");
          pSel.className = "combo-input";
          pSel.style.flex = "0 1 280px";
          pSel.style.minWidth = "200px";
          pSel.style.maxWidth = "320px";
          fillPersonaOptions(pSel, item.personaId);

          let gSel = null;
          let aSel = null;
          let tIn = null;
          let cTa = null;
          if (isInforme) {
            tIn = document.createElement("input");
            tIn.type = "text";
            tIn.className = "combo-input";
            tIn.style.flex = "1 1 200px";
            tIn.style.minWidth = "160px";
            tIn.style.maxWidth = "320px";
            tIn.placeholder = "TEMA";
            tIn.value = item.tema || "";
            tIn.addEventListener("input", () => applyCeremonialInputConversion(tIn));
            attachCeremonialPasteHandler(tIn, () => {});
            cTa = document.createElement("textarea");
            cTa.className = "plancha-contenido-textarea";
            cTa.rows = 3;
            cTa.style.width = "100%";
            cTa.style.marginTop = "6px";
            cTa.value = item.contenido || "• ";
            cTa.addEventListener("input", () => applyCeremonialInputConversion(cTa));
            attachCeremonialPasteHandler(cTa, () => {});
            cTa.addEventListener("keydown", (ev) => {
              if (ev.key === "Enter") {
                ev.preventDefault();
                const pos = cTa.selectionStart ?? cTa.value.length;
                cTa.value = cTa.value.slice(0, pos) + "\n• " + cTa.value.slice(cTa.selectionEnd ?? pos);
                cTa.selectionStart = cTa.selectionEnd = pos + 3;
              }
            });
          } else if (isTema) {
            aSel = document.createElement("select");
            aSel.className = "combo-input informes-grado-select";
            fillSelectFromCatalog(aSel, getInformesActividades(), "Actividad", item.actividad || "");
            aSel.value = item.actividad || "";

            tIn = document.createElement("input");
            tIn.type = "text";
            tIn.className = "combo-input";
            tIn.style.flex = "1 1 200px";
            tIn.style.minWidth = "160px";
            tIn.style.maxWidth = "320px";
            tIn.placeholder = "TEMA";
            tIn.value = item.tema || "";
            tIn.addEventListener("input", () => applyCeremonialInputConversion(tIn));
            attachCeremonialPasteHandler(tIn, () => {});
          } else {
            gSel = document.createElement("select");
            gSel.className = "combo-input informes-grado-select";
            fillSelectFromCatalog(gSel, getInformesGrados(), "Grado", item.gradoDestino || "");
            gSel.value = item.gradoDestino || "";
          }

          let lOrd = null;
          let cOrd = null;
          if (isInforme) {
            cOrd = document.createElement("input");
            cOrd.type = "checkbox";
            cOrd.checked = item.estado === "aceptado";
            lOrd = document.createElement("label");
            lOrd.className = "trazado-radio-label";
            lOrd.appendChild(cOrd);
            lOrd.appendChild(document.createTextNode("Pasa a Orden del Día"));
          }
          const rName = `edit-informe-estado-${item.id}`;
          const rAc = document.createElement("input");
          rAc.type = "radio"; rAc.name = rName; rAc.value = "aceptado"; rAc.checked = item.estado === "aceptado";
          const lAc = document.createElement("label"); lAc.className = "trazado-radio-label";
          lAc.appendChild(rAc); lAc.appendChild(document.createTextNode("Pasa a Orden del Día."));
          const rPo = document.createElement("input");
          rPo.type = "radio"; rPo.name = rName; rPo.value = "posponer"; rPo.checked = item.estado === "posponer";
          const lPo = document.createElement("label"); lPo.className = "trazado-radio-label informe-status-postpone";
          lPo.appendChild(rPo); lPo.appendChild(document.createTextNode("Se posterga hasta el:"));
          const fIn = document.createElement("input");
          fIn.type = "date"; fIn.className = "combo-input informes-fecha-input";
          fIn.min = "1000-01-01"; fIn.max = "9999-12-31";
          fIn.value = item.estado === "posponer" ? (item.fechaPosposicion || "") : "";
          fIn.hidden = !rPo.checked;
          const syncEditF = () => { fIn.hidden = !rPo.checked; if (!rPo.checked) fIn.value = ""; };
          rAc.addEventListener("change", syncEditF);
          rPo.addEventListener("change", syncEditF);
          lPo.appendChild(fIn);

          const saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "icon-btn icon-btn-sm check-btn";
          saveBtn.style.marginLeft = "auto";
          saveBtn.title = "Guardar cambios";
          saveBtn.appendChild(createSvgIcon("check"));
          saveBtn.addEventListener("click", () => {
            const pid = String(pSel.value || "").trim();
            if (!pid) { openAlertDialog({ title: "Pedido incompleto", message: "Selecciona un miembro." }); return; }
            const nextEstado = rAc.checked ? "aceptado" : rPo.checked ? "posponer" : "";
            const nextFecha = nextEstado === "posponer" ? String(fIn.value || "").trim() : "";
            if (nextEstado === "posponer" && !isValidIsoDate4(nextFecha)) {
              openAlertDialog({ title: "Fecha inválida", message: "Ingresa una fecha válida con año de exactamente 4 dígitos." });
              return;
            }
            if (isInforme) {
              const tm = String(tIn?.value || "").trim();
              if (!tm) { openAlertDialog({ title: "Pedido incompleto", message: "Escribe el tema." }); return; }
              const cleanBullets = normalizeInformeBullets(cTa?.value || "");
              if (!cleanBullets) {
                openAlertDialog({ title: "Contenido requerido", message: "Escribe al menos una viñeta con el contenido del informe." });
                return;
              }
              item.tema = tm;
              item.contenido = cleanBullets;
              item.estado = cOrd?.checked ? "aceptado" : "no-confirmado";
              item.fechaPosposicion = "";
            } else if (isTema) {
              const act = String(aSel?.value || "").trim();
              const tm = String(tIn?.value || "").trim();
              if (!act) { openAlertDialog({ title: "Pedido incompleto", message: "Selecciona una actividad." }); return; }
              if (!tm) { openAlertDialog({ title: "Pedido incompleto", message: "Escribe el tema." }); return; }
              item.actividad = act;
              item.tema = tm;
            } else {
              const g = String(gSel?.value || "").trim();
              if (!g) { openAlertDialog({ title: "Pedido incompleto", message: "Selecciona Compañero o Maestro." }); return; }
              item.gradoDestino = g;
            }
            const pObj = (state.registered || []).find((p) => p && p.id === pid);
            item.personaId = pid;
            item.personaNombre = pObj ? pObj.name : item.personaNombre;
            if (!isInforme) {
              item.estado = nextEstado;
              item.fechaPosposicion = nextFecha;
            }
            editingInformeId = null;
            isCurrentTenidaDirty = true;
            if (typeof window.__syncOrdenDelDia === "function") window.__syncOrdenDelDia();
            persistAppState();
            renderInformesList();
          });
          const cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.className = "icon-btn icon-btn-sm close-btn";
          cancelBtn.title = "Cancelar edición";
          cancelBtn.appendChild(createSvgIcon("close"));
          cancelBtn.addEventListener("click", () => {
            editingInformeId = null;
            renderInformesList();
          });
          editRow.appendChild(pSel);
          if (isInforme) {
            editRow.appendChild(tIn);
            editRow.appendChild(lOrd);
          } else if (isTema) {
            editRow.appendChild(aSel);
            editRow.appendChild(tIn);
            editRow.appendChild(lAc);
            editRow.appendChild(lPo);
          } else {
            editRow.appendChild(gSel);
            editRow.appendChild(lAc);
            editRow.appendChild(lPo);
          }
          editRow.appendChild(saveBtn);
          editRow.appendChild(cancelBtn);
          headerRow.appendChild(editRow);
          if (isInforme && cTa) {
            headerRow.style.flexDirection = "column";
            headerRow.style.alignItems = "stretch";
            headerRow.appendChild(cTa);
          }
        } else {
          const info = document.createElement("div");
          info.style.flex = "1 1 auto";
          info.style.minWidth = "0";
          const top = document.createElement("div");
          top.style.fontWeight = "600";
          top.textContent = `${idx + 1}. ${getInformesTypeLabel(item.tipo)}`;
          const sub = document.createElement("div");
          sub.style.fontSize = "0.9rem";
          sub.style.color = "var(--text-muted, #475569)";
          sub.textContent = isInforme
            ? (item.personaNombre || "—")
            : isTema
              ? `${item.personaNombre || "—"} — ${item.actividad || "—"}`
              : `${item.personaNombre || "—"} — ${item.gradoDestino || "—"}`;
          info.appendChild(top);
          info.appendChild(sub);
          if ((isTema || isInforme) && item.tema) {
            const tLine = document.createElement("div");
            tLine.style.fontSize = "0.88rem";
            tLine.style.marginTop = "2px";
            tLine.textContent = `TEMA: ${item.tema}`;
            info.appendChild(tLine);
          }
          if (isInforme && item.contenido) {
            const cDiv = document.createElement("div");
            cDiv.style.fontSize = "0.86rem";
            cDiv.style.marginTop = "4px";
            cDiv.style.whiteSpace = "pre-wrap";
            cDiv.textContent = item.contenido;
            info.appendChild(cDiv);
          }
          headerRow.appendChild(info);

          const controls = document.createElement("div");
          controls.className = "plancha-header-controls";
          if (item.estado === "aceptado") {
            const b = document.createElement("span");
            b.className = "informes-estado-badge is-aceptado";
            b.textContent = "Pasa a Orden del Día.";
            controls.appendChild(b);
          } else if (item.estado === "posponer") {
            const b = document.createElement("span");
            b.className = "informes-estado-badge is-posponer";
            const fd = formatInformeFecha(item.fechaPosposicion);
            b.textContent = fd ? `Se posterga hasta el: ${fd}` : "Se posterga hasta el:";
            controls.appendChild(b);
          } else {
            const b = document.createElement("span");
            b.className = "informes-estado-badge is-no-confirmado";
            b.textContent = "No confirmado.";
            controls.appendChild(b);
          }
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "icon-btn icon-btn-sm edit-btn";
          editBtn.title = "Editar pedido";
          editBtn.appendChild(createSvgIcon("edit"));
          editBtn.addEventListener("click", () => {
            editingInformeId = item.id;
            renderInformesList();
          });
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "plancha-delete-btn";
          delBtn.title = "Eliminar pedido";
          delBtn.appendChild(createSvgIcon("trash"));
          delBtn.addEventListener("click", () => {
            openConfirmDialog({
              title: "¿Eliminar pedido?",
              message: `Se eliminará el pedido de ${item.personaNombre || "esta persona"}.`,
              confirmLabel: "Eliminar",
              confirmVariant: "danger",
              onConfirm: () => {
                state.tenida.informesPedidos = ensureInformesPedidos().filter((x) => x.id !== item.id);
                if (editingInformeId === item.id) editingInformeId = null;
                isCurrentTenidaDirty = true;
                if (typeof window.__syncOrdenDelDia === "function") window.__syncOrdenDelDia();
                persistAppState();
                renderInformesList();
                syncInformesSilencioUI();
              },
            });
          });
          controls.appendChild(editBtn);
          controls.appendChild(delBtn);
          headerRow.appendChild(controls);
        }

        row.appendChild(headerRow);
        informesListEl.appendChild(row);
      });
    };

    if (toggleInformesSilencioEl && !toggleInformesSilencioEl.dataset.infBound) {
      toggleInformesSilencioEl.dataset.infBound = "1";
      toggleInformesSilencioEl.addEventListener("change", () => {
        if (!state.tenida) return;
        state.tenida.informesSilencio = toggleInformesSilencioEl.checked;
        isCurrentTenidaDirty = true;
        persistAppState();
        syncInformesSilencioUI();
      });
    }
    if (btnInformesAdd && !btnInformesAdd.dataset.infBound) {
      btnInformesAdd.dataset.infBound = "1";
      btnInformesAdd.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!informesAddMenu) return;
        const open = informesAddMenu.hidden;
        informesAddMenu.hidden = !open;
        btnInformesAdd.setAttribute("aria-expanded", String(open));
      });
    }
    if (informesAddMenu && !informesAddMenu.dataset.infBound) {
      informesAddMenu.dataset.infBound = "1";
      informesAddMenu.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-informes-action]");
        if (!btn) return;
        const action = btn.dataset.informesAction;
        closeAllInformesPanels();
        if (action === "pasar-grado-superior" && informesGradoPanel) {
          selectedInformePersonaId = "";
          if (informesPersonaInput) informesPersonaInput.value = "";
          if (informesPersonaListbox) informesPersonaListbox.hidden = true;
          fillSelectFromCatalog(informesGradoDestino, getInformesGrados(), "Grado", "");
          if (informesGradoDestino) informesGradoDestino.value = "";
          if (informesEstadoAceptado) informesEstadoAceptado.checked = false;
          if (informesEstadoPosponer) informesEstadoPosponer.checked = false;
          if (informesFechaPosposicion) { informesFechaPosposicion.value = ""; informesFechaPosposicion.hidden = true; }
          informesGradoPanel.hidden = false;
          if (informesPersonaInput) setTimeout(() => informesPersonaInput.focus(), 0);
        }
      });
    }
    if (informesAddWrapper && !informesAddWrapper.dataset.infDocBound) {
      informesAddWrapper.dataset.infDocBound = "1";
      document.addEventListener("click", (e) => {
        if (!informesAddMenu || informesAddMenu.hidden) return;
        if (informesAddWrapper.contains(e.target)) return;
        informesAddMenu.hidden = true;
        if (btnInformesAdd) btnInformesAdd.setAttribute("aria-expanded", "false");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && informesAddMenu && !informesAddMenu.hidden) {
          informesAddMenu.hidden = true;
          if (btnInformesAdd) btnInformesAdd.setAttribute("aria-expanded", "false");
        }
      });
    }
    if (btnCancelInformesGrado && !btnCancelInformesGrado.dataset.infBound) {
      btnCancelInformesGrado.dataset.infBound = "1";
      btnCancelInformesGrado.addEventListener("click", () => {
        if (informesGradoPanel) informesGradoPanel.hidden = true;
      });
    }
    if (btnSaveInformesGrado && !btnSaveInformesGrado.dataset.infBound) {
      btnSaveInformesGrado.dataset.infBound = "1";
      btnSaveInformesGrado.addEventListener("click", () => {
        const personaId = String(selectedInformePersonaId || "").trim();
        const gradoDestino = String(informesGradoDestino?.value || "").trim();
        if (!personaId) { openAlertDialog({ title: "Pedido incompleto", message: "Selecciona un miembro." }); return; }
        if (!gradoDestino) { openAlertDialog({ title: "Pedido incompleto", message: "Selecciona Compañero o Maestro." }); return; }
        const estado = informesEstadoAceptado?.checked
          ? "aceptado"
          : informesEstadoPosponer?.checked
            ? "posponer"
            : "";
        const fechaPosposicion =
          estado === "posponer" ? String(informesFechaPosposicion?.value || "").trim() : "";
        if (estado === "posponer" && !isValidIsoDate4(fechaPosposicion)) {
          openAlertDialog({ title: "Fecha inválida", message: "Ingresa una fecha válida con año de exactamente 4 dígitos." });
          return;
        }
        const pObj = (state.registered || []).find((p) => p && p.id === personaId);
        const list = ensureInformesPedidos();
        list.push({
          id: `informe-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          tipo: "pasar-grado-superior",
          personaId,
          personaNombre: pObj ? pObj.name : "",
          gradoDestino,
          estado,
          fechaPosposicion,
          orden: list.length + 1,
        });
        isCurrentTenidaDirty = true;
        persistAppState();
        selectedInformePersonaId = "";
        if (informesPersonaInput) informesPersonaInput.value = "";
        if (informesPersonaListbox) informesPersonaListbox.hidden = true;
        if (informesGradoDestino) informesGradoDestino.value = "";
        if (informesEstadoAceptado) informesEstadoAceptado.checked = false;
        if (informesEstadoPosponer) informesEstadoPosponer.checked = false;
        if (informesFechaPosposicion) { informesFechaPosposicion.value = ""; informesFechaPosposicion.hidden = true; }
        if (informesGradoPanel) informesGradoPanel.hidden = true;
        renderInformesList();
        syncInformesSilencioUI();
      });
    }

    renderInformesAddMenu();
    fillSelectFromCatalog(informesGradoDestino, getInformesGrados(), "Grado", informesGradoDestino?.value || "");
    syncInformesSilencioUI();
    renderInformesList();

    [
      { listId: "informes-types-list-pasar", typeId: "pasar-grado-superior" },
      { listId: "informes-types-list-tema", typeId: "lectura-tema" },
      { listId: "informes-types-list-informe", typeId: "informe" },
      { listId: "informes-types-list-pedido", typeId: "pedido" },
    ].forEach(({ listId, typeId }) => {
      bindSimpleMasterCatalog({
        listId,
        addInputId: null,
        addBtnId: null,
        getList: () => getInformesTypes().filter((t) => t.id === typeId),
        setList: (next) => {
          const updated = next[0];
          if (!updated) return;
          state.informesTypes = getInformesTypes().map((t) =>
            t.id === typeId ? { ...t, name: updated.name } : t
          );
        },
        prefix: "inftype",
        allowAdd: false,
        allowDelete: false,
        onChange: () => {
          renderInformesAddMenu();
          renderInformesList();
        },
      });
    });
    const closeOtherMasterDropdowns = (exceptListEl) => {
      document.querySelectorAll(".informes-master-dropdown").forEach((el) => {
        if (el !== exceptListEl) el.hidden = true;
      });
    };
    const bindCompactMasterCombobox = ({
      wrapperId,
      inputId,
      toggleId,
      listId,
      getList,
      setList,
      prefix,
      onChange,
    }) => {
      const wrapper = document.getElementById(wrapperId);
      const input = document.getElementById(inputId);
      const toggle = document.getElementById(toggleId);
      const listEl = document.getElementById(listId);
      if (!wrapper || !input || !listEl) return;
      let editingId = null;

      const render = () => {
        const items = getList();
        listEl.innerHTML = "";
        if (items.length === 0) {
          const empty = document.createElement("li");
          empty.className = "combo-empty";
          empty.textContent = "Sin opciones registradas.";
          listEl.appendChild(empty);
          return;
        }
        items.forEach((item) => {
          const li = document.createElement("li");
          li.className = "informes-master-dropdown-item";
          li.setAttribute("role", "option");

          if (editingId === item.id) {
            const inp = document.createElement("input");
            inp.type = "text";
            inp.className = "combo-input";
            inp.style.flex = "1 1 auto";
            inp.style.minWidth = "0";
            inp.style.minHeight = "32px";
            inp.value = item.name;
            inp.addEventListener("click", (ev) => ev.stopPropagation());
            const saveB = document.createElement("button");
            saveB.type = "button";
            saveB.className = "icon-btn icon-btn-sm check-btn";
            saveB.title = "Guardar";
            saveB.appendChild(createSvgIcon("check"));
            saveB.addEventListener("click", (ev) => {
              ev.stopPropagation();
              const nextName = String(inp.value || "").trim();
              if (!nextName) {
                openAlertDialog({ title: "Valor requerido", message: "El nombre no puede estar vacío." });
                return;
              }
              const key = normalizeDocTypeKey(nextName);
              if (getList().some((x) => x.id !== item.id && normalizeDocTypeKey(x.name) === key)) {
                openAlertDialog({ title: "Duplicado", message: "Ya existe una opción con ese nombre." });
                return;
              }
              setList(getList().map((x) => (x.id === item.id ? { ...x, name: nextName } : x)));
              editingId = null;
              persistAppState();
              render();
              if (onChange) onChange();
            });
            const cancelB = document.createElement("button");
            cancelB.type = "button";
            cancelB.className = "icon-btn icon-btn-sm close-btn";
            cancelB.title = "Cancelar";
            cancelB.appendChild(createSvgIcon("close"));
            cancelB.addEventListener("click", (ev) => {
              ev.stopPropagation();
              editingId = null;
              render();
            });
            li.appendChild(inp);
            li.appendChild(saveB);
            li.appendChild(cancelB);
          } else {
            const span = document.createElement("span");
            span.className = "informes-master-dropdown-label";
            span.textContent = item.name;
            span.addEventListener("click", () => {
              input.value = item.name;
              listEl.hidden = true;
              input.setAttribute("aria-expanded", "false");
            });
            const editB = document.createElement("button");
            editB.type = "button";
            editB.className = "icon-btn icon-btn-sm edit-btn";
            editB.title = "Editar";
            editB.appendChild(createSvgIcon("edit"));
            editB.addEventListener("click", (ev) => {
              ev.stopPropagation();
              editingId = item.id;
              render();
            });
            const delB = document.createElement("button");
            delB.type = "button";
            delB.className = "icon-btn icon-btn-sm cancel-btn";
            delB.title = "Eliminar";
            delB.appendChild(createSvgIcon("trash"));
            delB.addEventListener("click", (ev) => {
              ev.stopPropagation();
              openConfirmDialog({
                title: "¿Eliminar opción?",
                message: `¿Seguro que deseas eliminar “${item.name}”?`,
                confirmLabel: "Eliminar",
                confirmVariant: "danger",
                onConfirm: () => {
                  setList(getList().filter((x) => x.id !== item.id));
                  persistAppState();
                  render();
                  if (onChange) onChange();
                },
              });
            });
            li.appendChild(span);
            li.appendChild(editB);
            li.appendChild(delB);
          }
          listEl.appendChild(li);
        });
      };

      const addCurrentInput = () => {
        const name = String(input.value || "").trim();
        if (!name) return;
        const key = normalizeDocTypeKey(name);
        if (getList().some((x) => normalizeDocTypeKey(x.name) === key)) {
          openAlertDialog({ title: "Duplicado", message: "Ya existe una opción con ese nombre." });
          return;
        }
        setList([
          ...getList(),
          { id: `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name },
        ]);
        input.value = "";
        persistAppState();
        render();
        listEl.hidden = false;
        input.setAttribute("aria-expanded", "true");
        if (onChange) onChange();
      };

      if (!input.dataset.infComboBound) {
        input.dataset.infComboBound = "1";
        input.addEventListener("focus", () => {
          closeOtherMasterDropdowns(listEl);
          listEl.hidden = false;
          input.setAttribute("aria-expanded", "true");
          render();
        });
        input.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            addCurrentInput();
          } else if (ev.key === "Escape") {
            listEl.hidden = true;
            input.setAttribute("aria-expanded", "false");
          }
        });
      }
      if (toggle && !toggle.dataset.infComboBound) {
        toggle.dataset.infComboBound = "1";
        toggle.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const open = listEl.hidden;
          closeOtherMasterDropdowns(open ? listEl : null);
          listEl.hidden = !open;
          input.setAttribute("aria-expanded", String(open));
          if (open) render();
        });
      }
      if (!wrapper.dataset.infComboDocBound) {
        wrapper.dataset.infComboDocBound = "1";
        document.addEventListener("click", (ev) => {
          if (listEl.hidden) return;
          if (wrapper.contains(ev.target)) return;
          listEl.hidden = true;
          input.setAttribute("aria-expanded", "false");
        });
      }
      render();
    };

    bindCompactMasterCombobox({
      wrapperId: "informes-grado-combo-wrapper",
      inputId: "informes-grado-add-input",
      toggleId: "informes-grado-combo-toggle",
      listId: "informes-grados-list",
      getList: getInformesGrados,
      setList: (next) => { state.informesGrados = next; },
      prefix: "infgrado",
      onChange: () => {
        fillSelectFromCatalog(informesGradoDestino, getInformesGrados(), "Grado", informesGradoDestino?.value || "");
        const odGr = document.getElementById("orden-dia-manual-grado");
        fillSelectFromCatalog(odGr, getInformesGrados(), "Grado", odGr?.value || "");
        renderInformesList();
      },
    });
    bindCompactMasterCombobox({
      wrapperId: "informes-actividad-combo-wrapper",
      inputId: "informes-actividad-add-input",
      toggleId: "informes-actividad-combo-toggle",
      listId: "informes-actividades-list",
      getList: getInformesActividades,
      setList: (next) => { state.informesActividades = next; },
      prefix: "infact",
      onChange: () => {
        const ta = document.getElementById("tema-actividad");
        fillSelectFromCatalog(ta, getInformesActividades(), "Actividad", ta?.value || "");
        const odAct = document.getElementById("orden-dia-manual-actividad");
        fillSelectFromCatalog(odAct, getInformesActividades(), "Actividad", odAct?.value || "");
        renderInformesList();
      },
    });

    // --- Lectura de un tema ---
    const informesTemaPanel = document.getElementById("informes-tema-panel");
    const temaPersonaWrapper = document.getElementById("tema-persona-wrapper");
    const temaPersonaInput = document.getElementById("tema-persona-input");
    const temaPersonaToggle = document.getElementById("tema-persona-toggle");
    const temaPersonaListbox = document.getElementById("tema-persona-listbox");
    const temaActividadEl = document.getElementById("tema-actividad");
    const temaTextoEl = document.getElementById("tema-texto");
    const temaEstadoAceptado = document.getElementById("tema-estado-aceptado");
    const temaEstadoPosponer = document.getElementById("tema-estado-posponer");
    const temaFechaPosposicion = document.getElementById("tema-fecha-posposicion");
    const btnSaveTema = document.getElementById("btn-save-tema");
    const btnCancelTema = document.getElementById("btn-cancel-tema");
    let selectedTemaPersonaId = "";

    const renderTemaPersonaListbox = (query = "") => {
      if (!temaPersonaListbox) return;
      temaPersonaListbox.innerHTML = "";
      const qKey = normalizeDocTypeKey(query);
      const seen = new Set();
      const people = (Array.isArray(state.registered) ? state.registered : [])
        .filter((p) => p && p.id && p.name && !seen.has(p.id) && (seen.add(p.id), true))
        .filter((p) => !qKey || normalizeDocTypeKey(p.name).includes(qKey))
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "es", { sensitivity: "base" }));
      if (people.length === 0) {
        const empty = document.createElement("li");
        empty.className = "combo-empty";
        empty.textContent = "No se encontraron miembros.";
        temaPersonaListbox.appendChild(empty);
        return;
      }
      people.forEach((p) => {
        const li = document.createElement("li");
        li.className = "informes-persona-option";
        li.setAttribute("role", "option");
        const av = document.createElement("span");
        av.className = "informes-persona-avatar";
        av.textContent = getPersonInitials(p.name);
        const nm = document.createElement("span");
        nm.textContent = p.name;
        li.appendChild(av);
        li.appendChild(nm);
        li.addEventListener("click", () => {
          selectedTemaPersonaId = p.id;
          if (temaPersonaInput) temaPersonaInput.value = p.name;
          temaPersonaListbox.hidden = true;
          if (temaPersonaInput) temaPersonaInput.setAttribute("aria-expanded", "false");
        });
        temaPersonaListbox.appendChild(li);
      });
    };

    const syncTemaEstadoUI = () => {
      const isPos = Boolean(temaEstadoPosponer?.checked);
      if (temaFechaPosposicion) {
        temaFechaPosposicion.hidden = !isPos;
        if (!isPos) temaFechaPosposicion.value = "";
      }
    };

    if (temaEstadoAceptado && !temaEstadoAceptado.dataset.temaBound) {
      temaEstadoAceptado.dataset.temaBound = "1";
      temaEstadoAceptado.addEventListener("change", syncTemaEstadoUI);
    }
    if (temaEstadoPosponer && !temaEstadoPosponer.dataset.temaBound) {
      temaEstadoPosponer.dataset.temaBound = "1";
      temaEstadoPosponer.addEventListener("change", syncTemaEstadoUI);
    }
    if (temaTextoEl && !temaTextoEl.dataset.temaBound) {
      temaTextoEl.dataset.temaBound = "1";
      temaTextoEl.addEventListener("input", () => applyCeremonialInputConversion(temaTextoEl));
      attachCeremonialPasteHandler(temaTextoEl, () => {});
    }
    if (temaPersonaToggle && !temaPersonaToggle.dataset.temaBound) {
      temaPersonaToggle.dataset.temaBound = "1";
      temaPersonaToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!temaPersonaListbox) return;
        const open = temaPersonaListbox.hidden;
        temaPersonaListbox.hidden = !open;
        if (temaPersonaInput) temaPersonaInput.setAttribute("aria-expanded", String(open));
        if (open) renderTemaPersonaListbox("");
      });
    }
    if (temaPersonaInput && !temaPersonaInput.dataset.temaBound) {
      temaPersonaInput.dataset.temaBound = "1";
      temaPersonaInput.addEventListener("focus", () => {
        if (temaPersonaListbox) temaPersonaListbox.hidden = false;
        temaPersonaInput.setAttribute("aria-expanded", "true");
        renderTemaPersonaListbox("");
      });
      temaPersonaInput.addEventListener("input", () => {
        selectedTemaPersonaId = "";
        if (temaPersonaListbox) temaPersonaListbox.hidden = false;
        renderTemaPersonaListbox(temaPersonaInput.value);
      });
    }
    if (temaPersonaWrapper && !temaPersonaWrapper.dataset.temaDocBound) {
      temaPersonaWrapper.dataset.temaDocBound = "1";
      document.addEventListener("click", (e) => {
        if (!temaPersonaListbox || temaPersonaListbox.hidden) return;
        if (temaPersonaWrapper.contains(e.target)) return;
        temaPersonaListbox.hidden = true;
        if (temaPersonaInput) temaPersonaInput.setAttribute("aria-expanded", "false");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && temaPersonaListbox && !temaPersonaListbox.hidden) {
          temaPersonaListbox.hidden = true;
          if (temaPersonaInput) temaPersonaInput.setAttribute("aria-expanded", "false");
        }
      });
    }
    if (informesAddMenu && !informesAddMenu.dataset.temaMenuBound) {
      informesAddMenu.dataset.temaMenuBound = "1";
      informesAddMenu.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-informes-action]");
        if (!btn || btn.dataset.informesAction !== "lectura-tema") return;
        closeAllInformesPanels();
        selectedTemaPersonaId = "";
        if (temaPersonaInput) temaPersonaInput.value = "";
        if (temaPersonaListbox) temaPersonaListbox.hidden = true;
        fillSelectFromCatalog(temaActividadEl, getInformesActividades(), "Actividad", "");
        if (temaActividadEl) temaActividadEl.value = "";
        if (temaTextoEl) temaTextoEl.value = "";
        if (temaEstadoAceptado) temaEstadoAceptado.checked = false;
        if (temaEstadoPosponer) temaEstadoPosponer.checked = false;
        if (temaFechaPosposicion) { temaFechaPosposicion.value = ""; temaFechaPosposicion.hidden = true; }
        if (informesTemaPanel) informesTemaPanel.hidden = false;
        if (temaPersonaInput) setTimeout(() => temaPersonaInput.focus(), 0);
      });
    }
    if (btnCancelTema && !btnCancelTema.dataset.temaBound) {
      btnCancelTema.dataset.temaBound = "1";
      btnCancelTema.addEventListener("click", () => {
        if (informesTemaPanel) informesTemaPanel.hidden = true;
      });
    }
    if (btnSaveTema && !btnSaveTema.dataset.temaBound) {
      btnSaveTema.dataset.temaBound = "1";
      btnSaveTema.addEventListener("click", () => {
        const personaId = String(selectedTemaPersonaId || "").trim();
        const actividad = String(temaActividadEl?.value || "").trim();
        const tema = String(temaTextoEl?.value || "").trim();
        if (!personaId) { openAlertDialog({ title: "Pedido incompleto", message: "Selecciona un miembro." }); return; }
        if (!actividad) { openAlertDialog({ title: "Pedido incompleto", message: "Selecciona una actividad." }); return; }
        if (!tema) { openAlertDialog({ title: "Pedido incompleto", message: "Escribe el tema." }); return; }
        const estado = temaEstadoAceptado?.checked ? "aceptado" : temaEstadoPosponer?.checked ? "posponer" : "";
        const fechaPosposicion = estado === "posponer" ? String(temaFechaPosposicion?.value || "").trim() : "";
        if (estado === "posponer" && !isValidIsoDate4(fechaPosposicion)) {
          openAlertDialog({ title: "Fecha inválida", message: "Ingresa una fecha válida con año de exactamente 4 dígitos." });
          return;
        }
        const pObj = (state.registered || []).find((p) => p && p.id === personaId);
        const list = ensureInformesPedidos();
        list.push({
          id: `tema-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          tipo: "lectura-tema",
          personaId,
          personaNombre: pObj ? pObj.name : "",
          gradoDestino: "",
          actividad,
          tema,
          estado,
          fechaPosposicion,
          orden: list.length + 1,
        });
        isCurrentTenidaDirty = true;
        persistAppState();
        selectedTemaPersonaId = "";
        if (temaPersonaInput) temaPersonaInput.value = "";
        if (temaActividadEl) temaActividadEl.value = "";
        if (temaTextoEl) temaTextoEl.value = "";
        if (temaEstadoAceptado) temaEstadoAceptado.checked = false;
        if (temaEstadoPosponer) temaEstadoPosponer.checked = false;
        if (temaFechaPosposicion) { temaFechaPosposicion.value = ""; temaFechaPosposicion.hidden = true; }
        if (informesTemaPanel) informesTemaPanel.hidden = true;
        renderInformesList();
        syncInformesSilencioUI();
      });
    }

    // --- Informe ---
    const informesInfPanel = document.getElementById("informes-informe-panel");
    const infPersonaWrapper = document.getElementById("inf-persona-wrapper");
    const infPersonaInput = document.getElementById("inf-persona-input");
    const infPersonaToggle = document.getElementById("inf-persona-toggle");
    const infPersonaListbox = document.getElementById("inf-persona-listbox");
    const infTemaEl = document.getElementById("inf-tema");
    const infContenidoTa = document.getElementById("inf-contenido-textarea");
    const infEstadoOrdenDia = document.getElementById("inf-estado-orden-dia");
    const btnSaveInf = document.getElementById("btn-save-inf");
    const btnCancelInf = document.getElementById("btn-cancel-inf");
    let selectedInfPersonaId = "";

    const normalizeSentencePunctuation = (raw) => {
      const cleaned = String(raw || "").trimEnd();
      if (!cleaned.trim()) return "";
      if (/[.!¡?¿:;…]$/.test(cleaned)) return cleaned;
      const lastToken = cleaned.split(/\s+/).pop() || "";
      if (/^(https?:\/\/|www\.)/i.test(lastToken) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lastToken)) {
        return cleaned;
      }
      return `${cleaned}.`;
    };

    const normalizeInformeBullets = (raw) =>
      String(raw || "")
        .split(/\r?\n/)
        .map((line) => line.replace(/^\s*•\s*/, "").trim())
        .filter(Boolean)
        .map((line) => `• ${normalizeSentencePunctuation(line)}`)
        .join("\n");

    const renderInfPersonaListbox = (query = "") => {
      if (!infPersonaListbox) return;
      infPersonaListbox.innerHTML = "";
      const qKey = normalizeDocTypeKey(query);
      const seen = new Set();
      const people = (Array.isArray(state.registered) ? state.registered : [])
        .filter((p) => p && p.id && p.name && !seen.has(p.id) && (seen.add(p.id), true))
        .filter((p) => !qKey || normalizeDocTypeKey(p.name).includes(qKey))
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "es", { sensitivity: "base" }));
      if (people.length === 0) {
        const empty = document.createElement("li");
        empty.className = "combo-empty";
        empty.textContent = "No se encontraron miembros.";
        infPersonaListbox.appendChild(empty);
        return;
      }
      people.forEach((p) => {
        const li = document.createElement("li");
        li.className = "informes-persona-option";
        li.setAttribute("role", "option");
        const av = document.createElement("span");
        av.className = "informes-persona-avatar";
        av.textContent = getPersonInitials(p.name);
        const nm = document.createElement("span");
        nm.textContent = p.name;
        li.appendChild(av);
        li.appendChild(nm);
        li.addEventListener("click", () => {
          selectedInfPersonaId = p.id;
          if (infPersonaInput) infPersonaInput.value = p.name;
          infPersonaListbox.hidden = true;
          if (infPersonaInput) infPersonaInput.setAttribute("aria-expanded", "false");
        });
        infPersonaListbox.appendChild(li);
      });
    };

    if (infTemaEl && !infTemaEl.dataset.infEstBound) {
      infTemaEl.dataset.infEstBound = "1";
      infTemaEl.addEventListener("input", () => applyCeremonialInputConversion(infTemaEl));
      attachCeremonialPasteHandler(infTemaEl, () => {});
    }
    if (infContenidoTa && !infContenidoTa.dataset.infEstBound) {
      infContenidoTa.dataset.infEstBound = "1";
      infContenidoTa.addEventListener("input", () => applyCeremonialInputConversion(infContenidoTa));
      attachCeremonialPasteHandler(infContenidoTa, () => {});
      infContenidoTa.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const pos = infContenidoTa.selectionStart ?? infContenidoTa.value.length;
          infContenidoTa.value =
            infContenidoTa.value.slice(0, pos) +
            "\n• " +
            infContenidoTa.value.slice(infContenidoTa.selectionEnd ?? pos);
          infContenidoTa.selectionStart = infContenidoTa.selectionEnd = pos + 3;
        }
      });
    }
    if (infPersonaToggle && !infPersonaToggle.dataset.infEstBound) {
      infPersonaToggle.dataset.infEstBound = "1";
      infPersonaToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!infPersonaListbox) return;
        const open = infPersonaListbox.hidden;
        infPersonaListbox.hidden = !open;
        if (infPersonaInput) infPersonaInput.setAttribute("aria-expanded", String(open));
        if (open) renderInfPersonaListbox("");
      });
    }
    if (infPersonaInput && !infPersonaInput.dataset.infEstBound) {
      infPersonaInput.dataset.infEstBound = "1";
      infPersonaInput.addEventListener("focus", () => {
        if (infPersonaListbox) infPersonaListbox.hidden = false;
        infPersonaInput.setAttribute("aria-expanded", "true");
        renderInfPersonaListbox("");
      });
      infPersonaInput.addEventListener("input", () => {
        selectedInfPersonaId = "";
        if (infPersonaListbox) infPersonaListbox.hidden = false;
        renderInfPersonaListbox(infPersonaInput.value);
      });
    }
    if (infPersonaWrapper && !infPersonaWrapper.dataset.infDocBound) {
      infPersonaWrapper.dataset.infDocBound = "1";
      document.addEventListener("click", (e) => {
        if (!infPersonaListbox || infPersonaListbox.hidden) return;
        if (infPersonaWrapper.contains(e.target)) return;
        infPersonaListbox.hidden = true;
        if (infPersonaInput) infPersonaInput.setAttribute("aria-expanded", "false");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && infPersonaListbox && !infPersonaListbox.hidden) {
          infPersonaListbox.hidden = true;
          if (infPersonaInput) infPersonaInput.setAttribute("aria-expanded", "false");
        }
      });
    }
    if (informesAddMenu && !informesAddMenu.dataset.infMenuBound) {
      informesAddMenu.dataset.infMenuBound = "1";
      informesAddMenu.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-informes-action]");
        if (!btn || btn.dataset.informesAction !== "informe") return;
        closeAllInformesPanels();
        selectedInfPersonaId = "";
        if (infPersonaInput) infPersonaInput.value = "";
        if (infPersonaListbox) infPersonaListbox.hidden = true;
        if (infTemaEl) infTemaEl.value = "";
        if (infContenidoTa) infContenidoTa.value = "• ";
        if (infEstadoOrdenDia) infEstadoOrdenDia.checked = false;
        if (informesInfPanel) informesInfPanel.hidden = false;
        if (infPersonaInput) setTimeout(() => infPersonaInput.focus(), 0);
      });
    }
    if (btnCancelInf && !btnCancelInf.dataset.infEstBound) {
      btnCancelInf.dataset.infEstBound = "1";
      btnCancelInf.addEventListener("click", () => {
        if (informesInfPanel) informesInfPanel.hidden = true;
      });
    }
    if (btnSaveInf && !btnSaveInf.dataset.infEstBound) {
      btnSaveInf.dataset.infEstBound = "1";
      btnSaveInf.addEventListener("click", () => {
        const personaId = String(selectedInfPersonaId || "").trim();
        const tema = String(infTemaEl?.value || "").trim();
        const contenido = normalizeInformeBullets(infContenidoTa?.value || "");
        if (!personaId) { openAlertDialog({ title: "Informe incompleto", message: "Selecciona un miembro." }); return; }
        if (!tema) { openAlertDialog({ title: "Informe incompleto", message: "Escribe el tema." }); return; }
        if (!contenido) { openAlertDialog({ title: "Contenido requerido", message: "Escribe al menos una viñeta con el contenido del informe." }); return; }
        const estado = infEstadoOrdenDia?.checked ? "aceptado" : "no-confirmado";
        const pObj = (state.registered || []).find((p) => p && p.id === personaId);
        const list = ensureInformesPedidos();
        list.push({
          id: `informe-rep-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          tipo: "informe",
          personaId,
          personaNombre: pObj ? pObj.name : "",
          gradoDestino: "",
          actividad: "",
          tema,
          contenido,
          estado,
          fechaPosposicion: "",
          orden: list.length + 1,
        });
        isCurrentTenidaDirty = true;
        persistAppState();
        selectedInfPersonaId = "";
        if (infPersonaInput) infPersonaInput.value = "";
        if (infTemaEl) infTemaEl.value = "";
        if (infContenidoTa) infContenidoTa.value = "";
        if (infEstadoOrdenDia) infEstadoOrdenDia.checked = false;
        if (informesInfPanel) informesInfPanel.hidden = true;
        renderInformesList();
        syncInformesSilencioUI();
      });
    }
    // --- Pedido ---
    const informesPedidoPanel = document.getElementById("informes-pedido-panel");
    const pedidoPersonaWrapper = document.getElementById("pedido-persona-wrapper");
    const pedidoPersonaInput = document.getElementById("pedido-persona-input");
    const pedidoPersonaToggle = document.getElementById("pedido-persona-toggle");
    const pedidoPersonaListbox = document.getElementById("pedido-persona-listbox");
    const pedidoTemaEl = document.getElementById("pedido-tema");
    const pedidoContenidoTa = document.getElementById("pedido-contenido-textarea");
    const pedidoEstadoOrdenDia = document.getElementById("pedido-estado-orden-dia");
    const btnSavePedido = document.getElementById("btn-save-pedido");
    const btnCancelPedido = document.getElementById("btn-cancel-pedido");
    let selectedPedidoPersonaId = "";

    const renderPedidoPersonaListbox = (query = "") => {
      if (!pedidoPersonaListbox) return;
      pedidoPersonaListbox.innerHTML = "";
      const qKey = normalizeDocTypeKey(query);
      const seen = new Set();
      const people = (Array.isArray(state.registered) ? state.registered : [])
        .filter((p) => p && p.id && p.name && !seen.has(p.id) && (seen.add(p.id), true))
        .filter((p) => !qKey || normalizeDocTypeKey(p.name).includes(qKey))
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "es", { sensitivity: "base" }));
      if (people.length === 0) {
        const empty = document.createElement("li");
        empty.className = "combo-empty";
        empty.textContent = "No se encontraron miembros.";
        pedidoPersonaListbox.appendChild(empty);
        return;
      }
      people.forEach((p) => {
        const li = document.createElement("li");
        li.className = "informes-persona-option";
        li.setAttribute("role", "option");
        const av = document.createElement("span");
        av.className = "informes-persona-avatar";
        av.textContent = getPersonInitials(p.name);
        const nm = document.createElement("span");
        nm.textContent = p.name;
        li.appendChild(av);
        li.appendChild(nm);
        li.addEventListener("click", () => {
          selectedPedidoPersonaId = p.id;
          if (pedidoPersonaInput) pedidoPersonaInput.value = p.name;
          pedidoPersonaListbox.hidden = true;
          if (pedidoPersonaInput) pedidoPersonaInput.setAttribute("aria-expanded", "false");
        });
        pedidoPersonaListbox.appendChild(li);
      });
    };
    if (pedidoTemaEl && !pedidoTemaEl.dataset.pedBound) {
      pedidoTemaEl.dataset.pedBound = "1";
      pedidoTemaEl.addEventListener("input", () => applyCeremonialInputConversion(pedidoTemaEl));
      attachCeremonialPasteHandler(pedidoTemaEl, () => {});
    }
    if (pedidoContenidoTa && !pedidoContenidoTa.dataset.pedBound) {
      pedidoContenidoTa.dataset.pedBound = "1";
      pedidoContenidoTa.addEventListener("input", () => applyCeremonialInputConversion(pedidoContenidoTa));
      attachCeremonialPasteHandler(pedidoContenidoTa, () => {});
      pedidoContenidoTa.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const pos = pedidoContenidoTa.selectionStart ?? pedidoContenidoTa.value.length;
          pedidoContenidoTa.value =
            pedidoContenidoTa.value.slice(0, pos) +
            "\n• " +
            pedidoContenidoTa.value.slice(pedidoContenidoTa.selectionEnd ?? pos);
          pedidoContenidoTa.selectionStart = pedidoContenidoTa.selectionEnd = pos + 3;
        }
      });
    }
    if (pedidoPersonaToggle && !pedidoPersonaToggle.dataset.pedBound) {
      pedidoPersonaToggle.dataset.pedBound = "1";
      pedidoPersonaToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!pedidoPersonaListbox) return;
        const open = pedidoPersonaListbox.hidden;
        pedidoPersonaListbox.hidden = !open;
        if (pedidoPersonaInput) pedidoPersonaInput.setAttribute("aria-expanded", String(open));
        if (open) renderPedidoPersonaListbox("");
      });
    }
    if (pedidoPersonaInput && !pedidoPersonaInput.dataset.pedBound) {
      pedidoPersonaInput.dataset.pedBound = "1";
      pedidoPersonaInput.addEventListener("focus", () => {
        if (pedidoPersonaListbox) pedidoPersonaListbox.hidden = false;
        pedidoPersonaInput.setAttribute("aria-expanded", "true");
        renderPedidoPersonaListbox("");
      });
      pedidoPersonaInput.addEventListener("input", () => {
        selectedPedidoPersonaId = "";
        if (pedidoPersonaListbox) pedidoPersonaListbox.hidden = false;
        renderPedidoPersonaListbox(pedidoPersonaInput.value);
      });
    }
    if (pedidoPersonaWrapper && !pedidoPersonaWrapper.dataset.pedDocBound) {
      pedidoPersonaWrapper.dataset.pedDocBound = "1";
      document.addEventListener("click", (e) => {
        if (!pedidoPersonaListbox || pedidoPersonaListbox.hidden) return;
        if (pedidoPersonaWrapper.contains(e.target)) return;
        pedidoPersonaListbox.hidden = true;
        if (pedidoPersonaInput) pedidoPersonaInput.setAttribute("aria-expanded", "false");
      });
    }
    if (informesAddMenu && !informesAddMenu.dataset.pedMenuBound) {
      informesAddMenu.dataset.pedMenuBound = "1";
      informesAddMenu.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-informes-action]");
        if (!btn || btn.dataset.informesAction !== "pedido") return;
        closeAllInformesPanels();
        selectedPedidoPersonaId = "";
        if (pedidoPersonaInput) pedidoPersonaInput.value = "";
        if (pedidoPersonaListbox) pedidoPersonaListbox.hidden = true;
        if (pedidoTemaEl) pedidoTemaEl.value = "";
        if (pedidoContenidoTa) pedidoContenidoTa.value = "• ";
        if (pedidoEstadoOrdenDia) pedidoEstadoOrdenDia.checked = false;
        if (informesPedidoPanel) informesPedidoPanel.hidden = false;
        if (pedidoPersonaInput) setTimeout(() => pedidoPersonaInput.focus(), 0);
      });
    }
    if (btnCancelPedido && !btnCancelPedido.dataset.pedBound) {
      btnCancelPedido.dataset.pedBound = "1";
      btnCancelPedido.addEventListener("click", () => {
        if (informesPedidoPanel) informesPedidoPanel.hidden = true;
      });
    }
    if (btnSavePedido && !btnSavePedido.dataset.pedBound) {
      btnSavePedido.dataset.pedBound = "1";
      btnSavePedido.addEventListener("click", () => {
        const personaId = String(selectedPedidoPersonaId || "").trim();
        const tema = String(pedidoTemaEl?.value || "").trim();
        const contenido = normalizeInformeBullets(pedidoContenidoTa?.value || "");
        if (!personaId) { openAlertDialog({ title: "Pedido incompleto", message: "Selecciona un miembro." }); return; }
        if (!tema) { openAlertDialog({ title: "Pedido incompleto", message: "Escribe el tema o asunto del pedido." }); return; }
        if (!contenido) { openAlertDialog({ title: "Contenido requerido", message: "Escribe al menos una viñeta con el contenido del pedido." }); return; }
        const estado = pedidoEstadoOrdenDia?.checked ? "aceptado" : "no-confirmado";
        const pObj = (state.registered || []).find((p) => p && p.id === personaId);
        const list = ensureInformesPedidos();
        list.push({
          id: `pedido-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          tipo: "pedido",
          personaId,
          personaNombre: pObj ? pObj.name : "",
          gradoDestino: "",
          actividad: "",
          tema,
          contenido,
          estado,
          fechaPosposicion: "",
          orden: list.length + 1,
        });
        isCurrentTenidaDirty = true;
        persistAppState();
        selectedPedidoPersonaId = "";
        if (pedidoPersonaInput) pedidoPersonaInput.value = "";
        if (pedidoTemaEl) pedidoTemaEl.value = "";
        if (pedidoContenidoTa) pedidoContenidoTa.value = "";
        if (pedidoEstadoOrdenDia) pedidoEstadoOrdenDia.checked = false;
        if (informesPedidoPanel) informesPedidoPanel.hidden = true;
        if (typeof window.__syncOrdenDelDia === "function") window.__syncOrdenDelDia();
        renderInformesList();
        syncInformesSilencioUI();
      });
    }

    // --- ORDEN DEL DÍA ---
    const ordenDiaListEl = document.getElementById("orden-dia-list");
    const btnOrdenDiaAdd = document.getElementById("btn-orden-dia-add");
    const ordenDiaAddWrapper = document.getElementById("orden-dia-add-wrapper");
    const ordenDiaAddMenu = document.getElementById("orden-dia-add-menu");
    const ordenDiaManualPanel = document.getElementById("orden-dia-manual-panel");
    const ordenDiaManualTypeLabel = document.getElementById("orden-dia-manual-type-label");
    const ordenDiaManualPersonaWrapper = document.getElementById("orden-dia-persona-wrapper");
    const ordenDiaManualPersonaInput = document.getElementById("orden-dia-persona-input");
    const ordenDiaManualPersonaToggle = document.getElementById("orden-dia-persona-toggle");
    const ordenDiaManualPersonaListbox = document.getElementById("orden-dia-persona-listbox");
    let selectedOrdenDiaPersonaId = "";
    const renderOrdenDiaPersonaListbox = (query = "") => {
      if (!ordenDiaManualPersonaListbox) return;
      ordenDiaManualPersonaListbox.innerHTML = "";
      const qKey = normalizeDocTypeKey(query);
      const seen = new Set();
      const people = (Array.isArray(state.registered) ? state.registered : [])
        .filter((p) => p && p.id && p.name && !seen.has(p.id) && (seen.add(p.id), true))
        .filter((p) => !qKey || normalizeDocTypeKey(p.name).includes(qKey))
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "es", { sensitivity: "base" }));
      if (people.length === 0) {
        const empty = document.createElement("li");
        empty.className = "combo-empty";
        empty.textContent = "No se encontraron miembros.";
        ordenDiaManualPersonaListbox.appendChild(empty);
        return;
      }
      people.forEach((p) => {
        const li = document.createElement("li");
        li.className = "informes-persona-option";
        li.setAttribute("role", "option");
        const av = document.createElement("span");
        av.className = "informes-persona-avatar";
        av.textContent = getPersonInitials(p.name);
        const nm = document.createElement("span");
        nm.textContent = p.name;
        li.appendChild(av);
        li.appendChild(nm);
        li.addEventListener("click", () => {
          selectedOrdenDiaPersonaId = p.id;
          if (ordenDiaManualPersonaInput) ordenDiaManualPersonaInput.value = p.name;
          ordenDiaManualPersonaListbox.hidden = true;
          if (ordenDiaManualPersonaInput) ordenDiaManualPersonaInput.setAttribute("aria-expanded", "false");
        });
        ordenDiaManualPersonaListbox.appendChild(li);
      });
    };
    if (ordenDiaManualPersonaToggle && !ordenDiaManualPersonaToggle.dataset.odPersonaBound) {
      ordenDiaManualPersonaToggle.dataset.odPersonaBound = "1";
      ordenDiaManualPersonaToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!ordenDiaManualPersonaListbox) return;
        const open = ordenDiaManualPersonaListbox.hidden;
        ordenDiaManualPersonaListbox.hidden = !open;
        if (ordenDiaManualPersonaInput) ordenDiaManualPersonaInput.setAttribute("aria-expanded", String(open));
        if (open) renderOrdenDiaPersonaListbox("");
      });
    }
    if (ordenDiaManualPersonaInput && !ordenDiaManualPersonaInput.dataset.odPersonaBound) {
      ordenDiaManualPersonaInput.dataset.odPersonaBound = "1";
      ordenDiaManualPersonaInput.addEventListener("focus", () => {
        if (ordenDiaManualPersonaListbox) ordenDiaManualPersonaListbox.hidden = false;
        ordenDiaManualPersonaInput.setAttribute("aria-expanded", "true");
        renderOrdenDiaPersonaListbox("");
      });
      ordenDiaManualPersonaInput.addEventListener("input", () => {
        selectedOrdenDiaPersonaId = "";
        if (ordenDiaManualPersonaListbox) ordenDiaManualPersonaListbox.hidden = false;
        renderOrdenDiaPersonaListbox(ordenDiaManualPersonaInput.value);
      });
    }
    if (ordenDiaManualPersonaWrapper && !ordenDiaManualPersonaWrapper.dataset.odPersonaDocBound) {
      ordenDiaManualPersonaWrapper.dataset.odPersonaDocBound = "1";
      document.addEventListener("click", (e) => {
        if (!ordenDiaManualPersonaListbox || ordenDiaManualPersonaListbox.hidden) return;
        if (ordenDiaManualPersonaWrapper.contains(e.target)) return;
        ordenDiaManualPersonaListbox.hidden = true;
        if (ordenDiaManualPersonaInput) ordenDiaManualPersonaInput.setAttribute("aria-expanded", "false");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && ordenDiaManualPersonaListbox && !ordenDiaManualPersonaListbox.hidden) {
          ordenDiaManualPersonaListbox.hidden = true;
          if (ordenDiaManualPersonaInput) ordenDiaManualPersonaInput.setAttribute("aria-expanded", "false");
        }
      });
    }
    const ordenDiaManualGrado = document.getElementById("orden-dia-manual-grado");
    const ordenDiaManualActividad = document.getElementById("orden-dia-manual-actividad");
    const ordenDiaManualTema = document.getElementById("orden-dia-manual-tema");
    const ordenDiaManualContenido = document.getElementById("orden-dia-manual-contenido");
    const btnSaveOrdenDiaManual = document.getElementById("btn-save-orden-dia-manual");
    const btnCancelOrdenDiaManual = document.getElementById("btn-cancel-orden-dia-manual");
    let activeOrdenDiaManualTipo = "";

    const ensureOrdenDelDia = () => {
      if (!state.tenida) return [];
      if (!Array.isArray(state.tenida.ordenDelDia)) state.tenida.ordenDelDia = [];
      return state.tenida.ordenDelDia;
    };

    const buildActiveAutoOrdenDiaSources = () => {
      const sources = [];
      (Array.isArray(state.tenida?.informesPedidos) ? state.tenida.informesPedidos : []).forEach((it) => {
        if (!it || it.estado !== "aceptado") return;
        const isInf = it.tipo === "informe";
        const isTema = it.tipo === "lectura-tema";
        const detail = isInf
          ? [it.personaNombre || "—", it.tema ? `TEMA: ${it.tema}` : ""].filter(Boolean).join(" — ")
          : isTema
            ? [it.personaNombre || "—", it.actividad || "", it.tema ? `TEMA: ${it.tema}` : ""].filter(Boolean).join(" — ")
            : [it.personaNombre || "—", it.gradoDestino || ""].filter(Boolean).join(" — ");
        sources.push({
          sourceType: "informes-pedidos",
          sourceId: it.id,
          tipo: it.tipo,
          title: getInformesTypeLabel(it.tipo),
          detail,
          contenido: isInf ? (it.contenido || "") : "",
        });
      });
      const pushDocs = (arr, sourceType, sectionLabel) => {
        (Array.isArray(arr) ? arr : []).forEach((doc) => {
          if (!doc || !doc.pasaOrdenDia) return;
          const ref = doc.reference || doc.numero || "";
          const ttl = doc.title || doc.asunto || doc.descripcion || "";
          sources.push({
            sourceType,
            sourceId: doc.id,
            tipo: sourceType,
            title: sectionLabel,
            detail: [doc.typeLabel || "", ref, ttl].filter(Boolean).join(" — "),
            contenido: doc.contenido || "",
          });
        });
      };
      pushDocs(state.tenida?.documentosGlp, "docs-glp", state.dispatchSettings?.documentsTitle || "Decretos y Resoluciones de GLP");
      pushDocs(state.tenida?.documentosNormativa, "normativa", state.dispatchSettings?.normativaTitle || "Normativa, Disposiciones y Ordenamientos");
      pushDocs(state.tenida?.documentosAutorizaciones, "autorizaciones", state.dispatchSettings?.autorizacionesTitle || "Autorizaciones, Ceses y Quites");
      pushDocs(state.tenida?.planchas, "planchas", state.dispatchSettings?.plansTitle || "Planchas");
      return sources;
    };

    const syncOrdenDelDia = () => {
      const current = ensureOrdenDelDia();
      const activeSources = buildActiveAutoOrdenDiaSources();
      const activeMap = new Map(activeSources.map((s) => [`${s.sourceType}:${s.sourceId}`, s]));
      const next = [];
      const seenKeys = new Set();
      current.forEach((item) => {
        if (item.origin === "manual") {
          next.push(item);
          return;
        }
        const key = `${item.sourceType}:${item.sourceId}`;
        const fresh = activeMap.get(key);
        if (fresh) {
          next.push({ ...item, title: fresh.title, detail: fresh.detail, contenido: fresh.contenido, acuerdo: item.acuerdo || "" });
          seenKeys.add(key);
        }
      });
      activeSources.forEach((s) => {
        const key = `${s.sourceType}:${s.sourceId}`;
        if (!seenKeys.has(key)) {
          next.push({
            id: `od-auto-${s.sourceType}-${s.sourceId}`,
            origin: "auto",
            ...s,
          });
        }
      });
      state.tenida.ordenDelDia = next;
    };

    let editingOrdenDiaId = null;
    let editingAcuerdoId = null;

    const findSourceRecord = (item) => {
      if (!item || item.origin !== "auto") return null;
      if (item.sourceType === "informes-pedidos") {
        return (state.tenida?.informesPedidos || []).find((x) => x && x.id === item.sourceId) || null;
      }
      if (item.sourceType === "docs-glp") {
        return (state.tenida?.documentosGlp || []).find((x) => x && x.id === item.sourceId) || null;
      }
      if (item.sourceType === "normativa") {
        return (state.tenida?.documentosNormativa || []).find((x) => x && x.id === item.sourceId) || null;
      }
      if (item.sourceType === "autorizaciones") {
        return (state.tenida?.documentosAutorizaciones || []).find((x) => x && x.id === item.sourceId) || null;
      }
      if (item.sourceType === "planchas") {
        return (state.tenida?.planchas || []).find((x) => x && x.id === item.sourceId) || null;
      }
      return null;
    };

    const renderOrdenDelDia = () => {
      if (!ordenDiaListEl) return;
      const list = ensureOrdenDelDia();
      ordenDiaListEl.hidden = list.length === 0;
      ordenDiaListEl.innerHTML = "";
      list.forEach((item, idx) => {
        const isEditing = editingOrdenDiaId === item.id;
        const canEdit = item.origin === "manual";
        const isEditingAcuerdo = editingAcuerdoId === item.id;
        const row = document.createElement("div");
        row.className = "plancha-accordion-item orden-dia-item";
        const headerRow = document.createElement("div");
        headerRow.className = "plancha-accordion-header-row";
        headerRow.style.padding = "10px 12px";

        if (isEditing && canEdit) {
          headerRow.classList.add("informes-edit-fieldset");
          headerRow.style.flexDirection = "column";
          headerRow.style.alignItems = "stretch";
          const badge = document.createElement("div");
          badge.className = "informes-form-type-badge";
          badge.textContent = getInformesTypeLabel(item.tipo);
          headerRow.appendChild(badge);

          const src = item.origin === "auto" ? findSourceRecord(item) : null;
          const isInf = item.tipo === "informe" || item.tipo === "pedido";
          const isTema = item.tipo === "lectura-tema";

          const editRow = document.createElement("div");
          editRow.className = "informes-grado-row";

          const pSel = document.createElement("select");
          pSel.className = "combo-input";
          pSel.style.flex = "0 1 280px";
          pSel.style.minWidth = "180px";
          fillPersonaOptions(pSel, src ? src.personaId : (item.personaId || ""));

          let gSel = null;
          let aSel = null;
          let tIn = null;
          let cTa = null;
          if (isInf) {
            tIn = document.createElement("input");
            tIn.type = "text";
            tIn.className = "combo-input";
            tIn.placeholder = "TEMA";
            tIn.value = src ? (src.tema || "") : (item.tema || "");
            cTa = document.createElement("textarea");
            cTa.className = "plancha-contenido-textarea";
            cTa.rows = 3;
            cTa.style.width = "100%";
            cTa.style.marginTop = "6px";
            cTa.value = src ? (src.contenido || "• ") : (item.contenido || "• ");
          } else if (isTema) {
            aSel = document.createElement("select");
            aSel.className = "combo-input informes-grado-select";
            fillSelectFromCatalog(aSel, getInformesActividades(), "Actividad", src ? src.actividad : (item.actividad || ""));
            tIn = document.createElement("input");
            tIn.type = "text";
            tIn.className = "combo-input";
            tIn.placeholder = "TEMA";
            tIn.value = src ? (src.tema || "") : (item.tema || "");
          } else {
            gSel = document.createElement("select");
            gSel.className = "combo-input informes-grado-select";
            fillSelectFromCatalog(gSel, getInformesGrados(), "Grado", src ? src.gradoDestino : (item.gradoDestino || ""));
          }

          const saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "icon-btn icon-btn-sm check-btn";
          saveBtn.style.marginLeft = "auto";
          saveBtn.title = "Guardar cambios";
          saveBtn.appendChild(createSvgIcon("check"));
          saveBtn.addEventListener("click", () => {
            const pid = String(pSel.value || "").trim();
            if (!pid) { openAlertDialog({ title: "Registro incompleto", message: "Selecciona un miembro." }); return; }
            const pObj = (state.registered || []).find((p) => p && p.id === pid);
            const pName = pObj ? pObj.name : "";
            if (isInf) {
              const tm = String(tIn?.value || "").trim();
              const clean = normalizeInformeBullets(cTa?.value || "");
              if (!tm) { openAlertDialog({ title: "Registro incompleto", message: "Escribe el tema." }); return; }
              if (!clean) { openAlertDialog({ title: "Contenido requerido", message: "Escribe al menos una viñeta." }); return; }
              if (src) {
                src.personaId = pid; src.personaNombre = pName; src.tema = tm; src.contenido = clean;
              } else {
                item.personaId = pid; item.personaNombre = pName; item.tema = tm;
                item.detail = `${pName} — TEMA: ${tm}`; item.contenido = clean;
              }
            } else if (isTema) {
              const act = String(aSel?.value || "").trim();
              const tm = String(tIn?.value || "").trim();
              if (!act) { openAlertDialog({ title: "Registro incompleto", message: "Selecciona una actividad." }); return; }
              if (!tm) { openAlertDialog({ title: "Registro incompleto", message: "Escribe el tema." }); return; }
              if (src) {
                src.personaId = pid; src.personaNombre = pName; src.actividad = act; src.tema = tm;
              } else {
                item.personaId = pid; item.personaNombre = pName; item.actividad = act; item.tema = tm;
                item.detail = `${pName} — ${act} — TEMA: ${tm}`;
              }
            } else {
              const gr = String(gSel?.value || "").trim();
              if (!gr) { openAlertDialog({ title: "Registro incompleto", message: "Selecciona un grado." }); return; }
              if (src) {
                src.personaId = pid; src.personaNombre = pName; src.gradoDestino = gr;
              } else {
                item.personaId = pid; item.personaNombre = pName; item.gradoDestino = gr;
                item.detail = `${pName} — ${gr}`;
              }
            }
            editingOrdenDiaId = null;
            isCurrentTenidaDirty = true;
            syncOrdenDelDia();
            persistAppState();
            renderInformesList();
            renderOrdenDelDia();
          });

          const cancelBtn = document.createElement("button");
          cancelBtn.type = "button";
          cancelBtn.className = "icon-btn icon-btn-sm close-btn";
          cancelBtn.title = "Cancelar";
          cancelBtn.appendChild(createSvgIcon("close"));
          cancelBtn.addEventListener("click", () => {
            editingOrdenDiaId = null;
            renderOrdenDelDia();
          });

          editRow.appendChild(pSel);
          if (gSel) editRow.appendChild(gSel);
          if (aSel) editRow.appendChild(aSel);
          if (tIn) editRow.appendChild(tIn);
          editRow.appendChild(saveBtn);
          editRow.appendChild(cancelBtn);
          headerRow.appendChild(editRow);
          if (cTa) headerRow.appendChild(cTa);
        } else {
          const info = document.createElement("div");
          info.style.flex = "1 1 auto";
          info.style.minWidth = "0";
          const top = document.createElement("div");
          top.style.fontWeight = "600";
          top.textContent = `${idx + 1}. ${item.title || "—"}`;
          info.appendChild(top);
          if (item.detail) {
            const sub = document.createElement("div");
            sub.style.fontSize = "0.9rem";
            sub.style.color = "var(--text-muted, #475569)";
            sub.textContent = item.detail;
            info.appendChild(sub);
          }
          if (item.contenido) {
            const cDiv = document.createElement("div");
            cDiv.style.fontSize = "0.86rem";
            cDiv.style.marginTop = "4px";
            cDiv.style.whiteSpace = "pre-wrap";
            cDiv.textContent = item.contenido;
            info.appendChild(cDiv);
          }
          if (item.acuerdo && !isEditingAcuerdo) {
            const aDiv = document.createElement("div");
            aDiv.className = "orden-dia-acuerdo-display";
            aDiv.textContent = `ACUERDO:\n${item.acuerdo}`;
            info.appendChild(aDiv);
          }
          if (isEditingAcuerdo) {
            const editor = document.createElement("div");
            editor.className = "orden-dia-acuerdo-editor";
            const ta = document.createElement("textarea");
            ta.className = "plancha-contenido-textarea";
            ta.rows = 3;
            ta.placeholder = "Escribe el acuerdo...";
            ta.value = item.acuerdo || "• ";
            ta.addEventListener("input", () => applyCeremonialInputConversion(ta));
            attachCeremonialPasteHandler(ta, () => {});
            ta.addEventListener("keydown", (ev) => {
              if (ev.key === "Enter") {
                ev.preventDefault();
                const pos = ta.selectionStart ?? ta.value.length;
                ta.value = ta.value.slice(0, pos) + "\n• " + ta.value.slice(ta.selectionEnd ?? pos);
                ta.selectionStart = ta.selectionEnd = pos + 3;
              }
            });
            const actions = document.createElement("div");
            actions.className = "orden-dia-acuerdo-actions";
            const saveAc = document.createElement("button");
            saveAc.type = "button";
            saveAc.className = "btn-save-plancha btn-save-plancha-labeled";
            saveAc.textContent = "GUARDAR ACUERDO";
            saveAc.addEventListener("click", () => {
              item.acuerdo = normalizeInformeBullets(ta.value || "");
              editingAcuerdoId = null;
              isCurrentTenidaDirty = true;
              persistAppState();
              renderOrdenDelDia();
            });
            const cancelAc = document.createElement("button");
            cancelAc.type = "button";
            cancelAc.className = "btn-secondary btn-sm";
            cancelAc.textContent = "CANCELAR";
            cancelAc.addEventListener("click", () => {
              editingAcuerdoId = null;
              renderOrdenDelDia();
            });
            actions.appendChild(saveAc);
            actions.appendChild(cancelAc);
            editor.appendChild(ta);
            editor.appendChild(actions);
            info.appendChild(editor);
          }
          headerRow.appendChild(info);

          const ctrls = document.createElement("div");
          ctrls.className = "plancha-header-controls";

          if (!isEditingAcuerdo) {
            const acBtn = document.createElement("button");
            acBtn.type = "button";
            acBtn.className = "btn-acuerdo";
            acBtn.textContent = "ACUERDO";
            acBtn.addEventListener("click", () => {
              editingAcuerdoId = item.id;
              renderOrdenDelDia();
            });
            ctrls.appendChild(acBtn);
          }

          if (!isEditingAcuerdo && canEdit) {
            const editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.className = "icon-btn icon-btn-sm edit-btn";
            editBtn.title = "Editar";
            editBtn.appendChild(createSvgIcon("edit"));
            editBtn.addEventListener("click", () => {
              editingOrdenDiaId = item.id;
              renderOrdenDelDia();
            });
            ctrls.appendChild(editBtn);
          }

          const upBtn = document.createElement("button");
          upBtn.type = "button";
          upBtn.className = "icon-btn icon-btn-sm";
          upBtn.title = "Subir";
          upBtn.textContent = "▲";
          upBtn.disabled = idx === 0;
          upBtn.addEventListener("click", () => {
            if (idx <= 0) return;
            const arr = ensureOrdenDelDia();
            [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
            isCurrentTenidaDirty = true;
            persistAppState();
            renderOrdenDelDia();
          });
          const downBtn = document.createElement("button");
          downBtn.type = "button";
          downBtn.className = "icon-btn icon-btn-sm";
          downBtn.title = "Bajar";
          downBtn.textContent = "▼";
          downBtn.disabled = idx === list.length - 1;
          downBtn.addEventListener("click", () => {
            const arr = ensureOrdenDelDia();
            if (idx >= arr.length - 1) return;
            [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
            isCurrentTenidaDirty = true;
            persistAppState();
            renderOrdenDelDia();
          });
          ctrls.appendChild(upBtn);
          ctrls.appendChild(downBtn);

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "plancha-delete-btn";
          delBtn.title = item.origin === "manual" ? "Eliminar" : "Quitar de Orden del Día";
          delBtn.appendChild(createSvgIcon("trash"));
          delBtn.addEventListener("click", () => {
            openConfirmDialog({
              title: item.origin === "manual" ? "¿Eliminar de Orden del Día?" : "¿Quitar de Orden del Día?",
              message: `Se quitará “${item.title || "este registro"}” de Orden del Día.`,
              confirmLabel: item.origin === "manual" ? "Eliminar" : "Quitar",
              confirmVariant: "danger",
              onConfirm: () => {
                if (item.origin === "manual") {
                  state.tenida.ordenDelDia = ensureOrdenDelDia().filter((x) => x.id !== item.id);
                } else {
                  const src = findSourceRecord(item);
                  if (src) {
                    if (item.sourceType === "informes-pedidos") {
                      src.estado = item.tipo === "informe" ? "no-confirmado" : "";
                    } else {
                      src.pasaOrdenDia = false;
                    }
                  }
                  syncOrdenDelDia();
                }
                isCurrentTenidaDirty = true;
                persistAppState();
                renderInformesList();
                renderOrdenDelDia();
              },
            });
          });
          ctrls.appendChild(delBtn);

          if (!isEditingAcuerdo) {
            headerRow.appendChild(ctrls);
          }
        }

        row.appendChild(headerRow);
        ordenDiaListEl.appendChild(row);
      });
    };

    const renderOrdenDiaAddMenu = () => {
      if (!ordenDiaAddMenu) return;
      ordenDiaAddMenu.innerHTML = "";
      getInformesTypes().forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "informes-add-menu-item";
        b.setAttribute("role", "menuitem");
        b.dataset.odAction = t.id;
        b.textContent = t.name;
        ordenDiaAddMenu.appendChild(b);
      });
    };

    if (btnOrdenDiaAdd && !btnOrdenDiaAdd.dataset.odBound) {
      btnOrdenDiaAdd.dataset.odBound = "1";
      btnOrdenDiaAdd.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!ordenDiaAddMenu) return;
        const open = ordenDiaAddMenu.hidden;
        ordenDiaAddMenu.hidden = !open;
        btnOrdenDiaAdd.setAttribute("aria-expanded", String(open));
      });
    }
    if (ordenDiaAddMenu && !ordenDiaAddMenu.dataset.odBound) {
      ordenDiaAddMenu.dataset.odBound = "1";
      ordenDiaAddMenu.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-od-action]");
        if (!btn) return;
        activeOrdenDiaManualTipo = btn.dataset.odAction;
        ordenDiaAddMenu.hidden = true;
        if (btnOrdenDiaAdd) btnOrdenDiaAdd.setAttribute("aria-expanded", "false");
        if (ordenDiaManualTypeLabel) ordenDiaManualTypeLabel.textContent = getInformesTypeLabel(activeOrdenDiaManualTipo);
        selectedOrdenDiaPersonaId = "";
        if (ordenDiaManualPersonaInput) ordenDiaManualPersonaInput.value = "";
        if (ordenDiaManualPersonaListbox) ordenDiaManualPersonaListbox.hidden = true;
        fillSelectFromCatalog(ordenDiaManualGrado, getInformesGrados(), "Grado", "");
        fillSelectFromCatalog(ordenDiaManualActividad, getInformesActividades(), "Actividad", "");
        if (ordenDiaManualTema) ordenDiaManualTema.value = "";
        if (ordenDiaManualContenido) ordenDiaManualContenido.value = "• ";
        const isInf = activeOrdenDiaManualTipo === "informe";
        const isTema = activeOrdenDiaManualTipo === "lectura-tema";
        if (ordenDiaManualGrado) ordenDiaManualGrado.hidden = isInf || isTema;
        if (ordenDiaManualActividad) ordenDiaManualActividad.hidden = !isTema;
        if (ordenDiaManualTema) ordenDiaManualTema.hidden = !(isInf || isTema);
        if (ordenDiaManualContenido) ordenDiaManualContenido.hidden = !isInf;
        if (ordenDiaManualPanel) ordenDiaManualPanel.hidden = false;
      });
    }
    if (ordenDiaAddWrapper && !ordenDiaAddWrapper.dataset.odDocBound) {
      ordenDiaAddWrapper.dataset.odDocBound = "1";
      document.addEventListener("click", (e) => {
        if (!ordenDiaAddMenu || ordenDiaAddMenu.hidden) return;
        if (ordenDiaAddWrapper.contains(e.target)) return;
        ordenDiaAddMenu.hidden = true;
        if (btnOrdenDiaAdd) btnOrdenDiaAdd.setAttribute("aria-expanded", "false");
      });
    }
    if (btnCancelOrdenDiaManual && !btnCancelOrdenDiaManual.dataset.odBound) {
      btnCancelOrdenDiaManual.dataset.odBound = "1";
      btnCancelOrdenDiaManual.addEventListener("click", () => {
        if (ordenDiaManualPanel) ordenDiaManualPanel.hidden = true;
        activeOrdenDiaManualTipo = "";
      });
    }
    if (ordenDiaManualTema && !ordenDiaManualTema.dataset.odBound) {
      ordenDiaManualTema.dataset.odBound = "1";
      ordenDiaManualTema.addEventListener("input", () => applyCeremonialInputConversion(ordenDiaManualTema));
      attachCeremonialPasteHandler(ordenDiaManualTema, () => {});
    }
    if (ordenDiaManualContenido && !ordenDiaManualContenido.dataset.odBound) {
      ordenDiaManualContenido.dataset.odBound = "1";
      ordenDiaManualContenido.addEventListener("input", () => applyCeremonialInputConversion(ordenDiaManualContenido));
      attachCeremonialPasteHandler(ordenDiaManualContenido, () => {});
      ordenDiaManualContenido.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          const pos = ordenDiaManualContenido.selectionStart ?? ordenDiaManualContenido.value.length;
          ordenDiaManualContenido.value =
            ordenDiaManualContenido.value.slice(0, pos) +
            "\n• " +
            ordenDiaManualContenido.value.slice(ordenDiaManualContenido.selectionEnd ?? pos);
          ordenDiaManualContenido.selectionStart = ordenDiaManualContenido.selectionEnd = pos + 3;
        }
      });
    }
    if (btnSaveOrdenDiaManual && !btnSaveOrdenDiaManual.dataset.odBound) {
      btnSaveOrdenDiaManual.dataset.odBound = "1";
      btnSaveOrdenDiaManual.addEventListener("click", () => {
        const pid = String(selectedOrdenDiaPersonaId || "").trim();
        if (!pid) { openAlertDialog({ title: "Registro incompleto", message: "Selecciona un miembro." }); return; }
        const pObj = (state.registered || []).find((p) => p && p.id === pid);
        const pName = pObj ? pObj.name : "";
        const isInf = activeOrdenDiaManualTipo === "informe";
        const isTema = activeOrdenDiaManualTipo === "lectura-tema";
        let detail = pName;
        let contenido = "";
        let gradoDestino = "";
        let actividad = "";
        let tema = "";
        if (isInf) {
          tema = String(ordenDiaManualTema?.value || "").trim();
          contenido = normalizeInformeBullets(ordenDiaManualContenido?.value || "");
          if (!tema) { openAlertDialog({ title: "Registro incompleto", message: "Escribe el tema." }); return; }
          if (!contenido) { openAlertDialog({ title: "Contenido requerido", message: "Escribe al menos una viñeta." }); return; }
          detail = `${pName} — TEMA: ${tema}`;
        } else if (isTema) {
          actividad = String(ordenDiaManualActividad?.value || "").trim();
          tema = String(ordenDiaManualTema?.value || "").trim();
          if (!actividad) { openAlertDialog({ title: "Registro incompleto", message: "Selecciona una actividad." }); return; }
          if (!tema) { openAlertDialog({ title: "Registro incompleto", message: "Escribe el tema." }); return; }
          detail = `${pName} — ${actividad} — TEMA: ${tema}`;
        } else {
          gradoDestino = String(ordenDiaManualGrado?.value || "").trim();
          if (!gradoDestino) { openAlertDialog({ title: "Registro incompleto", message: "Selecciona un grado." }); return; }
          detail = `${pName} — ${gradoDestino}`;
        }
        ensureOrdenDelDia().push({
          id: `od-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          origin: "manual",
          sourceType: "manual",
          sourceId: "",
          tipo: activeOrdenDiaManualTipo,
          title: getInformesTypeLabel(activeOrdenDiaManualTipo),
          personaId: pid,
          personaNombre: pName,
          gradoDestino,
          actividad,
          tema,
          detail,
          contenido,
        });
        isCurrentTenidaDirty = true;
        persistAppState();
        if (ordenDiaManualPanel) ordenDiaManualPanel.hidden = true;
        activeOrdenDiaManualTipo = "";
        renderOrdenDelDia();
      });
    }

    window.__syncOrdenDelDia = () => {
      syncOrdenDelDia();
      renderOrdenDelDia();
    };
    renderOrdenDiaAddMenu();
    syncOrdenDelDia();
    renderOrdenDelDia();

    // --- DATOS DE INICIO (etiquetas editables para Tipo de Tenida y Grado de los trabajos) ---
    const ensureDefaultTenidaLabels = () => {
      if (!state.defaultTenidaData || typeof state.defaultTenidaData !== "object") {
        state.defaultTenidaData = { tipo: "Tipo de Tenida", gradoTrabajo: "Grado de los trabajos" };
      }
      if (!state.defaultTenidaData.tipo || !String(state.defaultTenidaData.tipo).trim()) {
        state.defaultTenidaData.tipo = "Tipo de Tenida";
      }
      if (!state.defaultTenidaData.gradoTrabajo || !String(state.defaultTenidaData.gradoTrabajo).trim()) {
        state.defaultTenidaData.gradoTrabajo = "Grado de los trabajos";
      }
      return state.defaultTenidaData;
    };
    const syncDatosInicioLabels = () => {
      const labels = ensureDefaultTenidaLabels();
      const tipoLbl = document.querySelector('label[for="tenida-tipo"]');
      const gradoLbl = document.querySelector('label[for="tenida-grado"]');
      if (tipoLbl) tipoLbl.textContent = labels.tipo;
      if (gradoLbl) gradoLbl.textContent = labels.gradoTrabajo;
    };
    const datosInicioListEl = document.getElementById("datos-inicio-list");
    let editingDatosInicioKey = null;
    const renderDatosInicioList = () => {
      syncDatosInicioLabels();
      if (!datosInicioListEl) return;
      const labels = ensureDefaultTenidaLabels();
      const rows = [
        { key: "tipo", defaultLabel: "Tipo de Tenida" },
        { key: "gradoTrabajo", defaultLabel: "Grado de los trabajos" },
      ];
      datosInicioListEl.innerHTML = "";
      rows.forEach(({ key, defaultLabel }) => {
        const li = document.createElement("li");
        li.className = "doc-type-master-item";
        li.style.display = "flex";
        li.style.alignItems = "center";
        li.style.gap = "0.6rem";
        li.style.padding = "0.45rem 0.65rem";

        if (editingDatosInicioKey === key) {
          const inp = document.createElement("input");
          inp.type = "text";
          inp.className = "combo-input";
          inp.style.flex = "1 1 auto";
          inp.style.minWidth = "0";
          inp.style.minHeight = "34px";
          inp.style.height = "34px";
          inp.value = labels[key] || defaultLabel;
          inp.placeholder = defaultLabel;

          const commit = () => {
            const val = String(inp.value || "").trim();
            if (!val) {
              openAlertDialog({ title: "Valor requerido", message: "El nombre de la etiqueta no puede quedar vacío." });
              return;
            }
            ensureDefaultTenidaLabels()[key] = val;
            editingDatosInicioKey = null;
            persistAppState();
            syncDatosInicioLabels();
            // Conversión inmediata :. y : . -> ∴ en evento input para Grado de los trabajos y DATOS DE INICIO
    if (!document.body.dataset.gradoCeremonialDelegated) {
      document.body.dataset.gradoCeremonialDelegated = "1";
      document.addEventListener("input", (ev) => {
        const target = ev.target;
        if (!(target instanceof HTMLInputElement)) return;
        if (
          target.id === "tenida-grado" ||
          target.closest("#tenida-grado-listbox") ||
          target.closest("#datos-inicio-list") ||
          target.closest("#s1-selected-list") ||
          target.classList.contains("slot-role-label-input")
        ) {
          applyCeremonialInputConversion(target);
        }
      });
    }

    renderDatosInicioList();
          };
          const cancel = () => {
            editingDatosInicioKey = null;
            // Conversión inmediata :. y : . -> ∴ en evento input para Grado de los trabajos y DATOS DE INICIO
    if (!document.body.dataset.gradoCeremonialDelegated) {
      document.body.dataset.gradoCeremonialDelegated = "1";
      document.addEventListener("input", (ev) => {
        const target = ev.target;
        if (!(target instanceof HTMLInputElement)) return;
        if (
          target.id === "tenida-grado" ||
          target.closest("#tenida-grado-listbox") ||
          target.closest("#datos-inicio-list") ||
          target.closest("#s1-selected-list") ||
          target.classList.contains("slot-role-label-input")
        ) {
          applyCeremonialInputConversion(target);
        }
      });
    }

    renderDatosInicioList();
          };

          inp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              commit();
            } else if (ev.key === "Escape") {
              ev.preventDefault();
              cancel();
            }
          });

          const saveB = document.createElement("button");
          saveB.type = "button";
          saveB.className = "icon-btn icon-btn-sm check-btn";
          saveB.title = "Guardar";
          saveB.appendChild(createSvgIcon("check"));
          saveB.addEventListener("click", commit);

          const cancelB = document.createElement("button");
          cancelB.type = "button";
          cancelB.className = "icon-btn icon-btn-sm close-btn";
          cancelB.title = "Cancelar";
          cancelB.appendChild(createSvgIcon("close"));
          cancelB.addEventListener("click", cancel);

          li.appendChild(inp);
          li.appendChild(saveB);
          li.appendChild(cancelB);
          setTimeout(() => inp.focus(), 0);
        } else {
          const textWrap = document.createElement("div");
          textWrap.style.flex = "1 1 auto";
          textWrap.style.minWidth = "0";
          const lbl = document.createElement("div");
          lbl.style.fontSize = "0.9rem";
          lbl.style.fontWeight = "600";
          lbl.style.color = "var(--sky-navy, #163254)";
          lbl.textContent = labels[key] || defaultLabel;
          textWrap.appendChild(lbl);

          const editB = document.createElement("button");
          editB.type = "button";
          editB.className = "icon-btn icon-btn-sm edit-btn";
          editB.title = "Editar nombre";
          editB.appendChild(createSvgIcon("edit"));
          editB.addEventListener("click", () => {
            editingDatosInicioKey = key;
            // Conversión inmediata :. y : . -> ∴ en evento input para Grado de los trabajos y DATOS DE INICIO
    if (!document.body.dataset.gradoCeremonialDelegated) {
      document.body.dataset.gradoCeremonialDelegated = "1";
      document.addEventListener("input", (ev) => {
        const target = ev.target;
        if (!(target instanceof HTMLInputElement)) return;
        if (
          target.id === "tenida-grado" ||
          target.closest("#tenida-grado-listbox") ||
          target.closest("#datos-inicio-list") ||
          target.closest("#s1-selected-list") ||
          target.classList.contains("slot-role-label-input")
        ) {
          applyCeremonialInputConversion(target);
        }
      });
    }

    renderDatosInicioList();
          });

          li.appendChild(textWrap);
          li.appendChild(editB);
        }
        datosInicioListEl.appendChild(li);
      });
    };
    // Conversión inmediata :. y : . -> ∴ en evento input para Grado de los trabajos y DATOS DE INICIO
    if (!document.body.dataset.gradoCeremonialDelegated) {
      document.body.dataset.gradoCeremonialDelegated = "1";
      document.addEventListener("input", (ev) => {
        const target = ev.target;
        if (!(target instanceof HTMLInputElement)) return;
        if (
          target.id === "tenida-grado" ||
          target.closest("#tenida-grado-listbox") ||
          target.closest("#datos-inicio-list") ||
          target.closest("#s1-selected-list") ||
          target.classList.contains("slot-role-label-input")
        ) {
          applyCeremonialInputConversion(target);
        }
      });
    }

    renderDatosInicioList();

    // Desactivar autocompletado/autofill invasivo de Chrome en todos los combobox personalizados
    document
      .querySelectorAll('.combo-input, [role="combobox"], .combo-wrapper input[type="text"]')
      .forEach((inp, idx) => {
        if (inp.type === "date") return;
        if (inp.dataset.autofillBlocked === "1") return;
        inp.dataset.autofillBlocked = "1";
        inp.setAttribute("autocomplete", "new-password");
        inp.setAttribute("autocorrect", "off");
        inp.setAttribute("autocapitalize", "off");
        inp.setAttribute("spellcheck", "false");
        inp.setAttribute("data-lpignore", "true");
        inp.setAttribute("data-form-type", "other");
        const currentName = (inp.getAttribute("name") || "").toLowerCase();
        if (!currentName || /name|nombre|address|dir|email|card|cc|pay|tel|phone/.test(currentName)) {
          inp.setAttribute("name", `alroma_combo_${inp.id || idx}`);
        }
      });

    if (proTemporeInput && document.activeElement !== proTemporeInput) {
      proTemporeInput.value = state.proTemporeText || "";
    }
    // --- ASISTENTES (Plantilla maestra: renombrar y ocultar/mostrar) ---
    const ensureAttendanceSettings = () => {
      const defaults = {
        aa: { label: "En la Col∴ de AA∴:", visible: true },
        cc: { label: "En la Col∴ de CC∴:", visible: true },
        mm: { label: "En la Col∴ de MM∴:", visible: true },
        oriente: { label: "En el Or∴:", visible: true },
      };
      if (!state.attendanceSettings || typeof state.attendanceSettings !== "object") {
        state.attendanceSettings = defaults;
      }
      ["aa", "cc", "mm", "oriente"].forEach((k) => {
        if (!state.attendanceSettings[k] || typeof state.attendanceSettings[k] !== "object") {
          state.attendanceSettings[k] = { ...defaults[k] };
        }
      });
      return state.attendanceSettings;
    };
    const asistentesConfigListEl = document.getElementById("asistentes-config-list");
    let editingAsistenteCfgKey = null;
    const renderAsistentesConfigList = () => {
      if (!asistentesConfigListEl) return;
      const cfg = ensureAttendanceSettings();
      asistentesConfigListEl.innerHTML = "";
      ["aa", "cc", "mm", "oriente"].forEach((key) => {
        const item = cfg[key];
        const li = document.createElement("li");
        li.className = "doc-type-master-item";
        li.style.display = "flex";
        li.style.alignItems = "center";
        li.style.gap = "0.5rem";
        li.style.padding = "0.4rem 0.65rem";
        li.style.opacity = item.visible === false ? "0.55" : "1";

        if (editingAsistenteCfgKey === key) {
          const inp = document.createElement("input");
          inp.type = "text";
          inp.className = "combo-input";
          inp.style.flex = "1 1 auto";
          inp.style.minWidth = "0";
          inp.style.minHeight = "34px";
          inp.style.height = "34px";
          inp.value = item.label;
          inp.addEventListener("input", () => applyCeremonialInputConversion(inp));
          attachCeremonialPasteHandler(inp, () => {});
          const commit = () => {
            const val = String(inp.value || "").trim();
            if (!val) {
              openAlertDialog({ title: "Valor requerido", message: "El nombre no puede quedar vacío." });
              return;
            }
            item.label = val;
            editingAsistenteCfgKey = null;
            persistAppState();
            renderAsistentesConfigList();
            renderAttendanceDistribution();
          };
          const cancel = () => {
            editingAsistenteCfgKey = null;
            renderAsistentesConfigList();
          };
          inp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") { ev.preventDefault(); commit(); }
            else if (ev.key === "Escape") { ev.preventDefault(); cancel(); }
          });
          const saveB = document.createElement("button");
          saveB.type = "button";
          saveB.className = "icon-btn icon-btn-sm check-btn";
          saveB.title = "Guardar";
          saveB.appendChild(createSvgIcon("check"));
          saveB.addEventListener("click", commit);
          const cancelB = document.createElement("button");
          cancelB.type = "button";
          cancelB.className = "icon-btn icon-btn-sm close-btn";
          cancelB.title = "Cancelar";
          cancelB.appendChild(createSvgIcon("close"));
          cancelB.addEventListener("click", cancel);
          li.appendChild(inp);
          li.appendChild(saveB);
          li.appendChild(cancelB);
          setTimeout(() => inp.focus(), 0);
        } else {
          const span = document.createElement("span");
          span.style.flex = "1 1 auto";
          span.style.minWidth = "0";
          span.style.fontWeight = "500";
          span.textContent = item.label;
          const editB = document.createElement("button");
          editB.type = "button";
          editB.className = "icon-btn icon-btn-sm edit-btn";
          editB.title = "Editar nombre";
          editB.appendChild(createSvgIcon("edit"));
          editB.addEventListener("click", () => {
            editingAsistenteCfgKey = key;
            renderAsistentesConfigList();
          });
          const visB = document.createElement("button");
          visB.type = "button";
          visB.className = "icon-btn icon-btn-sm";
          visB.title = item.visible === false ? "Mostrar sección" : "Ocultar sección";
          visB.setAttribute("aria-label", item.visible === false ? "Mostrar sección" : "Ocultar sección");
          visB.innerHTML = item.visible === false
            ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
          visB.addEventListener("click", () => {
            item.visible = item.visible === false;
            persistAppState();
            renderAsistentesConfigList();
            renderAttendanceDistribution();
          });
          li.appendChild(span);
          li.appendChild(editB);
          li.appendChild(visB);
        }
        asistentesConfigListEl.appendChild(li);
      });
    };
    renderAsistentesConfigList();

    renderAttendanceDistribution();
    renderTrazadosAnteriores();
    renderHistoryList();
    s1ComboControllers.forEach((ctrl) => ctrl.syncAvailability());
  }

  function handleDocumentClick(target) {
    if (target instanceof Node && !target.isConnected) return;
    [tenidaTipoCombo, tenidaGradoCombo, ...s1ComboControllers].forEach((ctrl) => {
      if (!ctrl.containsTarget(target)) {
        ctrl.close();
      }
    });
  }

  return {
    renderAll,
    handleDocumentClick,
    closeAllMenus,
    setSwitchViewHandler: (fn) => {
      switchViewHandler = fn;
    },
  };
}
