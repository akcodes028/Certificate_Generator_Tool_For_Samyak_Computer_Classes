const SHEET_NAMES = {
  certificates: "Certificate Data",
  history: "History",
  verification: "Verification Records"
};

function doGet(e) {
  const action = (e.parameter.action || "").toLowerCase();
  if (action === "verify") return jsonResponse(verifyCertificate(e.parameter.id));
  if (action === "analytics") return jsonResponse(getAnalytics());
  return jsonResponse({ ok: true, app: "Samyak Certificate Generator API" });
}

function doPost(e) {
  const payload = JSON.parse(e.postData.contents || "{}");
  const action = (payload.action || "").toLowerCase();
  if (action === "savecertificate") return jsonResponse(saveCertificate(payload.record));
  if (action === "deletecertificate") return jsonResponse(deleteCertificate(payload.certificateId));
  if (action === "savebatch") return jsonResponse(saveBatch(payload.batch));
  return jsonResponse({ ok: false, error: "Unknown action" });
}

function saveCertificate(record) {
  const sheet = getSheet(SHEET_NAMES.certificates);
  sheet.appendRow([
    record.certificateId,
    record.studentName,
    record.courseName,
    record.issueDate,
    record.grade,
    record.totalMarks || "",
    record.percentage || "",
    record.result || "",
    record.template,
    record.joiningDate || "",
    record.endingDate || "",
    record.verificationUrl || "",
    record.createdAt || new Date().toISOString()
  ]);

  getSheet(SHEET_NAMES.verification).appendRow([
    record.certificateId,
    record.studentName,
    record.courseName,
    record.issueDate,
    "VERIFIED",
    new Date().toISOString()
  ]);

  return { ok: true, record };
}

function saveBatch(batch) {
  getSheet(SHEET_NAMES.history).appendRow([
    batch.name,
    batch.count,
    batch.template || "",
    batch.createdAt || new Date().toISOString()
  ]);
  return { ok: true, batch };
}

function verifyCertificate(certificateId) {
  const rows = getSheet(SHEET_NAMES.certificates).getDataRange().getValues();
  const headers = rows.shift();
  const idIndex = headers.indexOf("certificateId");
  const row = rows.find((item) => item[idIndex] === certificateId);
  if (!row) return { ok: false, status: "Certificate Not Found" };
  return {
    ok: true,
    status: "Certificate Verified",
    studentName: row[headers.indexOf("studentName")],
    courseName: row[headers.indexOf("courseName")],
    issueDate: row[headers.indexOf("issueDate")],
    certificateId
  };
}

function deleteCertificate(certificateId) {
  const sheet = getSheet(SHEET_NAMES.certificates);
  const values = sheet.getDataRange().getValues();
  for (let index = values.length - 1; index >= 1; index--) {
    if (values[index][0] === certificateId) {
      sheet.deleteRow(index + 1);
      return { ok: true };
    }
  }
  return { ok: false, error: "Certificate not found" };
}

function getAnalytics() {
  const rows = getSheet(SHEET_NAMES.certificates).getDataRange().getValues().slice(1);
  const now = new Date();
  return {
    today: rows.filter((row) => sameDay(new Date(row[12]), now)).length,
    week: rows.filter((row) => daysBetween(new Date(row[12]), now) <= 7).length,
    month: rows.filter((row) => new Date(row[12]).getMonth() === now.getMonth()).length,
    total: rows.length
  };
}

function getSheet(name) {
  const spreadsheet = SpreadsheetApp.getActive();
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);
  ensureHeaders(sheet, name);
  return sheet;
}

function ensureHeaders(sheet, name) {
  if (sheet.getLastRow() > 0) return;
  if (name === SHEET_NAMES.certificates) {
    sheet.appendRow(["certificateId", "studentName", "courseName", "issueDate", "grade", "totalMarks", "percentage", "result", "template", "joiningDate", "endingDate", "verificationUrl", "createdAt"]);
  }
  if (name === SHEET_NAMES.history) {
    sheet.appendRow(["name", "count", "template", "createdAt"]);
  }
  if (name === SHEET_NAMES.verification) {
    sheet.appendRow(["certificateId", "studentName", "courseName", "issueDate", "status", "createdAt"]);
  }
}

function sameDay(a, b) {
  return a.toDateString() === b.toDateString();
}

function daysBetween(a, b) {
  return Math.floor((b.getTime() - a.getTime()) / 86400000);
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}


