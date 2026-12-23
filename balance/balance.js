(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const RESULT = 8;
  const SHARE_URL = "https://kamel224.github.io/silverbook-calculator/balance/";

  // 數值；"unknown" 代表不知道；deductible 另有 "none" 代表沒有醫保
  const state = { status: null, income: null, spend: null, premium: null, cash: null, deductible: null, limit: null, ci: null };
  const opt = { months: 12, floorMonths: 6, people: 1, premiumTimes: 1, bill: 750000 };

  const num = (v) => {
    const n = parseFloat(String(v).replace(/[^\d.]/g, ""));
    return Number.isFinite(n) ? n : null;
  };
  const known = (v) => (typeof v === "number" ? v : null);
  const money = (n) => (n < 0 ? "−" : "") + "$" + Math.abs(Math.round(n)).toLocaleString("en-US");
  const wan = (n) => {
    if (Math.abs(n) < 10000) return money(n);
    return (n < 0 ? "−" : "") + (Math.round(Math.abs(n) / 1000) / 10).toLocaleString("en-US") + " 萬";
  };
  const span = (m) => {
    const y = Math.floor(m / 12), r = m % 12;
    return m > 600 ? "超過 50 年" : "約 " + [y ? `${y} 年` : "", r ? `${r} 個月` : ""].filter(Boolean).join(" ");
  };

  const monthsOf = (n) => (n > 0 && n < 0.1 ? "不足 0.1" : (Math.round(n * 10) / 10).toLocaleString("en-US")) + " 個月";

  // 字體大小（與主站共用設定）
  const root = document.documentElement;
  if (localStorage.getItem("big") === "1") root.classList.add("big");
  $("#fontbtn").addEventListener("click", () => {
    root.classList.toggle("big");
    localStorage.setItem("big", root.classList.contains("big") ? "1" : "0");
  });

  const clearErr = () => $$(".err").forEach((e) => e.remove());

  const refresh = () => {
    $$("[data-status]").forEach((el) => (el.hidden = el.dataset.status !== (state.status || "work")));
    $("#income-hint").innerHTML = state.status === "retired"
      ? "包括長俸、年金、長者生活津貼及租金。<br>如沒有收入，請選擇「沒有」。"
      : "扣除強積金後，實際存入戶口的金額。<br>請勿加入花紅等不固定收入。";
    const P = known(state.premium);
    $("#premium-echo").textContent = P > 0 && state.spend > 0
      ? `全年 ${money(P * 12)}，相當於 ${monthsOf((P * 12) / state.spend)}生活費` : "";
    $("#limit-box").hidden = state.deductible === "none";
    $("#cash-echo").textContent = state.cash >= 10000 ? `即 ${wan(state.cash)}` : "";
  };

  const show = (i) => {
    $$(".step").forEach((s) => s.classList.toggle("on", +s.dataset.step === i));
    clearErr();
    refresh();
    if (i === RESULT) render();
    window.scrollTo({ top: 0 });
  };
  $$("[data-go]").forEach((b) => b.addEventListener("click", () => show(+b.dataset.go)));

  // 選項與輸入
  const sync = (key) =>
    $$(`[data-for="${key}"] button`).forEach((b) => b.classList.toggle("sel", String(state[key]) === b.dataset.v));
  $$("[data-for]").forEach((box) => {
    const key = box.dataset.for;
    box.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      const n = num(b.dataset.v);
      state[key] = n ?? b.dataset.v;
      const input = document.getElementById(key);
      if (input) input.value = n == null ? "" : n.toLocaleString("en-US");
      if (key === "status") { state.income = null; $("#income").value = ""; sync("income"); }
      sync(key); clearErr(); refresh();
    }));
  });
  ["income", "spend", "premium", "cash", "deductible", "limit", "ci"].forEach((key) => {
    document.getElementById(key).addEventListener("input", (e) => {
      state[key] = num(e.target.value);
      sync(key); clearErr(); refresh();
    });
  });

  // 必要開支：填寫總額或逐項填寫
  let spendMode = "total";
  const sumParts = () => $$(".part").reduce((a, x) => a + (num(x.value) || 0), 0);
  const useParts = () => {
    const sum = sumParts();
    state.spend = sum || null;
    $("#spend-sum").textContent = money(sum);
    clearErr(); refresh();
  };
  $$(".part").forEach((x) => x.addEventListener("input", useParts));
  $$("#spend-mode button").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.v === spendMode) return;
    spendMode = b.dataset.v;
    $$("#spend-mode button").forEach((x) => x.classList.toggle("sel", x === b));
    $$("[data-mode]").forEach((x) => (x.hidden = x.dataset.mode !== spendMode));
    if (spendMode === "items") return useParts();
    // 返回總額時沿用逐項加總；如未有逐項填寫，則保留原先輸入的總額
    const sum = sumParts();
    if (sum) $("#spend").value = sum.toLocaleString("en-US");
    state.spend = num($("#spend").value);
    sync("spend"); clearErr(); refresh();
  }));

  const CHECK = {
    1: () => state.status || "請選擇在職或退休",
    2: () => (state.status === "retired" ? state.income != null : state.income > 0) || "請輸入每月實際收入，大約數字即可",
    3: () => state.spend > 0 || (spendMode === "items" ? "請最少填寫一項必要開支" : "請輸入每月必要開支，大約數字即可"),
    4: () => state.premium != null || "請輸入每月保費，或選擇「不知道」",
    5: () => state.cash != null || "請輸入即時可用的現金，如沒有請輸入 0",
    6: () =>
      state.deductible == null ? "請選擇自付費用，或選擇「不知道」"
      : state.deductible !== "none" && !(state.limit === "unknown" || state.limit > 0) ? "請選擇總賠償上限，或選擇「不知道」"
      : true,
    7: () => state.ci != null || "請輸入危疾賠償額，或選擇「不知道」",
  };
  $$("[data-next]").forEach((b) => b.addEventListener("click", () => {
    const i = +b.dataset.next;
    clearErr();
    const ok = CHECK[i]();
    if (typeof ok === "string" && ok.startsWith("請")) {
      const p = document.createElement("p");
      p.className = "err";
      p.setAttribute("role", "alert");
      p.textContent = ok;
      b.closest(".nav").before(p);
      return;
    }
    show(i + 1);
  }));

  // 調整假設
  $$("[data-opt] button").forEach((b) => b.addEventListener("click", () => {
    opt[b.closest("[data-opt]").dataset.opt] = +b.dataset.v;
    render();
  }));
  $("#opt-two").addEventListener("change", (e) => { opt.people = e.target.checked ? 2 : 1; render(); });
  $("#opt-double").addEventListener("change", (e) => { opt.premiumTimes = e.target.checked ? 2 : 1; render(); });

  function render() {
    const work = state.status === "work";
    const months = work ? opt.months : 12;
    const insured = state.deductible !== "none";
    const limitUnknown = insured && state.limit === "unknown";
    const r = window.BALANCE.balance(
      { status: state.status, income: state.income, spend: state.spend, cash: state.cash,
        premium: known(state.premium), deductible: known(state.deductible), limit: known(state.limit), insured, ci: known(state.ci) },
      { ...opt, months }
    );
    const tip = r.gap > 0;
    const heavy = r.load === "over";
    const drain = r.load === "drain" && r.premium > 0; // 退休人士動用積蓄支付保費十分常見，不視為超重

    $("#bill-box").hidden = !insured;
    $$("[data-opt] button").forEach((b) =>
      b.classList.toggle("sel", opt[b.closest("[data-opt]").dataset.opt] === +b.dataset.v));

    // 結論與小船
    $("#r-verdict").innerHTML =
      heavy && tip ? `保費<span class="hl">超重</span>，<br>遇上大病更會<span class="hl">翻側</span>`
      : heavy ? `保費<span class="hl">超重</span>，<br>但現金可以承受大病`
      : drain ? `保費需要動用<span class="hl">積蓄</span>，<br>${tip ? "遇上大病會翻側" : "但現金可以承受大病"}`
      : tip ? `${r.load === "ok" && r.premium > 0 ? "保費適中，<br>但" : ""}遇上大病會<span class="hl">翻側</span>`
      : r.load === "ok" ? `目前保持<span class="hl">平衡</span>`
      : `現金可以<span class="hl">承受</span>一次大病`;
    const sea = $("#r-sea");
    sea.style.setProperty("--tilt", tip ? "-20deg" : heavy ? "-8deg" : "0deg");
    sea.dataset.pile = heavy ? 4 : r.premium > 0 ? 2 : state.premium === 0 ? 0 : 1;

    // 保費上限
    $("#r-load").classList.toggle("bad", heavy);
    $("#r-cap").textContent = r.load === "drain" ? "沒有餘額" : money(r.cap);
    const meter = $("#r-meter");
    meter.hidden = r.load === "drain" || r.load === "unknown";
    if (!meter.hidden) {
      const max = Math.max(r.cap, r.premium) * 1.1;
      meter.firstElementChild.style.width = (r.premium / max) * 100 + "%";
      meter.lastElementChild.style.left = (r.cap / max) * 100 + "%";
    }
    const basis = work && r.cap < r.surplus ? "以每月收入的 10% 計算。" : "以收入減去必要開支後的餘額計算。";
    const nowPay = opt.premiumTimes === 2 ? `保費增加一倍後，每月需要支付 ${money(r.premium)}` : `目前每月支付 ${money(r.premium)}`;
    $("#r-cap-p").textContent =
      r.load === "drain"
        ? (r.premium > 0
          ? `扣除必要開支後，每月已沒有餘額，${money(r.premium)} 保費需要動用積蓄支付。請先檢查積蓄可以支持多久。`
          : "扣除必要開支後，每月已沒有餘額。日後的保費需要動用積蓄支付，投保前請先檢查積蓄可以支持多久。")
      : r.load === "unknown" ? `${basis}查證實際保費後，即可比較有沒有超重。`
      : r.load === "over" ? `${nowPay}，超出上限 ${money(r.over)}。${basis}`
      : r.over === 0 ? `${nowPay}，剛好到達上限。${basis}`
      : `${nowPay}，未有超出上限。${basis}上限只供檢查，無須用盡。`;

    // 現金流壓力
    $("#r-press").hidden = !(r.premium > 0);
    $("#r-months").textContent = monthsOf(r.pressure);
    $("#r-cal").innerHTML = Array.from({ length: 12 }, (_, i) =>
      `<i style="--f:${Math.round(Math.min(1, Math.max(0, r.pressure - i)) * 100)}%"></i>`).join("");
    $("#r-press-p").textContent = `全年保費 ${money(r.premium * 12)}，每月必要開支 ${money(state.spend)}。`
      + (r.load === "over" ? `如保費維持在上限，相當於 ${monthsOf((r.cap * 12) / state.spend)}生活費。` : "");

    // 傾斜測試
    const unknownBits = [state.premium, state.deductible].includes("unknown") || limitUnknown || !insured;
    const ciUnknown = state.ci === "unknown";
    $("#r-tilt").classList.toggle("bad", tip);
    $("#r-tilt-n").textContent = work ? `大病停工 ${months} 個月，現金是否足夠` : "患上大病後一年，現金是否足夠";
    $("#r-gap").textContent = tip
      ? `${ciUnknown ? "暫時" : unknownBits ? "最少" : ""}尚欠 ${wan(r.gap)}`
      : unknownBits ? "暫時足夠" : "足夠";
    const signed = (n) => (n > 0 ? "+" : "") + money(n);
    const rows = [
      ["即時可用現金", money(state.cash)],
      ["危疾賠償", ciUnknown ? "不知道" : signed(r.ci)],
      ["醫保自付費用" + (opt.people === 2 && r.deductible ? "（二人）" : ""), state.deductible === "unknown" ? "不知道" : !insured ? "沒有醫保" : signed(-r.deductible)],
      ...(limitUnknown ? [["超出賠償上限", "不知道"]] : r.excess > 0 ? [["超出賠償上限" + (opt.people === 2 ? "（二人）" : ""), signed(-r.excess)]] : []),
      [work ? `${months} 個月開支及保費` : "12 個月收入減去開支及保費", signed(r.flow)],
    ];
    $("#r-sum").innerHTML =
      rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("") +
      `<div class="t"><dt>大病後剩餘</dt><dd>${money(r.remain)}</dd></div>` +
      `<div><dt>生活底線（${opt.floorMonths} 個月開支）</dt><dd>${money(r.floor)}</dd></div>`;
    const cover = work
      ? "儲備期間，可以考慮以危疾保障填補缺口。"
      : "可以考慮增加備用現金、調低自付費用，或檢查現有危疾保障。";
    const dunno = [state.premium, state.deductible, state.ci].includes("unknown") || limitUnknown ? "部分項目仍未知道，查證後結果可能改變。" : "";
    const caseBtn = $(`[data-opt="bill"] [data-v="${opt.bill}"]`);
    const isDrug = /標靶|免疫/.test(caseBtn.dataset.name);
    $("#r-case").hidden = !insured;
    $("#r-case").textContent = `測試個案　${caseBtn.dataset.name}，約 ${wan(opt.bill)}`;
    const capNote = r.excess > 0 ? `${wan(opt.bill)}的帳單會超出醫保賠償上限，${opt.people === 2 ? "二人合共" : ""}需要自己支付 ${wan(r.excess)}。` : "";
    $("#r-gap-p").textContent = capNote + (!tip
      ? `剩餘現金高於生活底線 ${wan(r.remain - r.floor)}，可以承受這次測試。` + dunno
      : r.saveMonths
        ? `按照目前每月淨剩 ${money(r.net)}${state.premium === "unknown" ? "（未有扣除保費）" : " "}儲蓄，需要${span(r.saveMonths)}才能補足。${cover}${dunno}`
        : `支付保費及開支後，每月已沒有餘額，難以單靠儲蓄補足。${work ? "可以先減輕保費，再考慮以危疾保障填補缺口。" : cover}${dunno}`);

    // 尚待查證
    const todo = [];
    if (state.premium === "unknown") todo.push("每月合共支付多少保費");
    if (state.deductible === "unknown") todo.push("醫保需要自己支付多少，公司醫保又可以承擔多少");
    if (limitUnknown) todo.push(`醫保的總賠償上限，能否支付 ${wan(opt.bill)}的帳單`);
    if (insured && isDrug) todo.push("標靶藥及免疫治療有沒有分項上限。自願醫保標準計劃每年最多賠償 $80,000");
    if (!insured) todo.push("沒有醫保，入住私家醫院需要預備多少現金");
    if (ciUnknown) todo.push("危疾保單可以賠償多少，包括哪些疾病");
    const unknownCount = todo.length - (insured && isDrug ? 1 : 0);
    const hasPolicy = state.premium !== 0;
    if (hasPolicy) todo.push("保單的賠償上限、不保事項及日後保費升幅。本網頁未能查看保單條款");
    $("#r-todo").hidden = !todo.length;
    $("#r-todo-list").innerHTML = todo.map((t) => `<li>${t}</li>`).join("");

    // 私訊
    $("#r-ask").textContent =
      !hasPolicy ? "想了解應該優先考慮哪一種保障？"
      : heavy ? "想了解哪份保單可以調整，又不會留下保障缺口？"
      : drain ? "想了解積蓄可以支持保費多久？"
      : tip ? `想了解如何以較低成本填補 ${wan(r.gap)}？`
      : r.excess > 0 ? "想了解如何提高賠償上限，又不會大幅增加保費？"
      : unknownCount ? "想查證保單實際賠償多少？"
      : "想了解十年後保費上升，是否仍然平衡？";
    const lines = [
      "您好，我完成了「保單平衡測試」。",
      `身份　${work ? "在職" : "退休"}`,
      r.load === "drain" ? `每月保費　${r.premium ? money(r.premium) + "，需要動用積蓄" : "沒有"}`
        : r.load === "unknown" ? `每月保費　不知道（上限 ${money(r.cap)}）`
        : `每月保費　${money(r.premium)}（上限 ${money(r.cap)}）`,
      `大病測試　${$("#r-gap").textContent}`,
    ];
    if (r.premium > 0) lines.splice(3, 0, `現金流壓力　全年保費相當於 ${monthsOf(r.pressure)}生活費`);
    if (r.excess > 0) lines.push(`醫保賠償　${$(`[data-opt="bill"] [data-v="${opt.bill}"]`).dataset.name} ${wan(opt.bill)}，會超出上限`);
    if (opt.people === 2) lines.push("假設　夫婦二人同年住院");
    if (opt.premiumTimes === 2) lines.push("假設　保費增加一倍");
    if (unknownCount) lines.push(`尚待查證　${unknownCount} 項`);
    lines.push(hasPolicy ? "想請您查看我的保障一覽表。" : "我現在沒有保單，想了解應該優先考慮哪一種保障。");
    $("#r-photo").hidden = !hasPolicy;
    $("#r-offer").innerHTML = hasPolicy
      ? "我會免費查看一張「保障一覽表」，<br>並回覆一頁結果，無須見面。"
      : "歡迎私訊查詢，無須見面。";
    $("#r-text").textContent = lines.join("\n");
    $("#copy").textContent = "複製結果";
  }

  $("#copy").addEventListener("click", async () => {
    const pre = $("#r-text");
    let ok = false;
    try { await navigator.clipboard.writeText(pre.textContent); ok = true; }
    catch {
      const sel = getSelection(), range = document.createRange();
      range.selectNodeContents(pre); sel.removeAllRanges(); sel.addRange(range);
      ok = document.execCommand("copy");
    }
    $("#copy").textContent = ok ? "已經複製 ✓" : "請長按上方文字複製";
  });

  $("#share-wa").href = "https://wa.me/?text=" + encodeURIComponent(
    "這個「保單平衡測試」只有 7 條問題，可以計算每月保費有沒有超重，以及家庭現金能否承受一次大病。無須登記，數字不會上傳。" + SHARE_URL);
  refresh();
})();
