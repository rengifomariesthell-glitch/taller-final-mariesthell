const DB_NAME = "cetpro-maynas-documents";
const DB_VERSION = 1;
const STORE_NAME = "documents";
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx"]);
const SAMPLE_DOCUMENTS = [
  { id: "sample-1", title: "Plan de estudios - Computación e informática", type: "Plan de estudios", program: "Computación e informática", period: "2026-II", teacher: "María Fernanda Ríos", date: "2026-11-08T10:30:00.000Z", status: "approved", reviewer: "Dirección", reviewNote: "Documento aprobado. Gracias por el envío.", fileName: "plan_estudios_computacion.pdf", fileSize: 2480000, demo: true },
  { id: "sample-2", title: "Sílabo de Ofimática básica", type: "Sílabo", program: "Computación e informática", period: "2026-II", teacher: "Carlos Mendoza Ruiz", date: "2026-11-12T14:15:00.000Z", status: "review", reviewer: "", reviewNote: "", fileName: "silabo_ofimatica.pdf", fileSize: 1840000, demo: true },
  { id: "sample-3", title: "Ficha de actividad - Ensamblaje de PC", type: "Ficha de actividad", program: "Soporte técnico", period: "2026-II", teacher: "Lucía del Águila Paredes", date: "2026-11-14T09:10:00.000Z", status: "observed", reviewer: "Coordinación académica", reviewNote: "Por favor, completar los criterios de evaluación y consignar la duración de cada actividad antes de volver a enviar.", fileName: "ficha_actividad_ensamblaje.docx", fileSize: 960000, demo: true },
  { id: "sample-4", title: "Hoja de información - Redes LAN", type: "Hoja de información", program: "Computación e informática", period: "2026-II", teacher: "José Antonio Pinedo", date: "2026-11-15T16:40:00.000Z", status: "review", reviewer: "", reviewNote: "", fileName: "hoja_informacion_redes.pdf", fileSize: 3260000, demo: true },
  { id: "sample-5", title: "Hoja de práctica - Instalación de software", type: "Hoja de práctica", program: "Soporte técnico", period: "2026-II", teacher: "Rosa M. Salazar", date: "2026-11-18T11:25:00.000Z", status: "approved", reviewer: "Coordinación académica", reviewNote: "Aprobado para su aplicación en el taller.", fileName: "hoja_practica_instalacion.pdf", fileSize: 1470000, demo: true }
];

const roleDetails = {
  teacher: { label: "Docente", name: "Docente Maynas", initials: "DM", title: "Buen día, docente", subtitle: "Organiza y envía tus documentos académicos desde un solo lugar." },
  coordinator: { label: "Coordinación académica", name: "Coordinación académica", initials: "CA", title: "Buen día, coordinación", subtitle: "Revisa los envíos docentes y acompaña el proceso académico." },
  director: { label: "Director", name: "Director CETPRO", initials: "DI", title: "Buen día, director", subtitle: "Supervisa el avance y valida los documentos institucionales." }
};

const statusDetails = {
  review: { label: "En revisión", className: "status-review" },
  observed: { label: "Observado", className: "status-observed" },
  approved: { label: "Aprobado", className: "status-approved" }
};

const state = { role: "teacher", view: "dashboard", documents: [], selectedId: null, database: null, toastTimer: null };
const byId = (id) => document.getElementById(id);
const openRequest = indexedDB.open(DB_NAME, DB_VERSION);

openRequest.onupgradeneeded = () => {
  const database = openRequest.result;
  if (!database.objectStoreNames.contains(STORE_NAME)) {
    database.createObjectStore(STORE_NAME, { keyPath: "id" });
  }
};

openRequest.onsuccess = () => {
  state.database = openRequest.result;
  loadDocuments();
};

openRequest.onerror = () => {
  showToast("No se pudo iniciar el almacenamiento local. Prueba en un navegador actualizado.");
  setLoadingError();
};

function setLoadingError() {
  byId("documents-body").innerHTML = "";
  byId("empty-state").classList.remove("hidden");
  byId("empty-state").querySelector("strong").textContent = "No se pudo cargar el almacenamiento";
  byId("empty-state").querySelector("p").textContent = "Revisa la configuración del navegador y vuelve a cargar la página.";
}

