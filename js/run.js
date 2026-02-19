import { apiRequest } from "./api.js";
import { getLocalConfig } from "./storage.js";

const el = {
  runStatus: document.getElementById("runStatus"),
  startRunBtn: document.getElementById("startRunBtn"),
  refreshRunStateBtn: document.getElementById("refreshRunStateBtn"),
  bookmarkletOutput: document.getElementById("bookmarkletOutput"),
};

function setStatus(text, type = "muted") {
  el.runStatus.className = `small ${type}`;
  el.runStatus.textContent = text;
}

function encodeConfigForHash(config) {
  const json = JSON.stringify(config || {});
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function buildBookmarklet() {
  const base = `${location.origin}/js/runner-core.js`;
  return `javascript:(()=>{const s=document.createElement('script');s.src='${base}';s.onload=()=>window.RRHMobileRunner&&window.RRHMobileRunner.runFromHash&&window.RRHMobileRunner.runFromHash();document.documentElement.appendChild(s);})();`;
}

async function startRunAndOpen() {
  const cfg = getLocalConfig();
  try {
    const res = await apiRequest("/run/start", {
      method: "POST",
      body: {
        stores: cfg.stores,
        preferences: cfg.preferences,
        automation: cfg.automation,
        reminderDelaysMinutes: cfg.reminderDelaysMinutes,
      },
    });

    const first = res.run.effectiveStores[0];
    const hash = encodeConfigForHash(cfg);
    location.href = `${first}#rrh=${hash}`;
  } catch (error) {
    setStatus(`開始失敗: ${error.message}`, "error");
  }
}

async function refreshRunState() {
  try {
    const res = await apiRequest("/run/state");
    const r = res.runState;
    if (!r) {
      setStatus("run stateなし", "muted");
      return;
    }
    setStatus(`status: ${r.status} / cycle: ${r.cycleKey}`, "success");
  } catch (error) {
    setStatus(`状態取得失敗: ${error.message}`, "error");
  }
}

function main() {
  el.bookmarkletOutput.value = buildBookmarklet();
  el.startRunBtn.addEventListener("click", startRunAndOpen);
  el.refreshRunStateBtn.addEventListener("click", refreshRunState);
  refreshRunState().catch(() => {});
}

main();
