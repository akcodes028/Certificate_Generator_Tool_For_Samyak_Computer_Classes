const KEY = "samyakCertificateMvp";

const defaults = {
  serial: 1,
  records: [],
  batches: [],
  assets: {
    signature: "",
    stamp: ""
  }
};

function currentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function cleanupMonthly(state) {
  const monthKey = currentMonthKey();
  if (state.monthKey === monthKey) return state;
  return {
    ...state,
    monthKey,
    records: [],
    batches: []
  };
}

export function getState() {
  const raw = localStorage.getItem(KEY);
  const state = raw ? { ...structuredClone(defaults), ...JSON.parse(raw) } : structuredClone(defaults);
  const cleaned = cleanupMonthly(state);
  if (cleaned !== state) setState(cleaned);
  return cleaned;
}

export function setState(next) {
  localStorage.setItem(KEY, JSON.stringify(next));
}

export function nextCertificateId() {
  const state = getState();
  const id = `SAMYAK-2026-${String(state.serial).padStart(4, "0")}`;
  state.serial += 1;
  setState(state);
  return id;
}

export function saveRecord(record) {
  const state = getState();
  state.records.unshift(record);
  setState(state);
}

export function saveBatch(batch) {
  const state = getState();
  state.batches.unshift(batch);
  setState(state);
}

export function deleteRecord(id) {
  const state = getState();
  state.records = state.records.filter((record) => record.certificateId !== id);
  setState(state);
}

export function findRecord(id) {
  return getState().records.find((record) => record.certificateId === id);
}

export function saveAsset(type, value) {
  const state = getState();
  state.assets[type] = value;
  setState(state);
}
