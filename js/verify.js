import { findRecord } from "./state.js";
import { formatDate, templateNames } from "./templates.js";

const params = new URLSearchParams(location.search);
const id = params.get("id") || location.pathname.split("/").pop();
const record = findRecord(id);
const card = document.getElementById("verifyCard");

if (!record) {
  card.innerHTML = `
    <div class="verify-brand"><img src="../image.png" alt="Samyak logo"><div><strong>Samyak Computer Classes</strong><span>Certificate Verification</span></div></div>
    <span class="verify-status error">Certificate Not Found</span>
    <h1>Verification Failed</h1>
    <p>No certificate record was found for <strong>${id || "this link"}</strong>.</p>
    <div class="verify-contact">For more details, call <strong>7383021062</strong> or <strong>9601257564</strong>.</div>
  `;
} else {
  card.innerHTML = `
    <div class="verify-brand"><img src="../image.png" alt="Samyak logo"><div><strong>Samyak Computer Classes</strong><span>Authorized Franchisee - Osian Enterprise</span></div></div>
    <div class="verify-topline"><span class="verify-status">Certificate Verified</span><span class="verify-stamp">VERIFIED<br>SCC</span></div>
    <h1>${record.studentName}</h1>
    <div class="verify-grid">
      <p><strong>Certificate Type</strong><span>${templateNames[record.template] || "Examination Certificate"}</span></p>
      <p><strong>Course</strong><span>${record.courseName}</span></p>
      <p><strong>Issue Date</strong><span>${formatDate(record.issueDate)}</span></p>
      <p><strong>Certificate Number</strong><span>${record.certificateId}</span></p>
      <p><strong>Grade / Excellence</strong><span>${record.grade || "-"}</span></p>
      <p><strong>Result</strong><span>${record.result || "-"}</span></p>
      <p><strong>Joining Date</strong><span>${formatDate(record.joiningDate) || "-"}</span></p>
      <p><strong>Ending Date</strong><span>${formatDate(record.endingDate) || "-"}</span></p>
    </div>
    <div class="verify-contact">
      <strong>Osian Enterprise - Local Office & Franchisee Contact</strong>
      <span>FF-03 Samanway Sequence, Above Apollo Pharmacy, Ambe School Road, Vadodara - 390011</span>
      <span>Call for more details: 7383021062 | 9601257564 | info@osian.tech</span>
    </div>
  `;
}
