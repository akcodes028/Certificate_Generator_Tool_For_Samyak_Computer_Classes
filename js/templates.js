export const templateNames = {
  exam: "Examination Certificate",
  course: "Course Completion Certificate"
};

export function normalizeRecord(input = {}) {
  const courseName = input.courseName || input.Course || input.course || "MS Office";
  return {
    template: input.template || "exam",
    studentName: input.studentName || input.Name || input.name || "Student Name",
    courseName,
    issueDate: input.issueDate || new Date().toISOString().slice(0, 10),
    grade: input.grade || input.Grade || "A",
    joiningDate: input.joiningDate || input["Joining Date"] || input.joining || "",
    endingDate: input.endingDate || input["Ending Date"] || input.ending || "",
    totalMarks: input.totalMarks || input["Total Marks"] || "86/100",
    percentage: input.percentage || input.Percentage || "86.00%",
    result: input.result || input.Result || "PASS",
    certificateId: input.certificateId || "",
    createdAt: input.createdAt || "",
    includeSignature: input.includeSignature !== false,
    includeStamp: input.includeStamp !== false,
    signature: input.signature || "",
    stamp: input.stamp || ""
  };
}

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
}

export function verificationUrl(record) {
  const base = `${location.origin}${location.pathname.replace(/index\.html$/, "")}verify.html`;
  return `${base}?id=${encodeURIComponent(record.certificateId)}`;
}

export function certificateHtml(input) {
  const record = normalizeRecord(input);
  const isCourse = record.template === "course";
  const title = isCourse ? "Certificate of Excellence" : "Certificate of Achievement";
  const subtitle = isCourse ? `${record.courseName} Course Completion - 2026` : `${record.courseName} Final Examination - 2026`;
  const durationText = record.joiningDate || record.endingDate ? ` Their joining date is <strong>${formatDate(record.joiningDate) || "-"}</strong> and ending date is <strong>${formatDate(record.endingDate) || "-"}</strong>.` : "";
  const body = isCourse
    ? `has successfully completed a <strong>live project based internship with training</strong> in <strong>${record.courseName}</strong> conducted by Samyak Computer Classes (Authorized Franchisee - Osian Enterprise), Manjalpur Branch, Vadodara.${durationText}`
    : `has appeared and <strong>successfully passed</strong> the ${record.courseName} Final Examination 2026, conducted by Samyak Computer Classes (Authorized Franchisee - Osian Enterprise), Manjalpur Branch, Vadodara.`;
  const secondLine = isCourse
    ? `The student has demonstrated <strong>excellent practical learning</strong>, project discipline, and career-ready understanding throughout the training program.`
    : `The candidate has demonstrated outstanding knowledge and practical skills in ${record.courseName} applications.`;
  const bottomMetric = isCourse
    ? `<div class="excellence-line"><span>Grade & Excellence</span><strong>${record.grade}</strong></div>`
    : `<div class="marks-grid">
        <div class="mark-box"><span>STUDENT ID</span><strong>${record.certificateId || "SAMYAK-2026-0001"}</strong></div>
        <div class="mark-box"><span>TOTAL MARKS</span><strong>${record.totalMarks}</strong></div>
        <div class="mark-box"><span>PERCENTAGE</span><strong>${record.percentage}</strong></div>
        <div class="mark-box"><span>GRADE</span><strong>${record.grade}</strong></div>
        <div class="mark-box pass"><span>RESULT</span><strong>${record.result}</strong></div>
      </div>`;

  return `
    <article class="certificate" data-certificate-id="${record.certificateId}">
      <span class="decor-star star-a">*</span>
      <span class="decor-star star-b">*</span>
      <header class="certificate-header">
        <div class="school-lockup">
          <div class="school-logo"><img src="../image.png" alt="Samyak logo"></div>
          <div>
            <h3>SCC</h3>
            <strong>SAMYAK COMPUTER CLASSES</strong>
            <span>Authorized Franchisee - Osian Enterprise</span>
          </div>
        </div>
        <div class="exam-year">
          <strong>${isCourse ? "COURSE COMPLETION" : `${record.courseName.toUpperCase()} FINAL EXAMINATION`}</strong>
          <b>2026</b>
        </div>
      </header>
      <main class="certificate-body">
        <div class="cert-inner">
          <h2 class="cert-title">${title}</h2>
          <div class="cert-subtitle">${subtitle}</div>
          <p class="cert-kicker">This is to proudly certify that</p>
          <h3 class="student-name">${record.studentName}</h3>
          <p>${body}</p>
          <p>${secondLine}</p>
          <div class="congrats">Congratulations on this achievement!</div>
          ${bottomMetric}
        </div>
      </main>
      <section class="verification-band">
        <div class="verify-lines">
          <h4>Certificate Verification</h4>
          <div class="qr-panel"><img class="qr-code" data-qr="${verificationUrl(record)}" alt="QR verification code"><div><strong>Scan to Verify</strong><span>${record.certificateId}</span></div></div>
        </div>
        <div class="stamp ${record.includeStamp ? "" : "is-hidden"}">${record.includeStamp ? (record.stamp ? `<img src="${record.stamp}" alt="Stamp" style="max-width:100%;max-height:100%">` : "OSIAN<br>ENTERPRISE<br>2026") : ""}</div>
        <div class="signature ${record.includeSignature ? "" : "is-hidden"}">
          ${record.includeSignature ? (record.signature ? `<img src="${record.signature}" alt="Signature" style="max-width:180px;max-height:70px">` : `<div class="signature-line"></div>`) : ""}
          <strong>Badal Shah</strong>
          <span>AUTHORISED FRANCHISEE</span>
          <small>Osian Enterprise</small>
        </div>
      </section>
      <footer class="certificate-footer">
        <div>
          <strong>OSIAN ENTERPRISE - LOCAL OFFICE & FRANCHISEE CONTACT</strong>
          <span>FF-03 Samanway Sequence, Above Apollo Pharmacy, Ambe School Road, Vadodara - 390011 | 7383021062 | 9601257564 | info@osian.tech</span>
        </div>
      </footer>
    </article>
  `;
}

export async function hydrateQrCodes(root = document) {
  const nodes = root.querySelectorAll("[data-qr]");
  for (const node of nodes) {
    if (!window.QRCode) continue;
    node.src = await window.QRCode.toDataURL(node.dataset.qr, { margin: 1, width: 160 });
  }
}








