import { getState, nextCertificateId, saveRecord, saveBatch, deleteRecord, saveAsset } from "./state.js";
import { certificateHtml, hydrateQrCodes, normalizeRecord, templateNames, formatDate, verificationUrl } from "./templates.js";
import { exportCertificate, fileToDataUrl, certificateBlob, certificateFileName } from "./generator.js";
import { syncBatch, syncCertificate, syncDeleteCertificate } from "./api.js";

const routes = {
  dashboard: { title: "Dashboard", file: "dashboard.html", init: initDashboard },
  single: { title: "Single Certificate", file: "single.html", init: initSingle },
  bulk: { title: "Bulk Certificate", file: "bulk.html", init: initBulk },
  templates: { title: "Template Management", file: "templates.html", init: initTemplates },
  downloads: { title: "Download Center", file: "downloads.html", init: initDownloads },
  history: { title: "History", file: "history.html", init: initHistory },
  settings: { title: "Signature & Stamp", file: "settings.html", init: initSettings }
};

let activeRoute = "dashboard";
let bulkRows = [
  { selected: true, studentName: "Rahul", courseName: "MS Office", grade: "A", totalMarks: "88/100", percentage: "88.00%", result: "PASS" },
  { selected: true, studentName: "Priya", courseName: "Tally", grade: "A+", totalMarks: "92/100", percentage: "92.00%", result: "PASS" },
  { selected: true, studentName: "Amit", courseName: "CCC", grade: "B+", totalMarks: "79/100", percentage: "79.00%", result: "PASS" },
  { selected: false, studentName: "Neha", courseName: "Web Design", grade: "A", totalMarks: "86/100", percentage: "86.00%", result: "PASS" }
];

await boot();

async function boot() {
  await loadFragment("sidebar", "../html/components/sidebar.html");
  await loadFragment("topbar", "../html/components/topbar.html");
  bindShell();
  await navigate(location.hash.replace("#", "") || "dashboard");
}

async function loadFragment(id, path) {
  document.getElementById(id).innerHTML = await fetch(path).then((res) => res.text());
}

function bindShell() {
  document.body.addEventListener("click", (event) => {
    const nav = event.target.closest("[data-route], [data-route-jump]");
    if (nav) navigate(nav.dataset.route || nav.dataset.routeJump);
  });

  document.getElementById("menuToggle").addEventListener("click", () => {
    document.body.classList.toggle("sidebar-open");
  });
}

async function navigate(route) {
  if (!routes[route]) route = "dashboard";
  activeRoute = route;
  const config = routes[route];
  document.getElementById("pageTitle").textContent = config.title;
  document.getElementById("appView").innerHTML = await fetch(`../html/sections/${config.file}`).then((res) => res.text());
  document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("is-active", item.dataset.route === route));
  document.body.classList.remove("sidebar-open");
  history.replaceState(null, "", `#${route}`);
  config.init();
  refreshIcons();
}

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

function toast(message) {
  const node = document.getElementById("toast");
  node.textContent = message;
  node.classList.add("is-visible");
  setTimeout(() => node.classList.remove("is-visible"), 2400);
}

