(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const state = { assets: null, pct: 0.25, spend: null, income: 0, sex: null };
  const MULT = { m: 207, f: 226 };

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
    if (i === 6) result();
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
        if (input) input.value = key === "assets" ? v : Number(v).toLocaleString("en-US");
        syncChips(key);
        clearErr();
        if (key === "assets") echoAssets();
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
    });
  };
  ["assets", "spend", "income"].forEach(bindInput);
  const echoAssets = () => {
    $("#assets-echo").textContent = state.assets ? `即係 ${money(state.assets * 10000)}` : "";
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
  };
  const clearErr = () => $$(".err").forEach((e) => e.remove());
  $$("[data-next]").forEach((b) =>
    b.addEventListener("click", () => {
      const i = +b.dataset.next;
      const need = NEED[i];
      clearErr();
      if (need && !(state[need[0]] > 0 || (need[0] === "sex" && state.sex))) {
        const p = document.createElement("p");
        p.className = "err";
        p.textContent = need[1];
        b.closest(".nav").before(p);
        return;
      }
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
    const G = F * MULT[state.sex];
    const free = C - G;

    $("#r-b").innerHTML = `${wan(B)}<small>${money(B)}</small>`;
    $("#r-g").innerHTML = `${wan(G)}<small>${money(G)}</small>`;
    $("#r-g-p").textContent = F > 0
      ? `每月派大約 ${money(F)}，補返生活費缺口，活幾耐都有。`
      : "你每月固定收入已經夠基本生活，暫時唔使呢桶。";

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

    const text = `我用咗「銀髮安心簿」個退休資產分配表計咗：醫療錢 ${wan(B)}、年金本金 ${wan(G)}、自由錢 ${free >= 0 ? wan(free) : "$0"}。你都計吓：${location.href.split("#")[0]}`;
    $("#share-wa").href = "https://wa.me/?text=" + encodeURIComponent(text);
  };
})();
