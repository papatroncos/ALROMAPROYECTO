import { initializeData, updateTenidaField } from "./data-service.js";
import { createUIController } from "./ui.js";

const dom = {
  tenidaTipoWrapper: document.getElementById("tenida-tipo-wrapper"),
  tenidaTipoEl: document.getElementById("tenida-tipo"),
  tenidaTipoToggle: document.getElementById("tenida-tipo-toggle"),
  tenidaTipoListbox: document.getElementById("tenida-tipo-listbox"),
  tenidaFechaEl: document.getElementById("tenida-fecha"),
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
  selectFeedback: document.getElementById("select-feedback"),
  selectFeedbackText: document.getElementById("select-feedback-text"),
  selectedCount: document.getElementById("selected-count"),
  selectedEmpty: document.getElementById("selected-empty"),
  selectedList: document.getElementById("selected-list"),
  s2ComboWrapper: document.getElementById("combo-wrapper"),
  s2PersonSearch: document.getElementById("person-search"),
  s2ComboToggle: document.getElementById("combo-toggle"),
  s2ComboListbox: document.getElementById("combo-listbox"),
  confirmModal: document.getElementById("confirm-modal"),
  confirmModalTitle: document.getElementById("confirm-modal-title"),
  confirmModalMessage: document.getElementById("confirm-modal-message"),
  confirmModalCancel: document.getElementById("confirm-modal-cancel"),
  confirmModalConfirm: document.getElementById("confirm-modal-confirm"),
};

const ui = createUIController(dom);

dom.tenidaFechaEl.addEventListener("change", () => {
  updateTenidaField("fecha", dom.tenidaFechaEl.value);
});

document.addEventListener("click", (e) => {
  ui.handleDocumentClick(e.target);
});

initializeData();
ui.renderAll();
