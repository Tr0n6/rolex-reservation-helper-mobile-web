import { getPublicConfig } from "./api.js";
import { getInstallId, resetInstallId } from "./storage.js";

const el = {
  appName: document.getElementById("appName"),
  installId: document.getElementById("installId"),
  copyInstallId: document.getElementById("copyInstallId"),
  resetInstallIdBtn: document.getElementById("resetInstallId"),
  goDashboard: document.getElementById("goDashboard"),
  status: document.getElementById("status"),
};

function setStatus(text, type = "muted") {
  el.status.className = `small ${type}`;
  el.status.textContent = text || "";
}

function refreshInstallId() {
  el.installId.value = getInstallId();
}

async function copyInstallId() {
  try {
    await navigator.clipboard.writeText(el.installId.value);
    setStatus("コピーしました", "success");
  } catch {
    setStatus("コピーできませんでした", "error");
  }
}

function resetId() {
  const next = resetInstallId();
  el.installId.value = next;
  setStatus("新しい端末IDを発行しました", "success");
}

function main() {
  const cfg = getPublicConfig();
  if (cfg.appName && el.appName) {
    el.appName.textContent = cfg.appName;
  }

  refreshInstallId();
  el.copyInstallId.addEventListener("click", copyInstallId);
  el.resetInstallIdBtn.addEventListener("click", resetId);
  el.goDashboard.addEventListener("click", () => {
    location.href = "/dashboard.html";
  });
}

main();
