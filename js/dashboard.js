import { apiRequest, getPublicConfig } from "./api.js";
import { getInstallId, getLocalConfig, setLocalConfig } from "./storage.js";
import { enablePushNotifications, disablePushNotifications, registerServiceWorker } from "./push.js";

const el = {
  planBadge: document.getElementById("planBadge"),
  dashboardStatus: document.getElementById("dashboardStatus"),
  buyProBtn: document.getElementById("buyProBtn"),
  refreshMeBtn: document.getElementById("refreshMeBtn"),
  refreshKeyBtn: document.getElementById("refreshKeyBtn"),
  activateAccessKey: document.getElementById("activateAccessKey"),
  activateAccessKeyBtn: document.getElementById("activateAccessKeyBtn"),
  myAccessKey: document.getElementById("myAccessKey"),
  installId: document.getElementById("installId"),
  enablePushBtn: document.getElementById("enablePushBtn"),
  disablePushBtn: document.getElementById("disablePushBtn"),
  priceLabel: document.getElementById("priceLabel"),
  storesInput: document.getElementById("storesInput"),
  preferredWeekday: document.getElementById("preferredWeekday"),
  preferredTimes: document.getElementById("preferredTimes"),
  slotKeywords: document.getElementById("slotKeywords"),
  reminderDelays: document.getElementById("reminderDelays"),
  lastName: document.getElementById("lastName"),
  firstName: document.getElementById("firstName"),
  lastKanaName: document.getElementById("lastKanaName"),
  firstKanaName: document.getElementById("firstKanaName"),
  birthday: document.getElementById("birthday"),
  phoneCountryCode: document.getElementById("phoneCountryCode"),
  phoneNumber: document.getElementById("phoneNumber"),
  profileEmail: document.getElementById("profileEmail"),
  saveLocalConfigBtn: document.getElementById("saveLocalConfigBtn"),
  runNowBtn: document.getElementById("runNowBtn"),
  scheduleEnabled: document.getElementById("scheduleEnabled"),
  scheduleDay: document.getElementById("scheduleDay"),
  scheduleTime: document.getElementById("scheduleTime"),
  scheduleTimezone: document.getElementById("scheduleTimezone"),
  saveScheduleBtn: document.getElementById("saveScheduleBtn"),
};

function setStatus(text, type = "muted") {
  el.dashboardStatus.className = `small ${type}`;
  el.dashboardStatus.textContent = text || "";
}