function initDashboard() {
  const state = getState();
  const records = state.records;
  const today = new Date().toDateString();
  const thisMonth = new Date().getMonth();
  const examCount = records.filter((r) => r.template !== "course").length;
  const courseCount = records.filter((r) => r.template === "course").length;
  const stats = [
    ["Certificates Today", records.filter((r) => new Date(r.createdAt).toDateString() === today).length, "calendar-check"],
    ["Certificates This Week", records.filter((r) => daysAgo(r.createdAt) <= 7).length, "trending-up"],
    ["Certificates This Month", records.filter((r) => new Date(r.createdAt).getMonth() === thisMonth).length, "bar-chart-3"],
    ["Total Generated", records.length, "award"]
  ];
  document.getElementById("statsGrid").innerHTML = stats.map(([label, value, icon]) => `<div class="stat-card"><i data-lucide="${icon}"></i><p class="eyebrow">${label}</p><strong>${value}</strong></div>`).join("");

  const total = Math.max(records.length, 1);
  document.getElementById("typeChart").innerHTML = `
    <div class="donut" style="--exam:${Math.round((examCount / total) * 100)}"><span>${records.length}</span></div>
    <div class="chart-legend">
      <div><span class="legend-dot exam"></span><strong>${examCount}</strong> Examination</div>
      <div><span class="legend-dot course"></span><strong>${courseCount}</strong> Course Completion</div>
    </div>
  `;

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const count = records.filter((r) => new Date(r.createdAt).toDateString() === date.toDateString()).length;
    return { label: date.toLocaleDateString("en-IN", { weekday: "short" }), count };
  });
  const max = Math.max(...days.map((day) => day.count), 1);
  document.getElementById("weeklyChart").innerHTML = days.map((day) => `
    <div class="bar-item"><div class="bar-track"><span style="height:${Math.max(8, (day.count / max) * 100)}%"></span></div><strong>${day.count}</strong><small>${day.label}</small></div>
  `).join("");

  const activity = state.batches.slice(0, 4);
  document.getElementById("activityList").innerHTML = (activity.length ? activity : [
    { name: "MS Office Batch", count: 120, template: "exam", createdAt: new Date().toISOString() },
    { name: "Tally Batch", count: 45, template: "course", createdAt: new Date().toISOString() },
    { name: "CCC Batch", count: 80, template: "exam", createdAt: new Date().toISOString() },
    { name: "Web Design Batch", count: 30, template: "course", createdAt: new Date().toISOString() }
  ]).map((item) => `<div class="activity-item"><div><strong>${item.name}</strong><span>${templateNames[item.template] || "Batch"}</span></div><b>${item.count} Certificates</b></div>`).join("");

  const dashboardSearch = document.getElementById("dashboardSearch");
  const dashboardFilter = document.getElementById("dashboardFilter");
  const renderDashboardResults = () => {
    const results = filterRecords(getState().records, dashboardSearch.value, dashboardFilter.value).slice(0, 8);
    document.getElementById("dashboardResults").innerHTML = results.length ? results.map((record) => `
      <div class="activity-item"><div><strong>${record.studentName}</strong><span>${record.certificateId} | ${record.courseName}</span></div><b>${templateNames[record.template] || "Exam"}</b></div>
    `).join("") : `<p class="muted">No matching certificates found.</p>`;
  };
  dashboardSearch.addEventListener("input", renderDashboardResults);
  dashboardFilter.addEventListener("change", renderDashboardResults);
  renderDashboardResults();
}

function daysAgo(value) {
  return Math.floor((Date.now() - new Date(value).getTime()) / 86400000);
}

function initSingle() {
  const form = document.getElementById("singleForm");
  form.issueDate.value = new Date().toISOString().slice(0, 10);
  form.certificateId.value = nextCertificateId();
  const preview = document.getElementById("singleCertificate");
  const updateCourseFields = () => form.classList.toggle("is-course", form.template.value === "course");
  updateCourseFields();
  const render = async () => {
    updateCourseFields();
    const record = formRecord(form);
    preview.innerHTML = certificateHtml(record);
    await hydrateQrCodes(preview);
  };
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.querySelectorAll("[data-generate]").forEach((button) => {
    button.addEventListener("click", async () => {
      const record = formRecord(form);
      record.createdAt = new Date().toISOString();
      record.verificationUrl = verificationUrl(record);
      saveRecord(record);
      syncCertificate(record);
      await exportCertificate(preview.querySelector(".certificate"), button.dataset.generate, certificateFileName(record));
      form.certificateId.value = nextCertificateId();
      await render();
      toast("Certificate generated and saved in history.");
    });
  });
  render();
}

function formRecord(form) {
  const state = getState();
  const data = Object.fromEntries(new FormData(form).entries());
  data.includeSignature = form.includeSignature ? form.includeSignature.checked : true;
  data.includeStamp = form.includeStamp ? form.includeStamp.checked : true;
  data.signature = state.assets.signature;
  data.stamp = state.assets.stamp;
  return normalizeRecord(data);
}

