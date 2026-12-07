// Facebook 專頁 username（例如 "silverbook.hk"）；留空就唔顯示 Facebook 私訊掣
const FB_PAGE = "silverbook.hk";

(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const state = {
    assets: null, spend: null,
    emMethod: null, emMon: null, emPct: null, emAmt: null,
    oop: null, income: 0, sex: null, age: null,
  };
  const HK = window.HKMC_ANNUITY;
  const RESULT = 8;
  const TEXT_KEYS = ["sex", "emMethod"];
  const RAW_KEYS = ["assets", "age", "emPct", "emAmt", "oop"];

  if (FB_PAGE) $$(".dm-fb").forEach((a) => { a.href = "https://m.me/" + FB_PAGE; a.hidden = false; });

  const num = (v) => {
    const n = parseFloat(String(v).replace(/[^\d.]/g, ""));
    return Number.isFinite(n) ? n : null;
  };
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const wan = (n) => {
    const w = Math.round(Math.abs(n) / 1000) / 10;
    return (n < 0 ? "−" : "") + w.toLocaleString("en-US") + " 萬";
  };

  // 字體大細
  const root = document.documentElement;
  if (localStorage.getItem("big") === "1") root.classList.add("big");
  $("#fontbtn").addEventListener("click", () => {
    root.classList.toggle("big");
    localStorage.setItem("big", root.classList.contains("big") ? "1" : "0");
  });

  // 換頁
  const show = (i) => {
    $$(".step").forEach((s) => s.classList.toggle("on", +s.dataset.step === i));
    echo();
    if (i === RESULT) result();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  $$("[data-go]").forEach((b) => b.addEventListener("click", () => show(+b.dataset.go)));

  // 應急資金
  const emergency = () => {
    const A = (state.assets || 0) * 10000;
    if (state.emMethod === "mon") return state.emMon ? state.emMon * (state.spend || 0) : null;
    if (state.emMethod === "pct") return state.emPct > 0 && state.emPct <= 100 ? (A * state.emPct) / 100 : null;
    if (state.emMethod === "amt") return state.emAmt != null ? state.emAmt * 10000 : null;
    return null;
  };
  const emLabel = () =>
    state.emMethod === "mon" ? `${state.emMon} 個月生活費`
    : state.emMethod === "pct" ? `總資產 ${state.emPct}%`
    : "自己填";

  // 即時顯示
  const echo = () => {
    $("#assets-echo").textContent = state.assets ? `即係 ${money(state.assets * 10000)}` : "";

    $$("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== state.emMethod));
    const E = emergency();
    const how =
      state.emMethod === "mon" ? `（${state.emMon} 個月 × ${money(state.spend || 0)}）`
      : state.emMethod === "pct" ? `（總資產 ${money(state.assets * 10000)} × ${state.emPct}%）`
      : "";
    $("#em-echo").textContent = E != null ? `應急資金：${money(E)}${how}` : "";

    $("#oop-echo").textContent = state.oop != null ? `即係 ${money(state.oop * 10000)}` : "";

    const a = state.age;
    $("#age-echo").textContent =
      a > 0 && a < HK.minAge ? `香港年金計劃要年滿 ${HK.minAge} 歲先可以投保，結果頁會話你知可以點做。`
      : a > HK.maxAge ? `超過 ${HK.maxAge} 歲，會用 ${HK.maxAge} 歲嘅派發率估算，建議致電香港年金公司 ${HK.hotline} 查詢。`
      : "";
  };

  // 快捷掣
  const syncChips = (key) => {
    $$(`[data-for="${key}"] button`).forEach((b) => b.classList.toggle("sel", String(state[key]) === b.dataset.v));
  };
  $$("[data-for]").forEach((box) => {
    const key = box.dataset.for;
    box.querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => {
        const v = b.dataset.v;
        state[key] = TEXT_KEYS.includes(key) ? v : num(v);
        const input = $("#" + key);
        if (input) input.value = RAW_KEYS.includes(key) ? v : Number(v).toLocaleString("en-US");
        syncChips(key);
        clearErr();
        echo();
      })
    );
  });

  // 輸入
  ["assets", "spend", "income", "age", "emPct", "emAmt", "oop"].forEach((key) => {
    const el = $("#" + key);
    el.addEventListener("input", () => {
      state[key] = num(el.value);
      syncChips(key);
      clearErr();
      echo();
    });
  });

  // 逐項加生活費
  $$(".part").forEach((p) =>
    p.addEventListener("input", () => {
      const sum = $$(".part").reduce((a, x) => a + (num(x.value) || 0), 0);
      state.spend = sum || null;
      $("#spend").value = sum ? sum.toLocaleString("en-US") : "";
      syncChips("spend");
      clearErr();
    })
  );

  // 下一題：檢查有冇填（true = 過關，字串 = 錯誤訊息）
  const CHECK = {
    1: () => state.assets > 0 || "請填你總共有幾多錢（可以撳下面個掣）",
    2: () => state.spend > 0 || "請填每月大概使幾多（可以撳下面個掣）",
    3: () => {
      if (!state.emMethod) return "請揀一個計法";
      if (state.emMethod === "mon" && !state.emMon) return "請揀留幾多個月";
      if (state.emMethod === "pct" && !(state.emPct > 0 && state.emPct <= 100)) return "請揀或者填一個百分比（1 至 100）";
      if (state.emMethod === "amt" && state.emAmt == null) return "請填應急錢有幾多萬（唔使留就填 0）";
      return true;
    },
    4: () => state.oop != null || "請揀或者填自付費（唔使留就揀 $0）",
    6: () => !!state.sex || "請揀先生定太太",
    7: () => {
      if (!(state.age > 0)) return "請填你今年幾多歲（可以撳下面個掣）";
      if (state.age > 120 || state.age % 1) return "請填返正確歲數，例如 65";
      return true;
    },
  };
  const clearErr = () => $$(".err").forEach((e) => e.remove());
  $$("[data-next]").forEach((b) =>
    b.addEventListener("click", () => {
      const i = +b.dataset.next;
      clearErr();
      const ok = CHECK[i] ? CHECK[i]() : true;
      if (ok !== true) {
        const p = document.createElement("p");
        p.className = "err";
        p.textContent = ok;
        b.closest(".nav").before(p);
        return;
      }
      if (i === 5 && state.income == null) state.income = 0;
      show(i + 1);
    })
  );

  // 結果
  const result = () => {
    const A = state.assets * 10000;
    const E = emergency();
    const O = state.oop * 10000;
    const B = E + O;
    const C = A - B;
    const F = Math.max(state.spend - (state.income || 0), 0);
    const u60 = state.age < HK.minAge;
    const ageUsed = Math.min(Math.max(state.age, HK.minAge), HK.maxAge);
    const rate = HK.perMillion[ageUsed][state.sex === "f" ? 1 : 0];
    const G = Math.round(F / (rate / 1000000));
    const free = C - G;
    const who = state.sex === "f" ? "太太" : "先生";

    $("#r-b").innerHTML = `${wan(B)}<small>${money(B)}</small>`;
    $("#r-b-p").textContent = `應急資金 ${money(E)}（${emLabel()}）＋ 醫療自付費 ${money(O)}。放活期或短期定期，有事即刻攞得到。`;

    $("#r-g").innerHTML = `${u60 ? "約 " : ""}${wan(G)}<small>${money(G)}</small>`;
    $("#r-g-p").textContent =
      F <= 0 ? "你每月固定收入已經夠基本生活，暫時唔使呢桶。"
      : u60 ? `香港年金計劃要年滿 ${HK.minAge} 歲先可以投保。上面係以 ${HK.minAge} 歲香港年金計劃數字粗略估算（${who}每 100 萬每月保證派 ${money(rate)}），每月補大約 ${money(F)}。`
      : `按「香港年金計劃」${ageUsed} 歲${who}計：每 100 萬每月保證派 ${money(rate)}。買呢個數，每月保證派大約 ${money(F)}，補返生活費缺口，活幾耐都派。`;
    $("#r-u60").hidden = !u60;

    const notes = [];
    if (state.age > HK.maxAge) notes.push(`你今年 ${state.age} 歲，上面用 ${HK.maxAge} 歲派發率估算，請致電香港年金公司 ${HK.hotline} 查詢。`);
    if (G > HK.maxPremium) notes.push(`香港年金計劃每人最多買 ${wan(HK.maxPremium)}，超出嘅部分要另外安排。`);
    if (G > 0 && G < HK.minPremium) notes.push(`香港年金計劃最少要買 ${wan(HK.minPremium)}。`);
    const noteBox = $("#r-g-note");
    noteBox.innerHTML = notes.map((n) => `<li>${n}</li>`).join("");
    noteBox.hidden = !notes.length;

    const warn = $("#r-warn");
    warn.hidden = free >= 0;
    if (free >= 0) {
      $("#r-head").innerHTML = `可以安心自己用、或者趁早畀仔女嘅錢<span class="n">約 ${wan(free)}</span>`;
      $("#r-c").innerHTML = `${wan(free)}<small>${money(free)}</small>`;
      $("#r-c-p").textContent = "旅行、享受，或者趁仲精神，親手交畀仔女（生前贈予）。";
    } else {
      $("#r-c").innerHTML = `$0`;
      $("#r-c-p").textContent = "暫時未有多出嚟嘅錢，建議先顧好自己。";
      if (B > A) {
        $("#r-head").innerHTML = `應急同醫療錢已經多過你嘅總資產<span class="n">多咗約 ${wan(B - A)}</span>`;
        warn.innerHTML = `<b>可以調整吓：</b>你揀嘅應急資金同自付費加埋 ${money(B)}，多過總資產 ${money(A)}。可以返去第 3 題揀少啲月數或者百分比，或者私訊我幫你一齊睇。`;
      } else {
        $("#r-head").innerHTML = `基本生活費仲差少少<span class="n">差約 ${wan(-free)}</span>`;
        warn.innerHTML = `<b>唔使驚，仲有方法：</b>合資格年金嘅保費本金唔計入長生津資產審查。即係買咗年金之後，可能更易申請到長生津，每月收入加埋會多啲。想知自己啱唔啱，可以私訊我幫你睇。`;
      }
    }

    const annuity = F > 0
      ? `（${u60 ? `以 ${HK.minAge} 歲香港年金計劃粗略估算` : `按香港年金計劃 ${ageUsed} 歲${who}`}，每月保證派 ${money(F)}）`
      : "";
    const text = `我用咗「銀髮安心簿」個退休資產分配表計咗：應急同醫療錢 ${wan(B)}（應急 ${wan(E)}＋自付費 ${wan(O)}）、年金本金 ${wan(G)}${annuity}、自由錢 ${free >= 0 ? wan(free) : "$0"}。你都計吓：${location.href.split("#")[0]}`;
    $("#share-wa").href = "https://wa.me/?text=" + encodeURIComponent(text);
  };
})();
