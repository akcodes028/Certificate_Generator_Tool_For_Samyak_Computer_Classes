export const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzaifkv9oUT9sCd81z1QxSsuM32_zWiOSc6DkzvyU1Oui-uLSsfZpZ2SzQlt4eWMLOk/exec";

async function postToSheet(payload) {
  if (!APPS_SCRIPT_URL) return { ok: false, skipped: true };

  try {
    await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });
    return { ok: true };
  } catch (error) {
    console.warn("Google Sheet sync failed", error);
    return { ok: false, error };
  }
}

export function syncCertificate(record) {
  return postToSheet({
    action: "saveCertificate",
    record
  });
}

export function syncBatch(batch) {
  return postToSheet({
    action: "saveBatch",
    batch
  });
}

export function syncDeleteCertificate(certificateId) {
  return postToSheet({
    action: "deleteCertificate",
    certificateId
  });
}
