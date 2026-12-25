import { seed } from "./seed-data.js";
export const KEY = "hathras.dmpmu.demo.v1";
// Cookies span ports; include the port so local demos do not share a save marker.
const markerName = "hathras_demo_saved_" + (location.port || location.protocol.slice(0, -1));
const markerPath = new URL(".", location.href).pathname;

export function lastSavedHere() {
  try {
    const marker = document.cookie.split("; ").find(item => item.startsWith(markerName + "="));
    const value = Number(marker?.slice(markerName.length + 1));
    return Number.isSafeInteger(value) && value > 0 && value <= Date.now() ? value : null;
  } catch {
    return null;
  }
}

function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw new Error(
      "Browser storage is full or unavailable. The change was not saved. Export or remove unused demo data before retrying.",
    );
  }
  // A blocked or expired marker must never discard a successfully saved workspace.
  try {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = markerName + "=" + Date.now() + "; Max-Age=2592000; Path=" +
      markerPath + "; SameSite=Lax" + secure;
  } catch {
    // Browser policy may allow localStorage while blocking cookies.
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
