import { saveRecord } from "./state.js";
import { hydrateQrCodes, normalizeRecord } from "./templates.js";

export function safeFileName(value) {
  return String(value || "certificate")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 90) || "certificate";
}

export function certificateFileName(record) {
  const cleanName = safeFileName(record.studentName || "Student");
  const cleanCourse = safeFileName(record.courseName || "Course");
  return `${cleanName}-${cleanCourse}-${record.certificateId || "certificate"}`;
}

export async function renderInto(target, record, certificateHtml) {
  target.innerHTML = certificateHtml(record);
  await hydrateQrCodes(target);
}

async function captureCertificate(element) {
  const previousTransform = element.style.transform;
  const previousMargin = element.style.marginBottom;
  element.style.transform = "none";
  element.style.marginBottom = "0";
  const canvas = await html2canvas(element, { scale: 2, backgroundColor: "#ffffff" });
  element.style.transform = previousTransform;
  element.style.marginBottom = previousMargin;
  return canvas;
}

export async function exportCertificate(element, format, fileName) {
  const canvas = await captureCertificate(element);
  const cleanFileName = safeFileName(fileName);
  if (format === "png" || format === "jpg") {
    const mime = format === "png" ? "image/png" : "image/jpeg";
    downloadDataUrl(canvas.toDataURL(mime, 0.95), `${cleanFileName}.${format}`);
    return;
  }

  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [canvas.width, canvas.height] });
  pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, canvas.width, canvas.height);
  pdf.save(`${cleanFileName}.pdf`);
}

export async function recordAndExport(record, format, element) {
  const clean = normalizeRecord(record);
  clean.createdAt = new Date().toISOString();
  saveRecord(clean);
  await exportCertificate(element, format, certificateFileName(clean));
}

export function downloadDataUrl(dataUrl, fileName) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  link.click();
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function certificateBlob(element, type = "png") {
  const canvas = await captureCertificate(element);
  return new Promise((resolve) => canvas.toBlob(resolve, type === "jpg" ? "image/jpeg" : "image/png", 0.95));
}
