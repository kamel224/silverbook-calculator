// Facebook 專頁 username（例如 "silverbook.hk"）；留空就唔顯示 Facebook 私訊掣
const FB_PAGE = "";

(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const state = { assets: null, pct: 0.25, spend: null, income: 0, sex: null, age: null };
  const HK = window.HKMC_ANNUITY;
  const RESULT = 7;

  if (FB_PAGE) {
    $("#dm-fb").href = "https://m.me/" + FB_PAGE;
    $("#dm-fb").hidden = false;
  }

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
    if (i === 2) fillPct();
    if (i === RESULT) result();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  $$("[data-go]").forEach((b) => b.addEventListener("click", () => show(+b.dataset.go)));

  // 快捷掣
  const syncChips = (key) => {
    $$(`[data-for="${key}"] button`).forEach((b) => b.classList.toggle("sel", String(state[key]) === b.dataset.v));
  };
  $$(".chips, .choices").forEach((box) => {
    const key = box.dataset.for;
    box.querySelectorAll("button").forEach((b) =>
      b.addEventListener("click", () => {
        const v = b.dataset.v;
        state[key] = key === "sex" ? v : num(v);
        const input = $("#" + key);
        if (input) input.value = key === "assets" || key === "age" ? v : Number(v).toLocaleString("en-US");
        syncChips(key);
        clearErr();
        if (key === "assets") echoAssets();
        if (key === "age") echoAge();
      })
    );
  });

  // 輸入
  const bindInput = (key) => {
    const el = $("#" + key);
    el.addEventListener("input", () => {
      state[key] = num(el.value);
      syncChips(key);
      clearErr();
      if (key === "assets") echoAssets();
      if (key === "age") echoAge();
    });
  };
  ["assets", "spend", "income", "age"].forEach(bindInput);
  const echoAssets = () => {
    $("#assets-echo").textContent = state.assets ? `即係 ${money(state.assets * 10000)}` : "";
  };
  const echoAge = () => {
    const a = state.age;
    $("#age-echo").textContent =
      a > 0 && a < HK.minAge ? `香港年金計劃要 ${HK.minAge} 歲先買得，會先用 ${HK.minAge} 歲嘅派發率幫你估算。`
      : a > HK.maxAge ? `超過 ${HK.maxAge} 歲，會用 ${HK.maxAge} 歲嘅派發率估算，建議致電香港年金公司 ${HK.hotline} 查詢。`
      : "";
  };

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

  const fillPct = () => {
    const A = (state.assets || 0) * 10000;
    $("#pct25").textContent = money(A * 0.25);
    $("#pct30").textContent = money(A * 0.3);
    syncChips("pct");
  };

  // 下一題：檢查有冇填
  const NEED = {
    1: ["assets", "請填你總共有幾多錢（可以撳下面個掣）"],
    3: ["spend", "請填每月大概使幾多（可以撳下面個掣）"],
    5: ["sex", "請揀先生定太太"],
    6: ["age", "請填你今年幾多歲（可以撳下面個掣）"],
  };
  const clearErr = () => $$(".err").forEach((e) => e.remove());
  $$("[data-next]").forEach((b) =>
    b.addEventListener("click", () => {
      const i = +b.dataset.next;
      const need = NEED[i];
      clearErr();
      const err = (msg) => {
        const p = document.createElement("p");
        p.className = "err";
        p.textContent = msg;
        b.closest(".nav").before(p);
      };
      if (need && !(state[need[0]] > 0 || (need[0] === "sex" && state.sex))) return err(need[1]);
      if (i === 6 && (state.age > 120 || state.age % 1)) return err("請填返正確歲數，例如 65");
      if (i === 4 && state.income == null) state.income = 0;
      show(i + 1);
    })
  );

  // 結果
  const result = () => {
    const A = state.assets * 10000;
    const B = A * state.pct;
    const C = A - B;
    const F = Math.max(state.spend - (state.income || 0), 0);
    const ageUsed = Math.min(Math.max(state.age, HK.minAge), HK.maxAge);
    const rate = HK.perMillion[ageUsed][state.sex === "f" ? 1 : 0];
    const G = Math.round(F / (rate / 1000000));
    const free = C - G;
    const who = state.sex === "f" ? "太太" : "先生";

    $("#r-b").innerHTML = `${wan(B)}<small>${money(B)}</small>`;
    $("#r-g").innerHTML = `${wan(G)}<small>${money(G)}</small>`;
    $("#r-g-p").textContent = F > 0
      ? `按「香港年金計劃」${ageUsed} 歲${who}計：每 100 萬每月保證派 ${money(rate)}。買呢個數，每月保證派大約 ${money(F)}，補返生活費缺口，活幾耐都派。`
      : "你每月固定收入已經夠基本生活，暫時唔使呢桶。";

    const notes = [];
    if (state.age < HK.minAge) notes.push(`你今年 ${state.age} 歲，香港年金計劃要 ${HK.minAge} 歲先買得，上面係用 ${HK.minAge} 歲派發率估算。`);
    if (state.age > HK.maxAge) notes.push(`你今年 ${state.age} 歲，上面用 ${HK.maxAge} 歲派發率估算，請致電香港年金公司 ${HK.hotline} 查詢。`);
    if (G > HK.maxPremium) notes.push(`香港年金計劃每人最多買 ${wan(HK.maxPremium)}，超出嘅部分要另外安排。`);
    if (G > 0 && G < HK.minPremium) notes.push(`香港年金計劃最少要買 ${wan(HK.minPremium)}。`);
    const noteBox = $("#r-g-note");
    noteBox.innerHTML = notes.map((n) => `<li>${n}</li>`).join("");
    noteBox.hidden = !notes.length;

    const warn = $("#r-warn");
    if (free >= 0) {
      $("#r-head").innerHTML = `可以安心自己用、或者趁早畀仔女嘅錢<span class="n">約 ${wan(free)}</span>`;
      $("#r-c").innerHTML = `${wan(free)}<small>${money(free)}</small>`;
      $("#r-c-p").textContent = "旅行、享受，或者趁仲精神，親手交畀仔女（生前贈予）。";
      warn.hidden = true;
    } else {
      $("#r-head").innerHTML = `基本生活費仲差少少<span class="n">差約 ${wan(-free)}</span>`;
      $("#r-c").innerHTML = `$0`;
      $("#r-c-p").textContent = "暫時未有多出嚟嘅錢，建議先顧好自己。";
      warn.hidden = false;
      warn.innerHTML = `<b>唔使驚，仲有方法：</b>合資格年金嘅保費本金唔計入長生津資產審查。即係買咗年金之後，可能更易申請到長生津，每月收入加埋會多啲。想知自己啱唔啱，可以私訊我幫你睇。`;
    }

    const text = `我用咗「銀髮安心簿」個退休資產分配表計咗：醫療錢 ${wan(B)}、年金本金 ${wan(G)}${F > 0 ? `（按香港年金計劃 ${ageUsed} 歲${who}，每月保證派 ${money(F)}）` : ""}、自由錢 ${free >= 0 ? wan(free) : "$0"}。你都計吓：${location.href.split("#")[0]}`;
    $("#share-wa").href = "https://wa.me/?text=" + encodeURIComponent(text);
  };
})();
