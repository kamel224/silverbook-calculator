(() => {
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => "$" + Math.round(n).toLocaleString("en-HK");

  // 字體放大切換（與主站一致）
  const fontbtn = $("fontbtn");
  if (localStorage.getItem("sb_bigfont") === "1") document.documentElement.classList.add("bigfont");
  fontbtn.addEventListener("click", () => {
    const on = document.documentElement.classList.toggle("bigfont");
    localStorage.setItem("sb_bigfont", on ? "1" : "0");
  });

  // $8,000 上限與 $500 獎賞試算
  const balIn = $("bal");
  const chips = document.querySelectorAll('.chips[data-for="bal"] button');

  function updateCalc() {
    let bal = parseFloat(balIn.value.replace(/[^\d.]/g, ""));
    if (!Number.isFinite(bal) || bal < 0) bal = 0;
    if (bal > 8000) bal = 8000;

    chips.forEach((b) => b.classList.toggle("sel", Number(b.dataset.v) === bal));

    const overflow = Math.max(0, bal + 2000 - 8000);
    const suggest = Math.max(1000, overflow);
    const rowLoss = $("row-loss");

    $("r-loss").textContent = fmt(overflow);
    if (overflow > 0) {
      rowLoss.className = "res-row warn";
      $("r-loss-s").textContent = "連同明年 1/1 新派 $2,000，超出 $8,000 上限將會作廢";
    } else {
      rowLoss.className = "res-row safe";
      $("r-loss-s").textContent = "未達 $8,000 上限，明年 1/1 可全數領取新 $2,000";
    }

    $("r-use").textContent = fmt(suggest);
    $("r-use-s").textContent =
      overflow > 1000
        ? "年底前用於特定基層醫療，可免作廢並順道賺取 $500 獎賞"
        : overflow > 0
          ? "年底前用於特定基層醫療，既免作廢又穩袋 $500 獎賞"
          : "年底前累計用滿 $1,000 於特定基層醫療即可賺取 $500 獎賞";
  }

  chips.forEach((btn) => {
    btn.addEventListener("click", () => {
      balIn.value = btn.dataset.v;
      updateCalc();
    });
  });
  balIn.addEventListener("input", updateCalc);
  updateCalc();

  // 一鍵複製診所提問句
  const copyBtn = $("copy-btn");
  const askTxt = $("ask-txt").textContent.replace(/^「|」$/g, "");
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(askTxt);
      copyBtn.textContent = "已複製，付款前可直接讀出 ✓";
      copyBtn.classList.add("done");
      setTimeout(() => {
        copyBtn.textContent = "一鍵複製提問句";
        copyBtn.classList.remove("done");
      }, 2500);
    } catch {
      copyBtn.textContent = "請長按上方文字複製";
    }
  });

  // WhatsApp 轉發給家人
  const url = "https://kamel224.github.io/silverbook-calculator/voucher/";
  const msg = "這份《長者醫療券 $500 獎賞懶人包》很實用，12 月 31 日前用滿 $1,000 指定服務會自動派 $500，還可以檢查 $8,000 上限會否爆頂作廢：" + url;
  $("share-wa").href = "https://wa.me/?text=" + encodeURIComponent(msg);
})();