function transaction(mode, operation) {
  return new Promise((resolve, reject) => {
    const tx = state.database.transaction(STORE_NAME, mode);
    const request = operation(tx.objectStore(STORE_NAME));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Error en el almacenamiento local."));
    tx.onabort = () => reject(tx.error || new Error("No se pudo completar el almacenamiento local."));
  });
}

async function loadDocuments() {
  try {
    const savedDocuments = await transaction("readonly", (store) => store.getAll());
    const savedIds = new Set(savedDocuments.map((doc) => doc.id));
    state.documents = [...savedDocuments, ...SAMPLE_DOCUMENTS.filter((doc) => !savedIds.has(doc.id))].sort((a, b) => new Date(b.date) - new Date(a.date));
    render();
  } catch (error) {
    console.error("No se pudieron cargar los documentos:", error);
    setLoadingError();
  }
}

function render() {
  const role = roleDetails[state.role];
  byId("sidebar-name").textContent = role.name;
  byId("sidebar-role").textContent = role.label;
  byId("sidebar-avatar").textContent = role.initials;
  byId("top-avatar").textContent = role.initials;
  byId("page-title").innerHTML = `${role.title} <span class="wave">✦</span>`;
  byId("page-subtitle").textContent = role.subtitle;
  byId("upload-open").classList.toggle("hidden", state.role !== "teacher");
  byId("stat-total").textContent = state.documents.length;
  byId("stat-review").textContent = state.documents.filter((doc) => doc.status === "review").length;
  byId("stat-observed").textContent = state.documents.filter((doc) => doc.status === "observed").length;
  byId("stat-approved").textContent = state.documents.filter((doc) => doc.status === "approved").length;
  byId("nav-count").textContent = state.documents.length;
  byId("review-count").textContent = state.documents.filter((doc) => doc.status === "review").length;
  byId("breadcrumb-current").textContent = state.view === "review" ? "Por revisar" : state.view === "documents" ? "Documentos" : "Panel general";
  byId("table-title").textContent = state.view === "review" ? "Documentos por revisar" : state.view === "documents" ? "Todos los documentos" : "Documentos recientes";
  renderDocuments();
}

function renderDocuments() {
  const search = byId("search-input").value.trim().toLocaleLowerCase("es");
  const statusFilter = byId("status-filter").value;
  const typeFilter = byId("type-filter").value;
  let documents = state.documents.filter((doc) => {
    const matchesSearch = `${doc.title} ${doc.type} ${doc.program} ${doc.teacher}`.toLocaleLowerCase("es").includes(search);
    return matchesSearch && (statusFilter === "all" || doc.status === statusFilter) && (typeFilter === "all" || doc.type === typeFilter) && (state.view !== "review" || doc.status === "review");
  });
  if (state.view === "dashboard") documents = documents.slice(0, 5);
  const body = byId("documents-body");
  body.innerHTML = documents.map(documentRow).join("");
  body.querySelectorAll("[data-open-document]").forEach((button) => {
    button.addEventListener("click", () => openDetails(button.dataset.openDocument));
  });
  byId("empty-state").classList.toggle("hidden", documents.length > 0);
  byId("results-count").textContent = `Mostrando ${documents.length} documento${documents.length === 1 ? "" : "s"}`;
}

