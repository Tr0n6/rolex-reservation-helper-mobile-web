(function () {
  const OVERLAY_ID = "rrh-mobile-overlay";

  function compactText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function setOverlay(message, hint) {
    let el = document.getElementById(OVERLAY_ID);
    if (!el) {
      el = document.createElement("div");
      el.id = OVERLAY_ID;
      el.style.position = "fixed";
      el.style.right = "10px";
      el.style.bottom = "10px";
      el.style.zIndex = "2147483647";
      el.style.background = "rgba(9,24,18,0.93)";
      el.style.border = "1px solid rgba(217,188,122,0.8)";
      el.style.borderRadius = "12px";
      el.style.padding = "10px";
      el.style.maxWidth = "320px";
      el.style.color = "#eef4f0";
      el.style.fontFamily = "-apple-system, BlinkMacSystemFont, sans-serif";
      el.style.fontSize = "13px";
      document.documentElement.appendChild(el);
    }

    el.innerHTML = `<div style="font-weight:700;margin-bottom:4px;">RRH Mobile</div><div>${message || ""}</div><div style="color:#d9bc7a;white-space:pre-line;margin-top:6px;">${
      hint || ""
    }</div>`;
  }

  function parseHashPayload() {
    const hash = String(location.hash || "").replace(/^#/, "");
    const params = new URLSearchParams(hash);
    const raw = params.get("rrh");
    if (!raw) {
      return null;
    }

    try {
      const base64 = raw.replace(/-/g, "+").replace(/_/g, "/");
      const decoded = atob(base64);
      const bytes = Uint8Array.from(decoded, (c) => c.charCodeAt(0));
      const json = new TextDecoder().decode(bytes);
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  function setInputValue(selector, value) {
    const el = document.querySelector(selector);
    if (!el || value === undefined || value === null || String(value).trim() === "") {
      return false;
    }
    el.focus();
    el.value = String(value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function clickElement(el) {
    if (!el) {
      return false;
    }
    try {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    } catch {
      // ignore
    }
    el.click();
    return true;
  }

  function findLikelySubmitButton() {
    const candidates = [...document.querySelectorAll("button, input[type='submit'], input[type='button']")];
    const preferred = /(確認|次へ|送信|登録|確定|予約|submit|confirm|next)/i;
    const rejected = /(戻る|キャンセル|cancel|back)/i;
    return (
      candidates.find((el) => {
        const text = compactText(el.value || el.textContent);
        if (!text || rejected.test(text)) {
          return false;
        }
        return preferred.test(text);
      }) || candidates[0] || null
    );
  }

  function isDistinctionPage() {
    return location.pathname.includes("/reservation/distinction/select");
  }

  function runDistinctionStep() {
    const select = document.querySelector("select[name='func_distinction']");
    if (!select) {
      return false;
    }

    const options = [...select.querySelectorAll("option")].map((o) => String(o.value || ""));
    if (options.includes("1")) {
      select.value = "1";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }

    const submit = findLikelySubmitButton();
    setOverlay("予約タイプを選択", "来店予約を選択して次へ進みます");
    clickElement(submit);
    return true;
  }

  function runDateTimeStep(config) {
    const first = document.querySelector("#first");
    const second = document.querySelector("#second");
    if (!first || !second) {
      return false;
    }

    const dateOptions = [...first.querySelectorAll("option")].filter((o) => o.value);
    if (dateOptions.length === 0) {
      setOverlay("日時候補なし", "枠が見つかりませんでした");
      return true;
    }

    first.value = dateOptions[0].value;
    first.dispatchEvent(new Event("change", { bubbles: true }));

    setTimeout(() => {
      const timeOptions = [...second.querySelectorAll("option")].filter((o) => o.value && !o.disabled);
      if (timeOptions.length === 0) {
        setOverlay("時間候補なし", "読み込み待ちまたは枠なし");
        return;
      }

      const preferred = (config.preferences && Array.isArray(config.preferences.preferredTimes)
        ? config.preferences.preferredTimes
        : []
      ).map((x) => String(x));

      let target = timeOptions[0];
      for (const p of preferred) {
        const found = timeOptions.find((o) => String(o.textContent || "").includes(p));
        if (found) {
          target = found;
          break;
        }
      }

      second.value = target.value;
      second.dispatchEvent(new Event("change", { bubbles: true }));
      setOverlay("日時を選択", compactText(target.textContent));

      const submit = findLikelySubmitButton();
      clickElement(submit);
    }, 500);

    return true;
  }

  function runCustomerStep(config) {
    const form = document.querySelector("form#form");
    if (!form) {
      return false;
    }

    const p = config.profile || {};
    setInputValue("input[name='last_name']", p.lastName);
    setInputValue("input[name='first_name']", p.firstName);
    setInputValue("input[name='last_kananame']", p.lastKanaName);
    setInputValue("input[name='first_kananame']", p.firstKanaName);
    setInputValue("input[name='birthday']", p.birthday);
    setInputValue("input[name='phone_country_code']", p.phoneCountryCode || "81");
    setInputValue("input[name='phone_number']", p.phoneNumber);
    setInputValue("input[name='email01']", p.email);
    setInputValue("input[name='email02']", p.email);

    const check01 = document.querySelector("input[name='check01']");
    const check02 = document.querySelector("input[name='check02']");
    if (check01 && !check01.checked) {
      check01.click();
    }
    if (check02 && !check02.checked) {
      check02.click();
    }

    const captcha = document.querySelector(".g-recaptcha");
    if (captcha) {
      setOverlay("reCAPTCHA待ち", "チェックを完了後に次へ進んでください");
      return true;
    }

    setOverlay("情報入力完了", "次へ進みます");
    const confirmBtn = document.querySelector("button[name='confirm']") || findLikelySubmitButton();
    clickElement(confirmBtn);
    return true;
  }

  function runOtpStep(config) {
    const otp = document.querySelector("#onetimePass, input[name='onetimePass'], input[autocomplete='one-time-code']");
    if (!otp) {
      return false;
    }

    setOverlay("SMS認証待ち", "コードを入力してください");

    if (!(config.automation && config.automation.autoContinueAfterOtp)) {
      return true;
    }

    const digits = Number((config.automation && config.automation.otpDigits) || 6);
    const onInput = () => {
      const raw = String(otp.value || "").replace(/\D/g, "");
      if (raw.length < digits) {
        return;
      }
      const submit = findLikelySubmitButton();
      setOverlay("SMS入力検知", "送信します");
      clickElement(submit);
    };

    otp.addEventListener("input", onInput, { passive: true });
    return true;
  }

  function maybeRunConfirmStep() {
    const title = compactText(document.title);
    if (!/確認|confirm/i.test(title) && !location.pathname.includes("/reservation/confirm")) {
      return false;
    }
    setOverlay("確認画面", "内容確認後に送信します");
    const submit = findLikelySubmitButton();
    clickElement(submit);
    return true;
  }

  function run(config) {
    if (!/reservation\.rolexboutique-/.test(location.host)) {
      setOverlay("対象外ページ", "予約ページで実行してください");
      return;
    }

    if (runDistinctionStep()) return;
    if (runDateTimeStep(config)) return;
    if (runCustomerStep(config)) return;
    if (runOtpStep(config)) return;
    if (maybeRunConfirmStep()) return;

    setOverlay("ページ判定中", "このページでは手動操作が必要です");
  }

  function runFromHash() {
    const payload = parseHashPayload();
    if (!payload) {
      setOverlay("設定なし", "URLの#rrhパラメータが見つかりません");
      return;
    }
    run(payload);
  }

  window.RRHMobileRunner = {
    run,
    runFromHash,
    parseHashPayload,
  };
})();
