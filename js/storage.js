const INSTALL_ID_KEY = "rrh_mobile_install_id_v1";
const LOCAL_CONFIG_KEY = "rrh_mobile_local_config_v1";

function generateInstallId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `rrh_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function getInstallId() {
  try {
    const existing = localStorage.getItem(INSTALL_ID_KEY);
    if (existing && existing.trim()) {
      return existing.trim();
    }
    const next = generateInstallId();
    localStorage.setItem(INSTALL_ID_KEY, next);
    return next;
  } catch {
    return generateInstallId();
  }
}

export function resetInstallId() {
  const next = generateInstallId();
  localStorage.setItem(INSTALL_ID_KEY, next);
  return next;
}

export function getLocalConfig() {
  const fallback = {
    stores: ["https://reservation.rolexboutique-lexia.jp/ginza/reservation/distinction/select"],
    preferences: {
      preferredWeekday: "ANY",
      preferredTimes: ["11:00", "12:00"],
      slotKeywords: [],
      fallbackToFirstAvailableTime: true,
    },
    automation: {
      otpDigits: 6,
      autoContinueAfterCaptcha: true,
      autoContinueAfterOtp: true,
    },
    reminderDelaysMinutes: [60, 180, 360],
    profile: {
      lastName: "",
      firstName: "",
      lastKanaName: "",
      firstKanaName: "",
      birthday: "",
      phoneCountryCode: "81",
      phoneNumber: "",
      email: "",
    },
  };

  try {
    const raw = localStorage.getItem(LOCAL_CONFIG_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return Object.assign({}, fallback, parsed || {});
  } catch {
    return fallback;
  }
}

export function setLocalConfig(config) {
  localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(config));
}
