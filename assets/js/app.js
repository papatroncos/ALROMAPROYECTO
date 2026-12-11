import { initializeData, saveTenida } from "./data-service.js";
import { createUIController } from "./ui.js";

const dom = {
  tenidaTipoEl: document.getElementById("tenida-tipo"),
  tenidaFechaEl: document.getElementById("tenida-fecha"),
  tenidaGradoEl: document.getElementById("tenida-grado"),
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
};

const ui = createUIController(dom);

dom.tenidaTipoEl.addEventListener("change", () => {
  saveTenida("tipo", dom.tenidaTipoEl.value);
});

dom.tenidaFechaEl.addEventListener("change", () => {
  saveTenida("fecha", dom.tenidaFechaEl.value);
});

dom.tenidaGradoEl.addEventListener("change", () => {
  saveTenida("gradoTrabajo", dom.tenidaGradoEl.value);
});

document.addEventListener("click", (e) => {
  ui.handleDocumentClick(e.target);
});

ui.populateTenidaCatalogs();
initializeData();
ui.renderAll();