function documentRow(doc) {
  const status = statusDetails[doc.status];
  const extension = doc.fileName.split(".").pop().toLowerCase();
  const iconClass = extension === "pdf" ? "pdf" : "doc";
  const initials = doc.teacher.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const reviewer = doc.reviewer || "—";
  return `<tr>
    <td><div class="doc-cell"><span class="file-icon ${iconClass}"><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg></span><span class="doc-info"><strong title="${escapeHtml(doc.title)}">${escapeHtml(doc.title)}</strong><small>${escapeHtml(doc.type)} · ${escapeHtml(doc.period)}</small></span></div></td>
    <td><span class="teacher-cell"><span class="mini-avatar">${escapeHtml(initials)}</span>${escapeHtml(doc.teacher)}</span></td>
    <td class="date-cell">${formatDate(doc.date)}</td><td><span class="status-badge ${status.className}">${status.label}</span></td><td class="reviewer-cell">${escapeHtml(reviewer)}</td>
    <td><button class="icon-button row-action" data-open-document="${escapeHtml(doc.id)}" aria-label="Ver ${escapeHtml(doc.title)}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg></button></td>
  </tr>`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function showModal(id) {
  byId(id).classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModals() {
  document.querySelectorAll(".modal-backdrop").forEach((modal) => modal.classList.add("hidden"));
  document.body.style.overflow = "";
}

function showToast(message) {
  const toast = byId("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
}

async function openDetails(id) {
  const doc = state.documents.find((item) => item.id === id);
  if (!doc) return;
  state.selectedId = id;
  const status = statusDetails[doc.status];
  byId("detail-title").textContent = doc.title;
  byId("detail-subtitle").textContent = `${doc.type} · ${doc.period}`;
  const storedFile = doc.demo ? null : await transaction("readonly", (store) => store.get(doc.id));
  const fileLink = storedFile?.file ? `<a class="download-link" href="${URL.createObjectURL(storedFile.file)}" download="${escapeHtml(doc.fileName)}"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg>Descargar</a>` : `<span class="detail-label">${doc.demo ? "Archivo de demostración" : "Archivo no disponible"}</span>`;
  byId("detail-body").innerHTML = `
    <div class="detail-meta"><div class="meta-item"><span>DOCENTE</span><strong>${escapeHtml(doc.teacher)}</strong></div><div class="meta-item"><span>PROGRAMA</span><strong>${escapeHtml(doc.program)}</strong></div><div class="meta-item"><span>FECHA DE ENVÍO</span><strong>${formatDate(doc.date)}</strong></div><div class="meta-item"><span>ESTADO ACTUAL</span><strong><span class="status-badge ${status.className}">${status.label}</span></strong></div></div>
    <div class="detail-file"><span class="file-icon ${doc.fileName.endsWith(".pdf") ? "pdf" : "doc"}"><svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg></span><span class="detail-file-copy"><strong>${escapeHtml(doc.fileName)}</strong><small>${formatFileSize(doc.fileSize)}</small></span>${fileLink}</div>
    ${doc.reviewNote ? `<div class="review-note"><strong>Observaciones de ${escapeHtml(doc.reviewer || "revisión")}</strong><p>${escapeHtml(doc.reviewNote)}</p></div>` : ""}
    ${state.role !== "teacher" ? `<div class="review-editor"><label for="review-note-input">Comentario para el docente</label><textarea id="review-note-input" placeholder="Escribe observaciones o recomendaciones para el docente...">${escapeHtml(doc.status === "observed" ? doc.reviewNote : "")}</textarea></div>` : ""}
  `;
  const actions = byId("detail-actions");
  if (state.role === "teacher") {
    actions.innerHTML = `<button type="button" class="button button-outline" data-close-modal>Cerrar</button>${doc.status === "observed" ? `<button type="button" class="button button-primary" id="resubmit-document">Volver a enviar</button>` : ""}`;
    byId("resubmit-document")?.addEventListener("click", () => openResubmit(doc));
  } else if (doc.status === "review" || doc.status === "observed") {
    actions.innerHTML = `<button type="button" class="button button-outline" data-close-modal>Cerrar</button><button type="button" class="button button-outline" id="mark-observed">Solicitar corrección</button><button type="button" class="button button-primary" id="approve-document">Aprobar documento</button>`;
    byId("mark-observed").addEventListener("click", () => updateReview(doc, "observed"));
    byId("approve-document").addEventListener("click", () => updateReview(doc, "approved"));
  } else {
    actions.innerHTML = `<button type="button" class="button button-outline" data-close-modal>Cerrar</button>`;
  }
  byId("detail-modal").querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", closeModals));
  showModal("detail-modal");
}

async function updateReview(doc, status) {
  const note = byId("review-note-input")?.value.trim() || "";
  if (status === "observed" && !note) {
    const error = byId("detail-error");
    error.textContent = "Escribe las observaciones que debe atender el docente.";
    error.classList.remove("hidden");
    return;
  }
  const updated = { ...doc, status, reviewer: roleDetails[state.role].label, reviewNote: note };
  try {
    if (!doc.demo) await transaction("readwrite", (store) => store.put(updated));
    state.documents = state.documents.map((item) => item.id === doc.id ? updated : item);
    closeModals();
    render();
    showToast(status === "approved" ? "Documento aprobado correctamente." : "Se enviaron las observaciones al docente.");
  } catch (error) {
    console.error("No se pudo guardar la revisión:", error);
    const message = byId("detail-error");
    message.textContent = "No se pudo guardar la revisión. Inténtalo nuevamente.";
    message.classList.remove("hidden");
  }
}

function openResubmit(doc) {
  closeModals();
  byId("upload-form").reset();
  byId("upload-form").elements.type.value = doc.type;
  byId("upload-form").elements.teacher.value = doc.teacher;
  byId("upload-form").elements.program.value = doc.program;
  byId("upload-form").elements.period.value = doc.period;
  byId("upload-form").elements.title.value = doc.title;
  byId("upload-form").dataset.resubmitId = doc.id;
  byId("upload-error").classList.add("hidden");
  byId("selected-file").classList.add("hidden");
  showModal("upload-modal");
}

byId("role-select").addEventListener("change", (event) => {
  state.role = event.target.value;
  render();
});
document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
    state.view = link.dataset.view;
    byId("sidebar").classList.remove("open");
    render();
  });
});
["search-input", "status-filter", "type-filter"].forEach((id) => byId(id).addEventListener(id === "search-input" ? "input" : "change", renderDocuments));
byId("view-all").addEventListener("click", () => document.querySelector('[data-view="documents"]').click());
byId("upload-open").addEventListener("click", () => {
  byId("upload-form").reset();
  delete byId("upload-form").dataset.resubmitId;
  byId("upload-error").classList.add("hidden");
  byId("selected-file").classList.add("hidden");
  showModal("upload-modal");
});
byId("empty-upload").addEventListener("click", () => byId("upload-open").click());
document.querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", closeModals));
byId("menu-toggle").addEventListener("click", () => byId("sidebar").classList.toggle("open"));
byId("notice-close")?.addEventListener("click", () => document.querySelector(".notice-banner").classList.add("hidden"));
document.querySelector(".notice-close").addEventListener("click", () => document.querySelector(".notice-banner").classList.add("hidden"));
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModals(); });

