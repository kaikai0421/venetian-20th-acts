(function() {
  const STORAGE_KEY = "venetian_20th_acts_review_v1";

  let state = { reviewer: "", items: {} };
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state.reviewer = parsed.reviewer || "";
        state.items = parsed.items || {};
      }
    }
  } catch (e) {}

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    updateCounts();
  }

  function getItemState(id) {
    return state.items[id] || { status: "", note: "" };
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__toastT);
    window.__toastT = setTimeout(() => el.classList.remove("show"), 2600);
  }

  const allPlates = [];
  for (const blk of window.LOOKBOOK_DATA.pages) {
    if (blk.type === "group") {
      for (const pl of blk.plates) allPlates.push(pl);
    }
  }

  const root = document.getElementById("appRoot");
  const reviewerInput = document.getElementById("reviewerName");
  reviewerInput.value = state.reviewer;
  reviewerInput.addEventListener("input", () => {
    state.reviewer = reviewerInput.value.trim();
    saveState();
  });

  function escHtml(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[m]);
  }

  const frag = document.createDocumentFragment();
  for (const blk of window.LOOKBOOK_DATA.pages) {
    if (blk.type === "divider") {
      const div = document.createElement("section");
      div.className = "chapter-div";
      div.id = "part-" + blk.part;
      div.dataset.part = blk.part;
      if (blk.bg) div.style.backgroundImage = "url('" + blk.bg + "')";
      div.innerHTML =
        '<div class="cd-num">ACT ' + escHtml(blk.part) + ' / 08</div>' +
        '<h2 class="cd-en">' + escHtml(blk.en) + '</h2>' +
        '<div class="cd-cn">' + escHtml(blk.cn) + '</div>' +
        '<div class="cd-rule"></div>' +
        '<p class="cd-desc-en">' + escHtml(blk.descEn) + '</p>' +
        '<p class="cd-desc-cn">' + escHtml(blk.descCn) + '</p>';
      frag.appendChild(div);
    } else if (blk.type === "group") {
      const sec = document.createElement("section");
      sec.className = "group-sec" + (blk.dark ? " dark" : "");
      sec.dataset.part = blk.part;
      let htmlStr =
        '<div class="grp-eyebrow">' + escHtml(blk.eyebrow) + '</div>' +
        '<h3 class="grp-en">' + escHtml(blk.titleEn) + '</h3>' +
        '<div class="grp-cn">' + escHtml(blk.titleCn) + '</div>';
      for (const pl of blk.plates) {
        const st = getItemState(pl.id);
        const pillTxt = st.status === "approved" ? "✓ Approved · 认可" : (st.status === "rejected" ? "✗ Revise · 调整" : "");
        htmlStr +=
          '<article class="plate-card" data-id="' + pl.id + '" data-num="' + pl.num + '" data-part="' + pl.part + '" data-ref="' + (pl.referenceOnly ? '1' : '0') + '" data-status="' + st.status + '">' +
            '<div class="plate-media-wrap" data-zoom-id="' + pl.id + '">' +
              '<img class="plate-img ' + (pl.contain ? 'contain' : '') + '"' + (pl.bg ? ' style="background:' + pl.bg + ';"' : '') + ' src="' + pl.img + '" loading="lazy" alt="' + escHtml(pl.capEn) + '" />' +
              '<span class="status-pill">' + pillTxt + '</span>' +
              '<span class="zoom-hint">原图放大</span>' +
            '</div>' +
            '<div class="plate-meta">' +
              (pl.aiFace ? '<div class="ai-face-badge">AI-Generated Face · AI 生成面部</div>' : '') +
              '<div class="pm-top">' +
                '<div class="pm-en">' + escHtml(pl.capEn) + '</div>' +
                '<div class="pm-idx">#' + String(pl.num).padStart(2, '0') + '</div>' +
              '</div>' +
              '<div class="pm-cn">' + escHtml(pl.capCn) + '</div>' +
              (pl.noteEn ? '<div class="pm-note">' + escHtml(pl.noteEn) + '<br/>' + escHtml(pl.noteCn) + '</div>' : '') +
            '</div>' +
            (pl.referenceOnly ? '' : (
            '<div class="review-controls">' +
              '<div class="btn-row">' +
                '<button type="button" class="act-btn btn-approve ' + (st.status === 'approved' ? 'on' : '') + '" data-act="approved" data-id="' + pl.id + '"><span>✓</span><span>Approve · 认可</span></button>' +
                '<button type="button" class="act-btn btn-reject ' + (st.status === 'rejected' ? 'on' : '') + '" data-act="rejected" data-id="' + pl.id + '"><span>✗</span><span>Revise · 调整</span></button>' +
              '</div>' +
              '<textarea class="remark-input ' + (st.note ? 'has-text' : '') + '" data-note-id="' + pl.id + '" rows="1" placeholder="Remarks · 请填写您的修改建议或备注">' + escHtml(st.note) + '</textarea>' +
            '</div>')) +
          '</article>';
      }
      sec.innerHTML = htmlStr;
      frag.appendChild(sec);
    }
  }
  root.appendChild(frag);

  function autoResize(ta) {
    if (!ta.value) {
      ta.style.height = "44px";
      return;
    }
    ta.style.height = "44px";
    ta.style.height = Math.min(180, Math.max(44, ta.scrollHeight + 2)) + "px";
  }
  document.querySelectorAll(".remark-input").forEach(ta => {
    if (ta.value) autoResize(ta);
    let composing = false;
    ta.addEventListener("compositionstart", () => { composing = true; });
    ta.addEventListener("compositionend", () => {
      composing = false;
      autoResize(ta);
      const id = ta.dataset.noteId;
      const cur = getItemState(id);
      state.items[id] = { status: cur.status, note: ta.value };
      ta.classList.toggle("has-text", ta.value.trim().length > 0);
      saveState();
    });
    ta.addEventListener("input", () => {
      const id = ta.dataset.noteId;
      const cur = getItemState(id);
      const val = ta.value;
      state.items[id] = { status: cur.status, note: val };
      ta.classList.toggle("has-text", val.trim().length > 0);
      saveState();
      if (!composing) autoResize(ta);
    });
  });

  root.addEventListener("click", (e) => {
    const btn = e.target.closest(".act-btn");
    if (btn) {
      const id = btn.dataset.id;
      const act = btn.dataset.act;
      const cur = getItemState(id);
      const nextStatus = cur.status === act ? "" : act;
      state.items[id] = { status: nextStatus, note: cur.note };
      const card = btn.closest(".plate-card");
      card.dataset.status = nextStatus;
      card.querySelector(".btn-approve").classList.toggle("on", nextStatus === "approved");
      card.querySelector(".btn-reject").classList.toggle("on", nextStatus === "rejected");
      const pill = card.querySelector(".status-pill");
      pill.textContent = nextStatus === "approved" ? "✓ Approved · 认可" : (nextStatus === "rejected" ? "✗ Revise · 调整" : "");
      saveState();
      applyFilter(currentFilter);
      return;
    }
    const wrap = e.target.closest(".plate-media-wrap");
    if (wrap) {
      const pl = allPlates.find(x => x.id === wrap.dataset.zoomId);
      if (pl) openLightbox(pl);
    }
  });

  // === FULL ORIGINAL-SIZE LIGHTBOX (Default 1:1 Original Pixels + Fit Screen Toggle!) ===
  const lb = document.getElementById("lightbox");
  const lbVp = document.getElementById("lbViewport");
  const lbImg = document.getElementById("lbImg");
  const lbToggle = document.getElementById("lbToggleOrig");
  let origMode = true;

  function applyLbMode() {
    lbVp.classList.toggle("mode-orig", origMode);
    lbToggle.classList.toggle("active", origMode);
    lbToggle.textContent = origMode ? "1:1 原图（切适应屏）" : "适应屏（切 1:1 原图）";
  }

  function openLightbox(pl) {
    origMode = true;
    applyLbMode();
    const resStr = pl.origW && pl.origH ? (pl.origW + " × " + pl.origH + " px") : "Original HD";
    document.getElementById("lbInfo").textContent = "#" + String(pl.num).padStart(2, '0') + " · " + resStr + "（可自由拖动浏览原图）";
    document.getElementById("lbCap").innerHTML = "<strong>" + escHtml(pl.capEn) + "</strong><br/>" + escHtml(pl.capCn);
    lbImg.style.opacity = "0.5";
    lbImg.onload = () => {
      lbImg.style.opacity = "1";
      // Center scroll position nicely when opening at 1:1 original size!
      if (origMode) {
        lbVp.scrollLeft = Math.max(0, (lbImg.naturalWidth - lbVp.clientWidth) / 2);
        lbVp.scrollTop = Math.max(0, (lbImg.naturalHeight - lbVp.clientHeight) / 2);
      }
    };
    lbImg.src = pl.fullImg || pl.img;
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lb.classList.remove("open");
    document.body.style.overflow = "";
  }
  lbToggle.addEventListener("click", () => {
    origMode = !origMode;
    applyLbMode();
    if (origMode) {
      lbVp.scrollLeft = Math.max(0, (lbImg.naturalWidth - lbVp.clientWidth) / 2);
      lbVp.scrollTop = Math.max(0, (lbImg.naturalHeight - lbVp.clientHeight) / 2);
    }
  });
  document.getElementById("lbClose").addEventListener("click", closeLightbox);
  lbVp.addEventListener("click", (e) => { if (e.target === lbVp) closeLightbox(); });

  // === SUBTLE SCROLL READING PROGRESS TRACKER & SAFE HORIZONTAL NAV SYNC ===
  const siteHeader = document.querySelector(".site-header");
  const navStrip = document.getElementById("chapterNav");
  const progressFill = document.getElementById("progressFill");
  const readPos = document.getElementById("readPos");
  const totalCount = allPlates.length;
  const navChips = Array.from(document.querySelectorAll(".nav-chip"));
  const cardEls = Array.from(document.querySelectorAll(".plate-card"));
  const divEls = Array.from(document.querySelectorAll(".chapter-div"));

  function centerChipHorizontally(chip) {
    if (!navStrip || !chip) return;
    // Scroll ONLY the horizontal navStrip itself — NEVER call scrollIntoView() which resets window.scrollY on iOS/WeChat!
    const targetLeft = chip.offsetLeft - (navStrip.clientWidth - chip.offsetWidth) / 2;
    navStrip.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
  }

  // Click any Act I–VIII chip -> exact smooth jump right below the fixed header
  navChips.forEach(chip => {
    chip.addEventListener("click", (e) => {
      e.preventDefault();
      const targetId = chip.getAttribute("href").slice(1);
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;
      // If currently filtered so some sections are hidden, switch back to All when user explicitly clicks an Act tab
      if (currentFilter !== "all") applyFilter("all");
      const headerH = siteHeader ? siteHeader.getBoundingClientRect().height : 96;
      const top = window.scrollY + targetEl.getBoundingClientRect().top - headerH - 4;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      navChips.forEach(c => c.classList.toggle("active", c === chip));
      centerChipHorizontally(chip);
    });
  });

  let lastActivePart = "01";
  let rafPending = false;
  function updateScrollProgress() {
    rafPending = false;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
    progressFill.style.width = pct.toFixed(1) + "%";

    const headerH = siteHeader ? siteHeader.getBoundingClientRect().height : 96;
    const anchorY = headerH + 60;

    // Determine active Act from visible chapter dividers first, then cards
    let curPart = "01";
    for (let i = 0; i < divEls.length; i++) {
      if (divEls[i].getBoundingClientRect().top <= anchorY) {
        curPart = divEls[i].dataset.part || curPart;
      } else {
        break;
      }
    }
    let curNum = 1;
    for (let i = 0; i < cardEls.length; i++) {
      const el = cardEls[i];
      if (el.classList.contains("hidden-by-filter")) continue;
      if (el.getBoundingClientRect().top <= window.innerHeight * 0.4) {
        curNum = Number(el.dataset.num) || curNum;
      } else {
        break;
      }
    }
    readPos.textContent = String(curNum).padStart(2, "0") + " / " + totalCount;
    if (curPart !== lastActivePart) {
      lastActivePart = curPart;
      navChips.forEach(c => {
        const on = c.dataset.part === curPart;
        c.classList.toggle("active", on);
        if (on) centerChipHorizontally(c);
      });
    }
  }
  window.addEventListener("scroll", () => {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(updateScrollProgress);
    }
  }, { passive: true });
  updateScrollProgress();

  // === FILTER & COUNTS ===
  let currentFilter = "all";
  function updateCounts() {
    let ok = 0, no = 0, cm = 0, pd = 0;
    for (const pl of allPlates) {
      if (pl.referenceOnly) continue;
      const st = getItemState(pl.id);
      if (st.status === "approved") ok++;
      else if (st.status === "rejected") no++;
      else pd++;
      if ((st.note || "").trim()) cm++;
    }
    document.getElementById("statOk").textContent = ok;
    document.getElementById("statNo").textContent = no;
    document.getElementById("statCm").textContent = cm;
    document.getElementById("cntAll").textContent = allPlates.length;
    document.getElementById("cntOkF").textContent = ok;
    document.getElementById("cntNoF").textContent = no;
    document.getElementById("cntCmF").textContent = cm;
    document.getElementById("cntPdF").textContent = pd;
  }

  function applyFilter(flt) {
    currentFilter = flt;
    document.querySelectorAll(".flt-btn").forEach(b => b.classList.toggle("active", b.dataset.filter === flt));
    document.querySelectorAll(".plate-card").forEach(card => {
      const isRef = card.dataset.ref === "1";
      const st = getItemState(card.dataset.id);
      let show = true;
      if (flt === "approved") show = !isRef && st.status === "approved";
      else if (flt === "rejected") show = !isRef && st.status === "rejected";
      else if (flt === "commented") show = !isRef && (st.note || "").trim().length > 0;
      else if (flt === "pending") show = !isRef && !st.status && !(st.note || "").trim();
      card.classList.toggle("hidden-by-filter", !show);
    });
    document.querySelectorAll(".group-sec").forEach(sec => {
      sec.style.display = sec.querySelector(".plate-card:not(.hidden-by-filter)") ? "" : "none";
    });
    updateScrollProgress();
  }
  document.getElementById("filterBar").addEventListener("click", (e) => {
    const b = e.target.closest(".flt-btn");
    if (b) applyFilter(b.dataset.filter);
  });
  updateCounts();

  // === PLAN B: ULTRA-FAST ZERO-CDN PDF 1.4 ENGINE (DIRECT JPEG PASSTHROUGH + VECTOR CARDS + TINY TEXT STRIPS) ===
  // 1) In-memory JPEG byte cache + idle background warm-up while client browses
  const jpegByteCache = new Map();

  function parseJpegDims(bytes) {
    // Fast SOF0/SOF1/SOF2 header scanner (returns {w, h} in microseconds without Image decode!)
    let i = 2;
    const len = bytes.length;
    while (i + 9 < len) {
      if (bytes[i] !== 0xFF) { i++; continue; }
      while (i < len && bytes[i] === 0xFF) i++;
      if (i >= len) break;
      const marker = bytes[i++];
      if (marker === 0xD9 || marker === 0xDA) break;
      if (marker === 0x01 || (marker >= 0xD0 && marker <= 0xD8)) continue;
      if (i + 1 >= len) break;
      const segLen = (bytes[i] << 8) | bytes[i + 1];
      if (marker === 0xC0 || marker === 0xC1 || marker === 0xC2 || marker === 0xC3) {
        const h = (bytes[i + 3] << 8) | bytes[i + 4];
        const w = (bytes[i + 5] << 8) | bytes[i + 6];
        return { w, h };
      }
      i += segLen;
    }
    return { w: 1100, h: 619 };
  }

  async function fetchJpegPassthrough(url) {
    if (jpegByteCache.has(url)) return jpegByteCache.get(url);
    try {
      const resp = await fetch(url, { cache: "force-cache" });
      if (!resp.ok) return null;
      const buf = await resp.arrayBuffer();
      const bytes = new Uint8Array(buf);
      if (bytes.length < 16 || bytes[0] !== 0xFF || bytes[1] !== 0xD8) return null;
      const dims = parseJpegDims(bytes);
      const entry = { bytes, w: dims.w, h: dims.h };
      jpegByteCache.set(url, entry);
      return entry;
    } catch (e) {
      return null;
    }
  }

  async function prefetchAllJpegs(urls, concurrency, onProgress) {
    let idx = 0, done = 0;
    const total = urls.length;
    async function worker() {
      while (idx < total) {
        const u = urls[idx++];
        await fetchJpegPassthrough(u);
        done++;
        if (onProgress) onProgress(done, total);
      }
    }
    const workers = [];
    for (let k = 0; k < Math.min(concurrency, total); k++) workers.push(worker());
    await Promise.all(workers);
  }

  // Gentle background warm-up (starts 4s after page load, 2 low-priority workers so scrolling stays 100% silky!)
  setTimeout(() => {
    const urls = allPlates.map(p => p.img);
    let bi = 0;
    async function bgTick() {
      if (exporting || bi >= urls.length) return;
      const u = urls[bi++];
      if (!jpegByteCache.has(u)) await fetchJpegPassthrough(u);
      setTimeout(bgTick, 220);
    }
    bgTick();
  }, 4000);

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapText(ctx, text, maxW) {
    const safeMaxW = Math.max(200, Number(maxW) || 900);
    const out = [];
    const paras = String(text || "").replace(/\r\n?/g, "\n").split("\n");
    for (const para of paras) {
      if (!para) { out.push(""); continue; }
      let line = "";
      for (const ch of Array.from(para)) {
        const test = line + ch;
        if (ctx.measureText(test).width > safeMaxW && line.length > 0) {
          out.push(line);
          line = ch;
        } else {
          line = test;
        }
      }
      if (line) out.push(line);
    }
    return out;
  }

  async function canvasToJpegBytes(canvas, quality) {
    const blob = await new Promise(res => canvas.toBlob(res, "image/jpeg", quality || 0.86));
    const buf = await blob.arrayBuffer();
    return { bytes: new Uint8Array(buf), w: canvas.width, h: canvas.height };
  }

  function hexToPdfRgb(hex) {
    const h = String(hex || "#EAE7E0").replace("#", "");
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    return r.toFixed(3) + " " + g.toFixed(3) + " " + b.toFixed(3);
  }

  // Multi-XObject PDF 1.4 Writer: supports reusable header XObject + direct JPEG photo XObjects + crisp vector cards!
  function buildCompositePdf(pageSpecs, sharedImgs, pwPt, phPt) {
    const enc = new TextEncoder();
    const chunks = [];
    let offset = 0;
    const offsets = [0];
    let nextObjId = 1;

    function allocId() { return nextObjId++; }
    function pushStr(s) { const b = enc.encode(s); chunks.push(b); offset += b.length; }
    function pushBytes(b) { chunks.push(b); offset += b.length; }
    function beginObj(num) { offsets[num] = offset; pushStr(num + " 0 obj\n"); }

    pushStr("%PDF-1.4\n");
    chunks.push(new Uint8Array([37, 255, 255, 255, 255, 10]));
    offset += 6;

    const catalogId = allocId(); // 1
    const pagesId = allocId();   // 2

    // Pre-allocate shared XObject IDs (e.g. reusable detail page header)
    const sharedIds = {};
    for (const key of Object.keys(sharedImgs)) {
      sharedIds[key] = allocId();
    }

    // Pre-allocate page IDs & per-page resource/content IDs
    const pageObjIds = [];
    const pagePlan = [];
    for (const spec of pageSpecs) {
      const localImgIds = {};
      for (const k of Object.keys(spec.images)) {
        localImgIds[k] = allocId();
      }
      const contId = allocId();
      const pageId = allocId();
      pageObjIds.push(pageId);
      pagePlan.push({ spec, localImgIds, contId, pageId });
    }

    beginObj(catalogId);
    pushStr("<< /Type /Catalog /Pages " + pagesId + " 0 R >>\nendobj\n");

    beginObj(pagesId);
    pushStr("<< /Type /Pages /Kids [ " + pageObjIds.map(id => id + " 0 R").join(" ") + " ] /Count " + pageObjIds.length + " >>\nendobj\n");

    function writeJpegObj(objId, jpg) {
      beginObj(objId);
      pushStr("<< /Type /XObject /Subtype /Image /Width " + jpg.w + " /Height " + jpg.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpg.bytes.length + " >>\nstream\n");
      pushBytes(jpg.bytes);
      pushStr("\nendstream\nendobj\n");
    }

    for (const key of Object.keys(sharedImgs)) {
      writeJpegObj(sharedIds[key], sharedImgs[key]);
    }

    for (const item of pagePlan) {
      const { spec, localImgIds, contId, pageId } = item;
      const xobjEntries = [];
      for (const k of Object.keys(spec.sharedKeys || {})) {
        const refName = spec.sharedKeys[k];
        xobjEntries.push("/" + k + " " + sharedIds[refName] + " 0 R");
      }
      for (const k of Object.keys(spec.images)) {
        writeJpegObj(localImgIds[k], spec.images[k]);
        xobjEntries.push("/" + k + " " + localImgIds[k] + " 0 R");
      }

      const cmdBytes = enc.encode(spec.commands);
      beginObj(contId);
      pushStr("<< /Length " + cmdBytes.length + " >>\nstream\n");
      pushBytes(cmdBytes);
      pushStr("\nendstream\nendobj\n");

      beginObj(pageId);
      pushStr("<< /Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 " + pwPt + " " + phPt + "] /Resources << /XObject << " + xobjEntries.join(" ") + " >> >> /Contents " + contId + " 0 R >>\nendobj\n");
    }

    const xrefPos = offset;
    const totalObjs = nextObjId - 1;
    pushStr("xref\n0 " + (totalObjs + 1) + "\n0000000000 65535 f \n");
    for (let id = 1; id <= totalObjs; id++) {
      pushStr(String(offsets[id]).padStart(10, "0") + " 00000 n \n");
    }
    pushStr("trailer\n<< /Size " + (totalObjs + 1) + " /Root " + catalogId + " 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF");
    return new Blob(chunks, { type: "application/pdf" });
  }

  let exporting = false;
  async function exportAllPdfDirect() {
    if (exporting) return;
    exporting = true;
    const t0 = performance.now();

    const overlay = document.getElementById("expOverlay");
    const msgEl = document.getElementById("expMsg");
    const barEl = document.getElementById("expBarIn");
    const wxEl  = document.getElementById("expWxTip");
    const doneBtn = document.getElementById("expDoneBtn");

    overlay.classList.add("open");
    wxEl.style.display = "none";
    doneBtn.style.display = "none";
    barEl.style.width = "4%";
    msgEl.textContent = "Fetching plates in parallel... 正在极速并行读取 " + allPlates.length + " 张原图...";

    try {
      const PW = 595.28, PH = 841.89; // A4 Portrait in PDF points
      const dtStr = new Date().toLocaleString("zh-CN");
      const logoImgPromise = loadImage("assets/bluefocus_logo.png");

      // Step 1: Parallel fetch raw JPEG bytes for all plates (12 concurrent workers — zero re-decode!)
      const urls = allPlates.map(p => p.img);
      await prefetchAllJpegs(urls, 12, (done, total) => {
        const pct = Math.round(4 + (done / total) * 44);
        barEl.style.width = pct + "%";
        msgEl.textContent = "Fetching " + done + " / " + total + " ... 极速读取原图（" + pct + "%）";
      });
      const logoImg = await logoImgPromise;

      const markedPlates = [];
      let okCnt = 0, noCnt = 0, noteCnt = 0;
      for (const pl of allPlates) {
        if (pl.referenceOnly) continue;
        const st = getItemState(pl.id);
        if (st.status === "approved") okCnt++;
        if (st.status === "rejected") noCnt++;
        if ((st.note || "").trim()) noteCnt++;
        if (st.status || (st.note || "").trim()) markedPlates.push(pl);
      }

      const pageSpecs = [];
      const sharedImgs = {};

      // Reusable tiny header strip (drawn ONCE for all 53 detail pages!)
      {
        const hcv = document.createElement("canvas");
        hcv.width = 1120; hcv.height = 66;
        const hctx = hcv.getContext("2d");
        hctx.fillStyle = "#FFFFFF"; hctx.fillRect(0, 0, 1120, 66);
        hctx.fillStyle = "#E6E1D6"; hctx.fillRect(0, 64, 1120, 2);
        hctx.fillStyle = "#1E8C8D"; hctx.font = "700 18px Georgia, PingFang SC, serif";
        hctx.fillText("COMPLETE VISUAL ASSET REVIEW · 全册资产审阅详情", 48, 41);
        if (logoImg) {
          const lh = 24, lw = logoImg.width * (lh / logoImg.height);
          hctx.drawImage(logoImg, 1120 - 48 - lw, 21, lw, lh);
        }
        sharedImgs["HDR"] = await canvasToJpegBytes(hcv, 0.88);
      }

      // Page 1: Executive Feedback Summary Cover (1 single canvas)
      {
        const CW = 1120, CH = 1584;
        const cv = document.createElement("canvas");
        cv.width = CW; cv.height = CH;
        const ctx = cv.getContext("2d");

        ctx.fillStyle = "#FAF9F6"; ctx.fillRect(0, 0, CW, CH);
        const grad = ctx.createLinearGradient(0, 0, CW, 360);
        grad.addColorStop(0, "#1E8C8D"); grad.addColorStop(0.6, "#3FA6A9"); grad.addColorStop(1, "#72C3CA");
        ctx.fillStyle = grad; ctx.fillRect(0, 0, CW, 350);

        ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0, 0, CW, 68);
        ctx.fillStyle = "#6B747D"; ctx.font = "600 18px Helvetica Neue, Arial, sans-serif";
        ctx.fillText("CLIENT ASSET REVIEW FEEDBACK REPORT", 50, 42);
        if (logoImg) {
          const lh = 26, lw = logoImg.width * (lh / logoImg.height);
          ctx.drawImage(logoImg, CW - 50 - lw, 21, lw, lh);
        }

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 50px Georgia, Didot, serif"; ctx.fillText("THE VENETIAN MACAO", 50, 160);
        ctx.font = "italic 28px Georgia, Didot, serif"; ctx.fillText("20th Anniversary · Visual Asset Feedback", 50, 206);
        ctx.font = "500 23px PingFang SC, Hiragino Sans GB, sans-serif"; ctx.fillText("澳门威尼斯人二十周年短片 · 完整视觉资产审阅反馈单", 50, 256);
        ctx.font = "400 19px PingFang SC, Helvetica Neue, sans-serif"; ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.fillText("Reviewer 审阅人：" + (state.reviewer || "Client / 客户") + "     ｜     Date 日期：" + dtStr, 50, 308);

        const kpis = [
          { label: "APPROVED · 认可 (✓)", val: String(okCnt), col: "#16794F", bg: "#E8F6EF" },
          { label: "REVISE · 调整 (✗)",   val: String(noCnt), col: "#B9382C", bg: "#FCECEB" },
          { label: "REMARKS · 备注数",     val: String(noteCnt), col: "#9A752F", bg: "#F6EFE0" },
          { label: "TOTAL · 全册收录",     val: String(allPlates.length), col: "#1E8C8D", bg: "#E9F5F5" }
        ];
        const cardW = (CW - 100 - 42) / 4;
        kpis.forEach((k, idx) => {
          const x = 50 + idx * (cardW + 14), y = 390;
          ctx.fillStyle = k.bg; ctx.fillRect(x, y, cardW, 118);
          ctx.fillStyle = k.col; ctx.fillRect(x, y, 5, 118);
          ctx.font = "700 40px Georgia, serif"; ctx.fillText(k.val, x + 20, y + 58);
          ctx.font = "600 16px PingFang SC, Helvetica Neue, sans-serif"; ctx.fillText(k.label, x + 20, y + 94);
        });

        ctx.fillStyle = "#181A1E"; ctx.font = "700 23px Georgia, PingFang SC, sans-serif";
        ctx.fillText("HIGHLIGHTED FEEDBACK · 已标记与备注汇总", 50, 570);
        ctx.fillStyle = "#DFDAD0"; ctx.fillRect(50, 586, CW - 100, 2);

        let ly = 626;
        if (markedPlates.length === 0) {
          ctx.fillStyle = "#7D838E"; ctx.font = "400 19px PingFang SC, sans-serif";
          ctx.fillText("本次审阅未单独标注认可/调整或文字备注，以下附全册 " + allPlates.length + " 张完整图鉴。", 50, ly);
        } else {
          const maxList = Math.min(markedPlates.length, 20);
          for (let i = 0; i < maxList; i++) {
            const pl = markedPlates[i];
            const st = getItemState(pl.id);
            const badge = st.status === "approved" ? "✓ 认可" : (st.status === "rejected" ? "✗ 调整" : "✎ 备注");
            const bCol = st.status === "approved" ? "#16794F" : (st.status === "rejected" ? "#B9382C" : "#9A752F");
            ctx.fillStyle = bCol; ctx.font = "700 18px PingFang SC, sans-serif"; ctx.fillText(badge, 50, ly);
            ctx.fillStyle = "#181A1E"; ctx.font = "600 18px PingFang SC, Helvetica Neue, sans-serif";
            ctx.fillText(("#" + String(pl.num).padStart(2,'0') + " " + (pl.capCn || pl.capEn)).slice(0, 30), 144, ly);
            if ((st.note || "").trim()) {
              ctx.fillStyle = "#626872"; ctx.font = "400 17px PingFang SC, sans-serif";
              ctx.fillText("备注：" + st.note.trim().replace(/\s+/g, " ").slice(0, 26), 600, ly);
            }
            ly += 42;
          }
          if (markedPlates.length > maxList) {
            ctx.fillStyle = "#6E747E"; ctx.font = "400 17px PingFang SC, sans-serif";
            ctx.fillText("... 其余 " + (markedPlates.length - maxList) + " 项意见详见后续全册详情页", 50, ly + 6);
          }
        }

        ctx.fillStyle = "#8C929C"; ctx.font = "400 15px Helvetica Neue, sans-serif";
        ctx.fillText("THE VENETIAN MACAO · 20TH ANNIVERSARY ASSET REVIEW", 50, CH - 34);
        ctx.fillText("01", CW - 76, CH - 34);
        const coverJpg = await canvasToJpegBytes(cv, 0.86);
        pageSpecs.push({
          images: { Im0: coverJpg },
          commands: "q\n" + PW + " 0 0 " + PH + " 0 0 cm\n/Im0 Do\nQ\n"
        });
      }

      // Reusable tiny strip canvases (only 1000x104 and 1000x120 — 15x fewer pixels than full-page canvas!)
      const titleCv = document.createElement("canvas");
      titleCv.width = 980; titleCv.height = 104;
      const tCtx = titleCv.getContext("2d");

      const noteCv = document.createElement("canvas");
      noteCv.width = 980; noteCv.height = 118;
      const nCtx = noteCv.getContext("2d");

      const footCv = document.createElement("canvas");
      footCv.width = 1040; footCv.height = 32;
      const fCtx = footCv.getContext("2d");

      // Step 2: Compose detail pages (2 plates per A4 page, direct raw JPEG passthrough for every photo!)
      const perPage = 2;
      const totalDetailPages = Math.ceil(allPlates.length / perPage);
      const cardX = 28, cardW = PW - 56; // 539.28 pt wide
      const innerX = 40, innerW = PW - 80; // 515.28 pt wide

      for (let p = 0; p < totalDetailPages; p++) {
        if (p % 4 === 0 || p === totalDetailPages - 1) {
          const pct = Math.round(48 + ((p + 1) / totalDetailPages) * 46);
          barEl.style.width = pct + "%";
          msgEl.textContent = "Assembling " + (p + 1) + " / " + totalDetailPages + " ... 正在封装高画质页面（" + pct + "%）";
          await new Promise(r => setTimeout(r, 0)); // keep UI responsive
        }

        const chunk = allPlates.slice(p * perPage, (p + 1) * perPage);
        const pageImgs = {};
        const cmds = [];

        // Warm ivory page background
        cmds.push("0.980 0.976 0.965 rg 0 0 " + PW + " " + PH + " re f");
        // Shared top header strip (height 35pt at top of page)
        cmds.push("q " + PW + " 0 0 35.1 0 " + (PH - 35.1).toFixed(2) + " cm /Hdr Do Q");

        for (let j = 0; j < chunk.length; j++) {
          const pl = chunk[j];
          const st = getItemState(pl.id);
          // Card slot in PDF bottom-up coords: card 0 near top, card 1 lower half
          const cardH = 368;
          const cardTopFromTop = 48 + j * 380;
          const cardY = PH - cardTopFromTop - cardH; // PDF y of card bottom

          // Card white fill + crisp vector status border
          const strokeRgb = (!pl.referenceOnly && st.status === "approved")
            ? "0.086 0.475 0.310"
            : ((!pl.referenceOnly && st.status === "rejected") ? "0.725 0.220 0.173" : "0.902 0.882 0.839");
          const strokeW = (!pl.referenceOnly && st.status) ? "1.8" : "0.8";
          cmds.push("1 1 1 rg " + strokeRgb + " RG " + strokeW + " w " + cardX + " " + cardY.toFixed(2) + " " + cardW.toFixed(2) + " " + cardH + " re B");

          // 1) Tiny Title + Status Badge Strip (top of card: height 54pt)
          tCtx.fillStyle = "#FFFFFF"; tCtx.fillRect(0, 0, 980, 104);
          tCtx.fillStyle = "#1E8C8D"; tCtx.font = "700 16px Georgia, PingFang SC, sans-serif";
          tCtx.fillText("#" + String(pl.num).padStart(2,'0') + "  ·  " + (pl.eyebrow || ("ACT " + pl.part)) + "  ·  " + (pl.groupCn || pl.groupEn), 4, 24);
          tCtx.fillStyle = "#181A1E"; tCtx.font = "700 22px Helvetica Neue, PingFang SC, sans-serif";
          tCtx.fillText(pl.capEn.slice(0, 56), 4, 58);
          tCtx.fillStyle = "#6B717B"; tCtx.font = "400 18px PingFang SC, sans-serif";
          tCtx.fillText((pl.capCn || "").slice(0, 48), 4, 88);

          const badgeTxt = pl.referenceOnly ? "CAST CARD · 人物参考" : (st.status === "approved" ? "✓ APPROVED · 认可" : (st.status === "rejected" ? "✗ REVISE · 调整" : "PENDING · 未标"));
          const badgeBg  = pl.referenceOnly ? "#1E8C8D" : (st.status === "approved" ? "#16794F" : (st.status === "rejected" ? "#B9382C" : "#9A9EA6"));
          tCtx.fillStyle = badgeBg; tCtx.fillRect(980 - 208, 10, 204, 42);
          tCtx.fillStyle = "#FFFFFF"; tCtx.font = "700 17px PingFang SC, Helvetica Neue, sans-serif";
          tCtx.fillText(badgeTxt, 980 - 196, 37);

          const tKey = "T" + j;
          pageImgs[tKey] = await canvasToJpegBytes(titleCv, 0.86);
          const titleY = cardY + cardH - 60;
          cmds.push("q " + innerW.toFixed(2) + " 0 0 54.6 " + innerX + " " + titleY.toFixed(2) + " cm /" + tKey + " Do Q");

          // 2) RAW JPEG PHOTO PASSTHROUGH (zero pixel redraw, exact native aspect ratio inside clean frame!)
          const boxH = 228;
          const boxY = titleY - 6 - boxH;
          const bgHex = pl.bg || (pl.contain ? "#7A787B" : "#EAE7E0");
          cmds.push(hexToPdfRgb(bgHex) + " rg " + innerX + " " + boxY.toFixed(2) + " " + innerW.toFixed(2) + " " + boxH + " re f");

          const photo = jpegByteCache.get(pl.img);
          if (photo) {
            const pKey = "P" + j;
            pageImgs[pKey] = photo;
            // Fit inside innerW x boxH cleanly (contain so nothing is ever cropped off!)
            const scale = Math.min(innerW / photo.w, boxH / photo.h);
            const dw = photo.w * scale, dh = photo.h * scale;
            const dx = innerX + (innerW - dw) / 2;
            const dy = boxY + (boxH - dh) / 2;
            cmds.push("q " + dw.toFixed(2) + " 0 0 " + dh.toFixed(2) + " " + dx.toFixed(2) + " " + dy.toFixed(2) + " cm /" + pKey + " Do Q");
          }

          // 3) Tiny Remark / Reference Strip (bottom of card: height 62pt)
          nCtx.fillStyle = "#FFFFFF"; nCtx.fillRect(0, 0, 980, 118);
          if (!pl.referenceOnly) {
            const hasNote = (st.note || "").trim().length > 0;
            nCtx.fillStyle = hasNote ? "#FFFDF5" : "#F7F6F2"; nCtx.fillRect(0, 0, 980, 118);
            nCtx.fillStyle = hasNote ? "#B68F48" : "#D6D1C6"; nCtx.fillRect(0, 0, 6, 118);
            nCtx.fillStyle = hasNote ? "#8C6825" : "#8A909A"; nCtx.font = "700 16px PingFang SC, Helvetica Neue, sans-serif";
            nCtx.fillText("CLIENT REMARKS · 审阅备注：", 20, 26);
            nCtx.fillStyle = hasNote ? "#181A1E" : "#9AA0AA"; nCtx.font = "400 20px PingFang SC, Helvetica Neue, sans-serif";
            const wrapped = wrapText(nCtx, hasNote ? st.note.trim() : "（无文字备注 / No remarks）", 936).slice(0, 3);
            wrapped.forEach((ln, li) => nCtx.fillText(ln, 20, 56 + li * 26));
          } else {
            nCtx.fillStyle = "#7D838E"; nCtx.font = "400 18px PingFang SC, Helvetica Neue, sans-serif";
            nCtx.fillText("Cast reference plate · 人物参考卡（不计入勾选项）", 6, 48);
          }
          const nKey = "N" + j;
          pageImgs[nKey] = await canvasToJpegBytes(noteCv, 0.84);
          const noteY = cardY + 10;
          cmds.push("q " + innerW.toFixed(2) + " 0 0 62 " + innerX + " " + noteY.toFixed(2) + " cm /" + nKey + " Do Q");
        }

        // Tiny footer strip
        fCtx.fillStyle = "#FAF9F6"; fCtx.fillRect(0, 0, 1040, 32);
        fCtx.fillStyle = "#8C929C"; fCtx.font = "400 15px Helvetica Neue, PingFang SC, sans-serif";
        fCtx.fillText("THE VENETIAN MACAO · 20TH REVIEW (" + (state.reviewer || "Client") + ")", 4, 22);
        fCtx.fillText(String(p + 2).padStart(2, "0") + " / " + String(totalDetailPages + 1).padStart(2, "0"), 960, 22);
        pageImgs["Ftr"] = await canvasToJpegBytes(footCv, 0.82);
        cmds.push("q " + cardW.toFixed(2) + " 0 0 16.5 " + cardX + " 12 cm /Ftr Do Q");

        pageSpecs.push({
          sharedKeys: { Hdr: "HDR" },
          images: pageImgs,
          commands: cmds.join("\n")
        });
      }

      barEl.style.width = "98%";
      msgEl.textContent = "Packaging complete PDF... 正在打包 PDF...";
      const pdfBlob = buildCompositePdf(pageSpecs, sharedImgs, PW, PH);
      const ts = new Date().toISOString().slice(0, 10);
      const safeName = (state.reviewer || "Client").replace(/[^\w\u4e00-\u9fa5-]/g, "");
      const fname = "Venetian20th_ByAct_Review_" + safeName + "_" + ts + ".pdf";

      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement("a");
      a.href = url; a.download = fname;
      document.body.appendChild(a); a.click();
      setTimeout(() => { document.body.removeChild(a); }, 800);

      const elapsed = ((performance.now() - t0) / 1000).toFixed(1);
      barEl.style.width = "100%";
      msgEl.textContent = "✓ Ready in " + elapsed + "s · 已导出 " + fname + " (" + (pdfBlob.size / (1024 * 1024)).toFixed(1) + " MB)";
      doneBtn.style.display = "block";
      if (/MicroMessenger/i.test(navigator.userAgent)) {
        wxEl.style.display = "block";
        window.open(url, "_blank");
      }
      showToast("极速导出完成（" + elapsed + "秒）✓");
    } catch (err) {
      msgEl.textContent = "Export error: " + String(err);
      doneBtn.style.display = "block";
    } finally {
      exporting = false;
    }
  }

  document.getElementById("btnDirectExport").addEventListener("click", exportAllPdfDirect);
  document.getElementById("btnFooterExport").addEventListener("click", exportAllPdfDirect);
  document.getElementById("expDoneBtn").addEventListener("click", () => {
    document.getElementById("expOverlay").classList.remove("open");
  });
})();
