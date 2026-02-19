// ==UserScript==
// @name         RRH Mobile Runner
// @namespace    https://example.com/rrh-mobile
// @version      0.1.0
// @description  Execute Reservation Helper Mobile automation on reservation pages.
// @match        https://reservation.rolexboutique-lexia.jp/*/reservation*
// @match        https://reservation.rolexboutique-hiltonplaza-osaka.jp/*/reservation*
// @match        https://reservation.rolexboutique-omotesando-tokyo.jp/*/reservation*
// @grant        none
// ==/UserScript==

(function () {
  function compactText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function overlay(message, hint) {
    let el = document.getElementById("rrh-mobile-overlay");
    if (!el) {
      el = document.createElement("div");
      el.id = "rrh-mobile-overlay";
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

  function decodePayload() {
    const params = new URLSearchParams(String(location.hash || "").replace(/^#/, ""));
    const raw = params.get("rrh");
    if (!raw) return null;
    try {
      return JSON.parse(atob(raw.replace(/-/g, "+").replace(/_/g, "/")));
    } catch {
      return null;
    }
  }

  function setValue(selector, value) {
    const el = document.querySelector(selector);
    if (!el || !String(value || "").trim()) return;
    el.value = String(value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function click(el) {
    if (!el) return;
    try {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    } catch {
      // ignore
    }
    el.click();
  }

  function findButton() {
    const nodes = [...document.querySelectorAll("button, input[type='submit'], input[type='button']")];
    return (
      nodes.find((x) => /(確認|次へ|送信|登録|確定|予約|submit|confirm|next)/i.test(compactText(x.value || x.textContent))) ||
      nodes[0] ||
      null
    );
  }

  function run(config) {
    if (location.pathname.includes("/reservation/distinction/select")) {
      const select = document.querySelector("select[name='func_distinction']");
      if (select) {
        select.value = "1";
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      overlay("予約タイプを選択", "次へ進みます");
      click(findButton());
      return;
    }

    const first = document.querySelector("#first");
    const second = document.querySelector("#second");
    if (first && second) {
      const d = [...first.querySelectorAll("option")].find((o) => o.value);
      if (d) {
        first.value = d.value;
        first.dispatchEvent(new Event("change", { bubbles: true }));
      }
      setTimeout(() => {
        const t = [...second.querySelectorAll("option")].find((o) => o.value && !o.disabled);
        if (t) {
          second.value = t.value;
          second.dispatchEvent(new Event("change", { bubbles: true }));
        }
        overlay("日時を選択", "次へ進みます");
        click(findButton());
      }, 500);
      return;
    }

    const form = document.querySelector("form#form");
    if (form) {
      const p = config.profile || {};
      setValue("input[name='last_name']", p.lastName);
      setValue("input[name='first_name']", p.firstName);
      setValue("input[name='last_kananame']", p.lastKanaName);
      setValue("input[name='first_kananame']", p.firstKanaName);
      setValue("input[name='birthday']", p.birthday);
      setValue("input[name='phone_country_code']", p.phoneCountryCode || "81");
      setValue("input[name='phone_number']", p.phoneNumber);
      setValue("input[name='email01']", p.email);
      setValue("input[name='email02']", p.email);
      const c1 = document.querySelector("input[name='check01']");
      const c2 = document.querySelector("input[name='check02']");
      if (c1 && !c1.checked) c1.click();
      if (c2 && !c2.checked) c2.click();

      if (document.querySelector(".g-recaptcha")) {
        overlay("reCAPTCHA待ち", "完了後に次へ進んでください");
        return;
      }

      overlay("入力完了", "確認へ進みます");
      click(findButton());
      return;
    }

    const otp = document.querySelector("#onetimePass, input[name='onetimePass'], input[autocomplete='one-time-code']");
    if (otp) {
      overlay("SMS認証待ち", "コード入力後に送信してください");
      return;
    }

    overlay("このページでは手動", "必要なら手動で続行してください");
  }

  const payload = decodePayload();
  if (!payload) {
    overlay("設定なし", "URLに#rrhパラメータがありません");
    return;
  }
  run(payload);
})();