byId("file-input").addEventListener("change", () => {
  const file = byId("file-input").files[0];
  const selected = byId("selected-file");
  if (file) {
    selected.textContent = `${file.name} · ${formatFileSize(file.size)}`;
    selected.classList.remove("hidden");
  } else selected.classList.add("hidden");
});

const dropZone = byId("drop-zone");
dropZone.addEventListener("dragover", (event) => { event.preventDefault(); dropZone.classList.add("dragover"); });
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropZone.classList.remove("dragover");
  const file = event.dataTransfer.files[0];
  if (file) {
    const transfer = new DataTransfer();
    transfer.items.add(file);
    byId("file-input").files = transfer.files;
    byId("file-input").dispatchEvent(new Event("change"));
  }
});

byId("upload-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const file = byId("file-input").files[0];
  const error = byId("upload-error");
  error.classList.add("hidden");
  if (!file) return showUploadError("Selecciona un archivo para continuar.");
  const extension = file.name.split(".").pop().toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(extension)) return showUploadError("El formato no es compatible. Adjunta PDF, Word, Excel o PowerPoint.");
  if (file.size > MAX_FILE_SIZE) return showUploadError("El archivo supera el límite de 15 MB.");
  if (!state.database) return showUploadError("El almacenamiento local no está disponible. Recarga la página e inténtalo nuevamente.");
  const formData = new FormData(form);
  const resubmitId = form.dataset.resubmitId;
  const oldDoc = resubmitId ? state.documents.find((doc) => doc.id === resubmitId) : null;
  const document = {
    id: resubmitId || crypto.randomUUID(),
    title: formData.get("title").trim(),
    type: formData.get("type"),
    program: formData.get("program").trim(),
    period: formData.get("period").trim(),
    teacher: oldDoc?.teacher || formData.get("teacher").trim(),
    date: new Date().toISOString(),
    status: "review",
    reviewer: "",
    reviewNote: "",
    fileName: file.name,
    fileSize: file.size,
    file
  };
  try {
    await transaction("readwrite", (store) => store.put(document));
    closeModals();
    form.reset();
    delete form.dataset.resubmitId;
    await loadDocuments();
    showToast(resubmitId ? "Documento corregido y enviado nuevamente a revisión." : "Documento enviado a revisión correctamente.");
  } catch (saveError) {
    console.error("No se pudo guardar el documento:", saveError);
    showUploadError("No se pudo guardar el documento. Revisa el espacio disponible e inténtalo nuevamente.");
  }
});

function showUploadError(message) {
  const error = byId("upload-error");
  error.textContent = message;
  error.classList.remove("hidden");
}
