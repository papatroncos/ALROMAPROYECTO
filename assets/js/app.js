import { initializeData, updateTenidaField } from "./data-service.js";
import { createUIController } from "./ui.js";

const dom = {
  btnGuardarActa: document.getElementById("btn-guardar-acta"),
  btnCancelarEdicion: document.getElementById("btn-cancelar-edicion"),
  btnGenerarWord: document.getElementById("btn-generar-word"),
  btnNuevaTenida: document.getElementById("btn-nueva-tenida"),
  editingActaBanner: document.getElementById("editing-acta-banner"),
  editingActaBannerText: document.getElementById("editing-acta-banner-text"),
  sidebarPendingBadge: document.getElementById("sidebar-pending-badge"),
  historyCount: document.getElementById("history-count"),
  historyEmpty: document.getElementById("history-empty"),
  historyList: document.getElementById("history-list"),
  viewActaModal: document.getElementById("view-acta-modal"),
  viewActaModalTitle: document.getElementById("view-acta-modal-title"),
  viewActaModalBody: document.getElementById("view-acta-modal-body"),
  viewActaModalClose: document.getElementById("view-acta-modal-close"),
  viewActaModalOk: document.getElementById("view-acta-modal-ok"),
  tenidaNumeroEl: document.getElementById("tenida-numero"),
  tenidaTipoWrapper: document.getElementById("tenida-tipo-wrapper"),
  tenidaTipoEl: document.getElementById("tenida-tipo"),
  tenidaTipoToggle: document.getElementById("tenida-tipo-toggle"),
  tenidaTipoListbox: document.getElementById("tenida-tipo-listbox"),
  tenidaFechaEl: document.getElementById("tenida-fecha"),
  tenidaFechaPickerBtn: document.getElementById("tenida-fecha-picker-btn"),
  tenidaFechaNativeEl: document.getElementById("tenida-fecha-native"),
  tenidaGradoWrapper: document.getElementById("tenida-grado-wrapper"),
  tenidaGradoEl: document.getElementById("tenida-grado"),
  tenidaGradoToggle: document.getElementById("tenida-grado-toggle"),
  tenidaGradoListbox: document.getElementById("tenida-grado-listbox"),
  tenidaFeedback: document.getElementById("tenida-feedback"),
  tenidaFeedbackText: document.getElementById("tenida-feedback-text"),
  registerFeedback: document.getElementById("register-feedback"),
  registerFeedbackText: document.getElementById("register-feedback-text"),
  registeredCount: document.getElementById("registered-count"),
  s1Boxes: document.getElementById("s1-boxes"),
  s1SelectedCount: document.getElementById("s1-selected-count"),
  s1SelectedEmpty: document.getElementById("s1-selected-empty"),
  s1SelectedList: document.getElementById("s1-selected-list"),
  proTemporeInput: document.getElementById("pro-tempore-input"),
  sackCirculationTitleInput: document.getElementById("sack-circulation-title-input"),
  proSackLabelInput: document.getElementById("pro-sack-label-input"),
  sackCirculationTitleEl: document.getElementById("sack-circulation-title"),
  sackProLabelTextEl: document.getElementById("sack-pro-label-text"),
  sackBeneficenciaCheck: document.getElementById("sack-beneficencia-check"),
  sackBeneficenciaAmount: document.getElementById("sack-beneficencia-amount"),
  sackProCheck: document.getElementById("sack-pro-check"),
  sackProAmount: document.getElementById("sack-pro-amount"),
  conclusionRadios: Array.from(document.querySelectorAll('input[name="tenida-conclusion"]')),
  institutionInput: document.getElementById("institution-input"),
  btnAddInstitution: document.getElementById("btn-add-institution"),
  institutionsEmpty: document.getElementById("institutions-empty"),
  institutionsList: document.getElementById("institutions-list"),
  institutionsDropdown: document.getElementById("institutions-dropdown"),
  institutionsDropdownToggle: document.getElementById("institutions-dropdown-toggle"),
  institutionsDropdownLabel: document.getElementById("institutions-dropdown-label"),
  institutionsDropdownPanel: document.getElementById("institutions-dropdown-panel"),
  institutionsSearchInput: document.getElementById("institutions-search-input"),
  planchaSinNumero: document.getElementById("plancha-sin-numero"),
  planchaNumero: document.getElementById("plancha-numero"),
  planchaTipoRadios: Array.from(document.querySelectorAll('input[name="plancha-tipo-remitente"]')),
  planchaRemitenteWrapper: document.getElementById("plancha-remitente-wrapper"),
  planchaRemitenteInput: document.getElementById("plancha-remitente-input"),
  planchaRemitenteToggle: document.getElementById("plancha-remitente-toggle"),
  planchaRemitenteListbox: document.getElementById("plancha-remitente-listbox"),
  planchaContenido: document.getElementById("plancha-contenido"),
  attendanceGroupsContainer: document.getElementById("attendance-groups-container"),
  btnAddTrazado: document.getElementById("btn-add-trazado"),
  bajoMalleteControl: document.getElementById("bajo-mallete-control"),
  toggleBajoMalleteEl: document.getElementById("toggle-bajo-mallete"),
  trazadosLimitNote: document.getElementById("trazados-limit-note"),
  trazadosEmpty: document.getElementById("trazados-empty"),
  trazadosList: document.getElementById("trazados-list"),
  confirmModal: document.getElementById("confirm-modal"),
  confirmModalTitle: document.getElementById("confirm-modal-title"),
  confirmModalMessage: document.getElementById("confirm-modal-message"),
  confirmModalCancel: document.getElementById("confirm-modal-cancel"),
  confirmModalConfirm: document.getElementById("confirm-modal-confirm"),
};