function initBulk() {
  const form = document.getElementById("bulkForm");
  const tbody = document.getElementById("bulkRows");
  const progress = document.getElementById("bulkProgress");
  const status = document.getElementById("bulkStatus");
  const bulkPreview = document.getElementById("bulkCertificatePreview");

  const renderBulkPreview = async () => {
    const sample = selectedRows()[0] || bulkRows[0];
    if (!sample || !bulkPreview) return;
    const record = normalizeRecord({ ...sample, template: form.template.value, certificateId: sample.certificateId || "SAMYAK-2026-PREVIEW", issueDate: new Date().toISOString().slice(0, 10) });
    bulkPreview.innerHTML = certificateHtml(record);
    await hydrateQrCodes(bulkPreview);
  };

  const renderRows = () => {
    const from = Number(form.fromRow.value || 1);
    const to = Number(form.toRow.value || bulkRows.length);
    tbody.innerHTML = bulkRows.map((row, index) => {
      const rowNumber = index + 1;
      const disabled = rowNumber < from || rowNumber > to ? "disabled" : "";
      return `<tr>
        <td><input type="checkbox" data-row="${index}" ${row.selected ? "checked" : ""} ${disabled}></td>
        <td>${rowNumber}</td>
        <td>${row.studentName}</td>
        <td>${row.courseName}</td>
        <td>${row.grade || ""}</td>
      </tr>`;
    }).join("");
    updateSummary();
  };

  const selectedRows = () => {
    const from = Number(form.fromRow.value || 1);
    const to = Number(form.toRow.value || bulkRows.length);
    return bulkRows.filter((row, index) => row.selected && index + 1 >= from && index + 1 <= to);
  };

  const updateSummary = () => {
    const selected = selectedRows().length;
    document.getElementById("bulkSummary").innerHTML = `
      <span>Total Records Found: ${bulkRows.length}</span>
      <span>Records Selected: ${selected}</span>
      <span>Template Selected: ${templateNames[form.template.value]}</span>
      <span>Certificate Type: ${form.template.value === "course" ? "Course Completion" : "Exam"}</span>
    `;
  };

  form.addEventListener("input", renderRows);
  form.addEventListener("change", async (event) => {
    if (event.target.name === "file" && event.target.files[0]) {
      bulkRows = await parseStudentFile(event.target.files[0]);
      bulkRows.forEach((row) => row.selected = true);
      form.toRow.value = bulkRows.length;
      toast(`${bulkRows.length} records loaded.`);
    }
    renderRows();
  });

  tbody.addEventListener("change", (event) => {
    if (event.target.matches("[data-row]")) {
      bulkRows[Number(event.target.dataset.row)].selected = event.target.checked;
      updateSummary();
    }
  });

  document.getElementById("generateBulk").addEventListener("click", async () => {
    const selected = selectedRows();
    if (!selected.length) return toast("Select at least one student.");
    const started = performance.now();
    selected.forEach((row, index) => {
      const record = normalizeRecord({ ...row, template: form.template.value, certificateId: nextCertificateId(), createdAt: new Date().toISOString() });
      record.verificationUrl = verificationUrl(record);
      saveRecord(record);
      syncCertificate(record);
      progress.style.width = `${Math.round(((index + 1) / selected.length) * 100)}%`;
    });
    const time = Math.max(1, Math.round((performance.now() - started) / 1000));
    const batch = { name: `${selected[0].courseName} Batch`, count: selected.length, template: form.template.value, createdAt: new Date().toISOString() };
    saveBatch(batch);
    syncBatch(batch);
    status.textContent = `${selected.length} Certificates Generated | Time Taken: ${time} Seconds`;
    toast("Bulk certificates saved in history.");
  });

  document.getElementById("downloadZip").addEventListener("click", async () => {
    const selected = selectedRows();
    if (!selected.length) return toast("Select at least one student.");
    const zip = new JSZip();
    const holder = document.createElement("div");
    holder.style.position = "fixed";
    holder.style.left = "-5000px";
    document.body.appendChild(holder);
    for (const row of selected) {
      const record = normalizeRecord({ ...row, template: form.template.value, certificateId: nextCertificateId() });
      record.createdAt = new Date().toISOString();
      record.verificationUrl = verificationUrl(record);
      holder.innerHTML = certificateHtml(record);
      await hydrateQrCodes(holder);
      const blob = await certificateBlob(holder.querySelector(".certificate"), "png");
      zip.file(`${certificateFileName(record)}.png`, blob);
      saveRecord(record);
      syncCertificate(record);
    }
    document.body.removeChild(holder);
    const zipBlob = await zip.generateAsync({ type: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(zipBlob);
    link.download = "samyak-certificates.zip";
    link.click();
    toast("ZIP download is ready.");
  });

  renderRows();
}

async function parseStudentFile(file) {
  if (file.name.toLowerCase().endsWith(".csv")) {
    const text = await file.text();
    return csvToRows(text);
  }
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet).map(mapImportedRow);
}

function csvToRows(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines.shift().split(",").map((item) => item.trim());
  return lines.map((line) => {
    const values = line.split(",").map((item) => item.trim());
    return mapImportedRow(Object.fromEntries(headers.map((header, index) => [header, values[index]])));
  });
}

function mapImportedRow(row) {
  return {
    selected: true,
    studentName: row.studentName || row.Student || row.Name || row.name || "",
    courseName: row.courseName || row.Course || row.course || "",
    grade: row.grade || row.Grade || "",
    joiningDate: row.joiningDate || row["Joining Date"] || row.joining || "",
    endingDate: row.endingDate || row["Ending Date"] || row.ending || "",
    totalMarks: row.totalMarks || row["Total Marks"] || "",
    percentage: row.percentage || row.Percentage || "",
    result: row.result || row.Result || "PASS"
  };
}

function initTemplates() {}

function initDownloads() {
  const search = document.getElementById("downloadSearch");
  const filter = document.getElementById("downloadFilter");
  const render = () => {
    const records = filterRecords(getState().records, search.value, filter.value).slice(0, 50);
    document.getElementById("downloadGrid").innerHTML = categorizedRecordsHtml(records, "download");
    bindRedownloads();
    refreshIcons();
  };
  search.addEventListener("input", render);
  filter.addEventListener("change", render);
  render();
}
function initHistory() {
  const input = document.getElementById("historySearch");
  const filter = document.getElementById("historyFilter");
  const render = () => {
    const records = filterRecords(getState().records, input.value, filter.value);
    document.getElementById("historyList").innerHTML = categorizedRecordsHtml(records, "history");
    bindRedownloads();
    document.querySelectorAll("[data-delete]").forEach((button) => button.addEventListener("click", () => {
      deleteRecord(button.dataset.delete);
      syncDeleteCertificate(button.dataset.delete);
      render();
      toast("Record deleted.");
    }));
    refreshIcons();
  };
  input.addEventListener("input", render);
  filter.addEventListener("change", render);
  render();
}
function filterRecords(records, query, type) {
  const q = (query || "").toLowerCase();
  return records.filter((record) => {
    const matchesType = type === "all" || (type === "course" ? record.template === "course" : record.template !== "course");
    const haystack = `${record.certificateId} ${record.studentName} ${record.courseName} ${templateNames[record.template] || "Examination"}`.toLowerCase();
    return matchesType && haystack.includes(q);
  });
}

function categorizedRecordsHtml(records, mode) {
  if (!records.length) return `<p class="muted">No matching certificates found.</p>`;
  const groups = [
    ["Examination Certificates", records.filter((record) => record.template !== "course")],
    ["Course Completion Certificates", records.filter((record) => record.template === "course")]
  ];
  return groups.map(([title, group]) => group.length ? `
    <section class="category-block">
      <div class="category-title"><h3>${title}</h3><span>${group.length}</span></div>
      ${group.map((record) => recordItemHtml(record, mode)).join("")}
    </section>
  ` : "").join("");
}

function recordItemHtml(record, mode) {
  const deleteButton = mode === "history" ? `<button class="button secondary" data-delete="${record.certificateId}"><i data-lucide="trash-2"></i><span>Delete</span></button>` : "";
  return `
    <div class="history-item">
      <div>
        <strong>${record.studentName}</strong>
        <div>${record.certificateId} | ${record.courseName} | ${formatDate(record.issueDate)}</div>
        <span class="type-pill">${templateNames[record.template] || "Examination Certificate"}</span>
      </div>
      <div class="button-row">
        <button class="button secondary" data-redownload="${record.certificateId}"><i data-lucide="download"></i><span>Download Again</span></button>
        ${deleteButton}
      </div>
    </div>
  `;
}
function bindRedownloads() {
  document.querySelectorAll("[data-redownload]").forEach((button) => button.addEventListener("click", async () => {
    const record = getState().records.find((item) => item.certificateId === button.dataset.redownload);
    const holder = document.createElement("div");
    holder.style.position = "fixed";
    holder.style.left = "-5000px";
    document.body.appendChild(holder);
    holder.innerHTML = certificateHtml(record);
    await hydrateQrCodes(holder);
    await exportCertificate(holder.querySelector(".certificate"), "pdf", certificateFileName(record));
    document.body.removeChild(holder);
  }));
}

function initSettings() {
  const form = document.getElementById("assetForm");
  form.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    saveAsset(event.target.name, dataUrl);
    toast(`${event.target.name} uploaded.`);
  });
}














