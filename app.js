// Facebook 專頁 username；留空則不顯示 Facebook 私訊按鈕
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
  const RAW_KEYS = ["assets", "age", "emPct", "emAmt"];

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

  // 字體大小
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
    : "自行輸入";

  // 即時顯示
  const echo = () => {
    $("#assets-echo").textContent = state.assets ? `即 ${money(state.assets * 10000)}` : "";

    $$("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== state.emMethod));
    const E = emergency();
    const how =
      state.emMethod === "mon" ? `（${state.emMon} 個月 × ${money(state.spend || 0)}）`
      : state.emMethod === "pct" ? `（總資產 ${money(state.assets * 10000)} × ${state.emPct}%）`
      : "";
    $("#em-echo").textContent = E != null ? `應急資金：${money(E)}${how}` : "";

    $("#oop-echo").textContent = state.oop != null
      ? `即 ${money(state.oop)}${state.oop > 0 && state.oop % 10000 === 0 ? `（${wan(state.oop)}）` : ""}`
      : "";

    const a = state.age;
    $("#age-echo").textContent =
      a > 0 && a < HK.minAge ? `香港年金計劃須年滿 ${HK.minAge} 歲方可投保，結果頁會說明如何安排。`
      : a > HK.maxAge ? `超過 ${HK.maxAge} 歲，將以 ${HK.maxAge} 歲的派發率估算，建議致電香港年金公司 ${HK.hotline} 查詢。`
      : "";
  };

  // 快捷按鈕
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

  // 逐項加總生活費
  $$(".part").forEach((p) =>
    p.addEventListener("input", () => {
      const sum = $$(".part").reduce((a, x) => a + (num(x.value) || 0), 0);
      state.spend = sum || null;
      $("#spend").value = sum ? sum.toLocaleString("en-US") : "";
      syncChips("spend");
      clearErr();
    })
  );

  // 下一題：檢查是否已填寫（true 為通過，字串為錯誤訊息）
  const CHECK = {
    1: () => state.assets > 0 || "請輸入您的總資產（可按下方按鈕選擇）",
    2: () => state.spend > 0 || "請輸入每月大約開支（可按下方按鈕選擇）",
    3: () => {
      if (!state.emMethod) return "請選擇一種計算方法";
      if (state.emMethod === "mon" && !state.emMon) return "請選擇預留多少個月";
      if (state.emMethod === "pct" && !(state.emPct > 0 && state.emPct <= 100)) return "請選擇或輸入一個百分比（1 至 100）";
      if (state.emMethod === "amt" && state.emAmt == null) return "請輸入應急資金金額（萬）；如無須預留，請輸入 0";
      return true;
    },
    4: () => state.oop != null || "請選擇或輸入醫療自付費用；如無須預留，請選擇 $0",
    6: () => !!state.sex || "請選擇先生或女士",
    7: () => {
      if (!(state.age > 0)) return "請輸入您今年的年齡（可按下方按鈕選擇）";
      if (state.age > 120 || state.age % 1) return "請輸入正確年齡，例如 65";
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
    const O = state.oop;
    const B = E + O;
    const C = A - B;
    const F = Math.max(state.spend - (state.income || 0), 0);
    const u60 = state.age < HK.minAge;
    const ageUsed = Math.min(Math.max(state.age, HK.minAge), HK.maxAge);
    const rate = HK.perMillion[ageUsed][state.sex === "f" ? 1 : 0];
    const G = Math.round(F / (rate / 1000000));
    const free = C - G;
    const who = state.sex === "f" ? "女士" : "男士";

    $("#r-b").innerHTML = `${wan(B)}<small>${money(B)}</small>`;
    $("#r-b-p").textContent = `應急資金 ${money(E)}（${emLabel()}）＋ 醫療自付費用 ${money(O)}。建議存放於活期或短期定期，有需要時可即時提取。`;

    $("#r-g").innerHTML = `${u60 ? "約 " : ""}${wan(G)}<small>${money(G)}</small>`;
    $("#r-g-p").textContent =
      F <= 0 ? "您每月的固定收入已足夠應付基本生活，暫時無須預留此項。"
      : u60 ? `香港年金計劃須年滿 ${HK.minAge} 歲方可投保。以上金額以 ${HK.minAge} 歲香港年金計劃數字粗略估算（${who}每 100 萬元每月保證派發 ${money(rate)}），每月約可補足 ${money(F)}。`
      : `按「香港年金計劃」${ageUsed} 歲${who}計算：每 100 萬元每月保證派發 ${money(rate)}。投保此金額，每月保證派發約 ${money(F)}，補足生活開支缺口，終身派發。`;
    $("#r-u60").hidden = !u60;

    const notes = [];
    if (state.age > HK.maxAge) notes.push(`您今年 ${state.age} 歲，以上以 ${HK.maxAge} 歲的派發率估算，請致電香港年金公司 ${HK.hotline} 查詢。`);
    if (G > HK.maxPremium) notes.push(`香港年金計劃每人保費上限為 ${wan(HK.maxPremium)}，超出部分須另作安排。`);
    if (G > 0 && G < HK.minPremium) notes.push(`香港年金計劃最低保費為 ${wan(HK.minPremium)}。`);
    const noteBox = $("#r-g-note");
    noteBox.innerHTML = notes.map((n) => `<li>${n}</li>`).join("");
    noteBox.hidden = !notes.length;

    const warn = $("#r-warn");
    warn.hidden = free >= 0;
    if (free >= 0) {
      $("#r-head").innerHTML = `可安心自己運用，或及早留給子女的資金<span class="n">約 ${wan(free)}</span>`;
      $("#r-c").innerHTML = `${wan(free)}<small>${money(free)}</small>`;
      $("#r-c-p").textContent = "可用於旅遊、享受生活，或趁身體健康時親手交給子女（生前贈予）。";
    } else {
      $("#r-c").innerHTML = `$0`;
      $("#r-c-p").textContent = "暫時未有剩餘資金，建議先照顧好自己的生活。";
      if (B > A) {
        $("#r-head").innerHTML = `應急及醫療資金已超過您的總資產<span class="n">超出約 ${wan(B - A)}</span>`;
        warn.innerHTML = `<b>可以調整：</b>您選擇的應急資金與醫療自付費用合共 ${money(B)}，已超過總資產 ${money(A)}。可返回第 3 題選擇較少月數或百分比，或私訊我協助檢視。`;
      } else {
        $("#r-head").innerHTML = `基本生活開支尚有差距<span class="n">相差約 ${wan(-free)}</span>`;
        warn.innerHTML = `<b>不必擔心，仍有方法：</b>合資格年金的已繳保費不計入長者生活津貼的資產審查。購買年金後，或更容易申請長者生活津貼，令每月收入增加。如想了解是否適合您，歡迎私訊我協助檢視。`;
      }
    }

    const annuity = F > 0
      ? `（${u60 ? `以 ${HK.minAge} 歲香港年金計劃粗略估算` : `按香港年金計劃 ${ageUsed} 歲${who}`}，每月保證派發 ${money(F)}）`
      : "";
    const text = `我用了「銀髮安心簿」的退休資產分配表計算：應急及醫療資金 ${wan(B)}（應急 ${wan(E)}＋醫療自付 ${wan(O)}）、年金本金 ${wan(G)}${annuity}、自由資金 ${free >= 0 ? wan(free) : "$0"}。您也可以計算一下：${location.href.split("#")[0]}`;
    $("#share-wa").href = "https://wa.me/?text=" + encodeURIComponent(text);
  };
})();