const ui = createUIController(dom);

document.addEventListener("click", (e) => {
  ui.handleDocumentClick(e.target);
});

const subnavEl = document.querySelector(".subnav");
const subnavTabs = Array.from(document.querySelectorAll(".subnav-tab"));
const viewPanels = {
  acta: document.getElementById("view-acta"),
  plantilla: document.getElementById("view-plantilla"),
  actas: document.getElementById("view-actas"),
};
const pageHeaderActions = document.querySelector(".page-header-actions");

const viewTitleEl = document.getElementById("view-title");
const viewSubtitleEl = document.getElementById("view-subtitle");
const VIEW_META = {
  acta: {
    title: "Creación de acta",
    subtitle: "Completa los datos y cargos correspondientes a la tenida.",
  },
  plantilla: {
    title: "Plantilla maestra de cargos",
    subtitle: "Define los titulares que servirán como base para nuevas tenidas.",
  },
  actas: {
    title: "Actas guardadas",
    subtitle: "Consulta, edita o vuelve a generar documentos anteriores.",
  },
};

function setActiveView(viewName) {
  ui.closeAllMenus();
  subnavTabs.forEach((tab) => {
    const isActive = tab.dataset.view === viewName;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-selected", isActive ? "true" : "false");
    tab.setAttribute("tabindex", isActive ? "0" : "-1");
  });
  Object.entries(viewPanels).forEach(([key, panel]) => {
    if (panel) {
      panel.hidden = key !== viewName;
    }
  });
  if (viewTitleEl && VIEW_META[viewName]) {
    viewTitleEl.textContent = VIEW_META[viewName].title;
  }
  if (viewSubtitleEl && VIEW_META[viewName]) {
    viewSubtitleEl.textContent = VIEW_META[viewName].subtitle;
  }
}

ui.setSwitchViewHandler(setActiveView);

if (subnavEl) {
  subnavEl.addEventListener("click", (e) => {
    const tab = e.target.closest(".subnav-tab");
    if (!tab || !tab.dataset.view) return;
    setActiveView(tab.dataset.view);
  });

  subnavEl.addEventListener("keydown", (e) => {
    const currentIdx = subnavTabs.indexOf(document.activeElement);
    if (currentIdx === -1) return;
    let nextIdx = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (currentIdx + 1) % subnavTabs.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (currentIdx - 1 + subnavTabs.length) % subnavTabs.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = subnavTabs.length - 1;
    }
    if (nextIdx !== -1) {
      e.preventDefault();
      subnavTabs[nextIdx].focus();
      setActiveView(subnavTabs[nextIdx].dataset.view);
    }
  });
}

initializeData();
ui.renderAll();
setActiveView("acta");
