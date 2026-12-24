import { seed } from "./seed-data.js";
export const KEY = "hathras.dmpmu.demo.v1";
function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw new Error(
      "Browser storage is full or unavailable. The change was not saved. Export or remove unused demo data before retrying.",
    );
  }
}
function read() {
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    const state = seed();
    save(state);
    return state;
  }
  const data = JSON.parse(raw);
  if (data.schema !== 1) throw new Error("This demo data version is unsupported.");
  return data;
}
// Mutators are synchronous inside the lock. A failed validation never commits a partial edit.
export async function transaction(change, write = false) {
  await new Promise((resolve) => setTimeout(resolve, 90 + Math.random() * 100));
  const execute = () => {
    const db = read();
    const result = change(db);
    if (write) save(db);
    return structuredClone(result);
  };
  return navigator.locks ? navigator.locks.request(KEY, execute) : execute();
}