function parseCsv(raw) {
  return String(raw || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function parseCsvInts(raw) {
  return parseCsv(raw)
    .map((x) => Number(x))
    .filter((x) => Number.isFinite(x) && x > 0);
}

function collectLocalConfig() {
  return {
    stores: String(el.storesInput.value || "")
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean),
    preferences: {
      preferredWeekday: el.preferredWeekday.value,
      preferredTimes: parseCsv(el.preferredTimes.value),
      slotKeywords: parseCsv(el.slotKeywords.value),
      fallbackToFirstAvailableTime: true,
    },
    automation: {
      otpDigits: 6,
      autoContinueAfterCaptcha: true,
      autoContinueAfterOtp: true,
    },
    reminderDelaysMinutes: parseCsvInts(el.reminderDelays.value),
    profile: {
      lastName: el.lastName.value,
      firstName: el.firstName.value,
      lastKanaName: el.lastKanaName.value,
      firstKanaName: el.firstKanaName.value,
      birthday: el.birthday.value,
      phoneCountryCode: el.phoneCountryCode.value,
      phoneNumber: el.phoneNumber.value,
      email: el.profileEmail.value,
    },
  };
}

function fillLocalConfig(config) {
  const c = config || getLocalConfig();
  el.storesInput.value = (c.stores || []).join("\n");
  el.preferredWeekday.value = (c.preferences && c.preferences.preferredWeekday) || "ANY";
  el.preferredTimes.value = ((c.preferences && c.preferences.preferredTimes) || []).join(",");
  el.slotKeywords.value = ((c.preferences && c.preferences.slotKeywords) || []).join(",");
  el.reminderDelays.value = (c.reminderDelaysMinutes || [60, 180, 360]).join(",");

  const p = c.profile || {};
  el.lastName.value = p.lastName || "";
  el.firstName.value = p.firstName || "";
  el.lastKanaName.value = p.lastKanaName || "";
  el.firstKanaName.value = p.firstKanaName || "";
  el.birthday.value = p.birthday || "";
  el.phoneCountryCode.value = p.phoneCountryCode || "81";
  el.phoneNumber.value = p.phoneNumber || "";
  el.profileEmail.value = p.email || "";
}

function fillSchedule(schedule) {
  const s = schedule || {
    enabled: false,
    dayOfWeek: "MON",
    time24h: "09:00",
    timezone: "Asia/Tokyo",
  };
  el.scheduleEnabled.value = String(Boolean(s.enabled));
  el.scheduleDay.value = s.dayOfWeek || "MON";
  el.scheduleTime.value = s.time24h || "09:00";
  el.scheduleTimezone.value = s.timezone || "Asia/Tokyo";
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

async function registerDevice() {
  await apiRequest("/device/register", {
    method: "POST",
    body: {
      installId: getInstallId(),
      deviceLabel: navigator.userAgent,
    },
  });
}

async function refreshMe() {
  const me = await apiRequest("/me");
  const entitlement = me.entitlement;
  el.planBadge.textContent = entitlement && entitlement.proActive ? "PRO" : "FREE";
  el.planBadge.classList.toggle("pro", Boolean(entitlement && entitlement.proActive));
  fillSchedule(me.schedule);
  el.myAccessKey.textContent = me.license && me.license.accessKey ? me.license.accessKey : "(未発行)";
}

async function refreshAccessKey() {
  const res = await apiRequest("/license/my-key");
  el.myAccessKey.textContent = res.license && res.license.accessKey ? res.license.accessKey : "(未発行)";
}

async function activateAccessKey() {
  const accessKey = String(el.activateAccessKey.value || "").trim();
  if (!accessKey) {
    setStatus("アクセスキーを入力してください", "error");
    return;
  }
  try {
    const res = await apiRequest("/license/activate", {
      method: "POST",
      body: { accessKey },
    });
    el.myAccessKey.textContent = res.license.accessKey;
    setStatus("アクセスキーを有効化しました", "success");
    await refreshMe();
  } catch (error) {
    if (error.message === "device_limit_exceeded") {
      setStatus("このキーは別端末に紐づいています（1台制限）", "error");
      return;
    }
    setStatus(`有効化失敗: ${error.message}`, "error");
  }
}

async function saveSchedule() {
  const payload = {
    schedule: {
      enabled: el.scheduleEnabled.value === "true",
      dayOfWeek: el.scheduleDay.value,
      time24h: el.scheduleTime.value,
      timezone: el.scheduleTimezone.value,
      reminderDelaysMinutes: parseCsvInts(el.reminderDelays.value),
    },
  };

  try {
    const res = await apiRequest("/schedule/upsert", { method: "POST", body: payload });
    fillSchedule(res.schedule);
    setStatus("スケジュールを保存しました", "success");
  } catch (error) {
    if (error.status === 402) {
      setStatus("Proが必要です（スケジュール）", "error");
      return;
    }
    setStatus(`保存失敗: ${error.message}`, "error");
  }
}

async function startRunNow() {
  const cfg = collectLocalConfig();
  setLocalConfig(cfg);

  try {
    const startRes = await apiRequest("/run/start", {
      method: "POST",
      body: {
        stores: cfg.stores,
        preferences: cfg.preferences,
        automation: cfg.automation,
        reminderDelaysMinutes: cfg.reminderDelaysMinutes,
      },
    });

    const first = startRes.run.effectiveStores[0];
    const hash = encodeConfigForHash(cfg);
    location.href = `${first}#rrh=${hash}`;
  } catch (error) {
    if (error.status === 402) {
      setStatus("Free版は1店舗のみです。Proで複数店舗を有効化してください。", "error");
      return;
    }
    setStatus(`開始失敗: ${error.message}`, "error");
  }
}

async function buyPro() {
  try {
    const resp = await apiRequest("/billing/checkout-session", {
      method: "POST",
      body: {},
    });
    if (!resp.checkoutUrl) {
      throw new Error("checkout_url_missing");
    }
    location.href = resp.checkoutUrl;
  } catch (error) {
    setStatus(`購入ページ遷移に失敗: ${error.message}`, "error");
  }
}

async function enablePush() {
  try {
    await registerServiceWorker();
    await enablePushNotifications();
    setStatus("通知を有効化しました", "success");
  } catch (error) {
    setStatus(`通知有効化失敗: ${error.message}`, "error");
  }
}

async function disablePush() {
  try {
    await disablePushNotifications();
    setStatus("通知を無効化しました", "success");
  } catch (error) {
    setStatus(`通知無効化失敗: ${error.message}`, "error");
  }
}

function bindEvents() {
  el.refreshMeBtn.addEventListener("click", async () => {
    try {
      await refreshMe();
      setStatus("状態を更新しました", "success");
    } catch (error) {
      setStatus(`更新失敗: ${error.message}`, "error");
    }
  });

  el.refreshKeyBtn.addEventListener("click", async () => {
    try {
      await refreshAccessKey();
      setStatus("アクセスキーを更新しました", "success");
    } catch (error) {
      setStatus(`更新失敗: ${error.message}`, "error");
    }
  });

  el.activateAccessKeyBtn.addEventListener("click", activateAccessKey);

  el.saveLocalConfigBtn.addEventListener("click", () => {
    const cfg = collectLocalConfig();
    setLocalConfig(cfg);
    setStatus("ローカル設定を保存しました", "success");
  });

  el.saveScheduleBtn.addEventListener("click", saveSchedule);
  el.runNowBtn.addEventListener("click", startRunNow);
  el.buyProBtn.addEventListener("click", buyPro);
  el.enablePushBtn.addEventListener("click", enablePush);
  el.disablePushBtn.addEventListener("click", disablePush);
}

async function main() {
  const cfg = getPublicConfig();
  if (cfg.priceLabel) {
    el.priceLabel.textContent = cfg.priceLabel;
  }

  el.installId.textContent = getInstallId();
  fillLocalConfig(getLocalConfig());
  bindEvents();

  try {
    await registerDevice();
    await refreshMe();
    await refreshAccessKey();
    setStatus("端末を登録しました", "success");
  } catch (error) {
    setStatus(`初期化失敗: ${error.message}`, "error");
  }
}

main();
