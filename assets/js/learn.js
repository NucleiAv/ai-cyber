/* Lesson pages. Question sets, embedded course pages, sidebar, done marks. */
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const store = window.AIC.store;
  const NOTES = "aicyber.notes.v1";
  const notes = {
    all() { try { return JSON.parse(localStorage.getItem(NOTES)) || {}; } catch (e) { return {}; } },
    get(k) { return this.all()[k] || ""; },
    set(k, v) { const a = this.all(); if (v) a[k] = v; else delete a[k]; try { localStorage.setItem(NOTES, JSON.stringify(a)); } catch (e) {} }
  };
  const TICK = '<span class="box"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13c2 1.4 3.7 3.2 5.2 5.4C11.6 12.6 15.4 7.4 21 3"/></svg>';
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9.]/g, "");

  /* ---------- question sets ---------- */
  /* Options and rows show in a new random order on every visit. data-j keeps the original index, so answers stay correct. */
  function shuffle(n) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let t = 0; t < 4; t++) {
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      if (n < 3 || a.some((v, i) => v !== i)) break;
    }
    return a;
  }
  const attr = v => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const strip = v => String(v).replace(/<[^>]+>/g, "");
  function renderSet(box) {
    const id = box.dataset.id;
    const src = $(`script[data-for="${id}"]`);
    if (!src) return;
    const items = JSON.parse(src.textContent);
    box.innerHTML = items.map((it, i) => {
      const qid = `${id}.${i}`;
      const num = `<span class="qn mono">${items.length > 1 ? "Q" + (i + 1) : "Q"}</span>`;
      const info = it.info ? `<div class="qinfo">${it.info}</div>` : "";
      const head = `${num}<p class="qq">${it.q}</p>${info}`;
      if (it.type === "mcq") {
        return `<div class="q mcq" data-q="${qid}">${head}
          <div class="opts">${shuffle(it.opts.length).map(j => `<button type="button" data-j="${j}">${it.opts[j]}</button>`).join("")}</div>
          <div class="why">${it.why || ""}</div></div>`;
      }
      if (it.type === "multi") {
        return `<div class="q multi" data-q="${qid}">${head}<p class="qhint small muted">Pick every answer that fits, then check.</p>
          <div class="opts">${shuffle(it.opts.length).map(j => `<label class="mopt"><input type="checkbox" data-j="${j}"><span>${it.opts[j]}</span></label>`).join("")}</div>
          <button type="button" class="btn btn-quiet btn-sm check-btn">Check my answers</button><div class="why">${it.why || ""}</div></div>`;
      }
      if (it.type === "sort" || it.type === "order") {
        const isOrder = it.type === "order";
        const rows = isOrder ? it.rows.map((r, j) => [r, String(j + 1)]) : it.rows;
        const opts = isOrder ? rows.map((_, j) => String(j + 1)) : it.opts;
        const optOrder = isOrder ? opts.map((_, j) => j) : shuffle(opts.length);
        return `<div class="q sort${isOrder ? " order" : ""}" data-q="${qid}">${head}${isOrder ? '<p class="qhint small muted">Give each step its place, 1 is first.</p>' : ""}
          <div class="rows">${shuffle(rows.length).map(j => `<label class="srow"><span>${rows[j][0]}</span><select data-j="${j}" aria-label="${attr(strip(rows[j][0]))}"><option value="">Choose</option>${optOrder.map(k => `<option>${opts[k]}</option>`).join("")}</select><i class="mark" aria-hidden="true"></i></label>`).join("")}</div>
          <button type="button" class="btn btn-quiet btn-sm check-btn">Check my answers</button><div class="why">${it.why || ""}</div></div>`;
      }
      if (it.type === "num") {
        return `<div class="q num" data-q="${qid}">${head}
          <div class="numrow"><input type="text" inputmode="decimal" aria-label="Your answer" value="${attr(notes.get(qid) || "")}"><span class="mono">${it.unit || ""}</span>
          <button type="button" class="btn btn-quiet btn-sm check-btn">Check</button><span class="res" aria-live="polite"></span></div>
          <div class="why">${it.why || ""}</div></div>`;
      }
      if (it.type === "fill") {
        return `<div class="q fill" data-q="${qid}">${head}
          <div class="numrow"><input type="text" aria-label="Your answer" placeholder="Type the missing word" value="${attr(notes.get(qid) || "")}">
          <button type="button" class="btn btn-quiet btn-sm check-btn">Check</button><span class="res" aria-live="polite"></span></div>
          <div class="why">${it.why || ""}</div></div>`;
      }
      /* open. Questions that ask for code get the code pad, with a verdict from the question's own checks. */
      if (it.tool === "code" && window.CodePad) {
        return `<div class="q open is-code" data-q="${qid}">${head}
          ${window.CodePad.html(qid, it.lang, (notes.get(qid) || "").replace(/</g, "&lt;"))}
          <div class="row"><button type="button" class="btn btn-primary btn-sm cp-check">Check my code</button><button type="button" class="btn btn-quiet btn-sm reveal">Show model answer</button><span class="saved mono"></span></div>
          <div class="cp-fb" aria-live="polite"></div>
          <div class="model">${it.a || ""}</div></div>`;
      }
      return `<div class="q open" data-q="${qid}">${head}
        <textarea rows="4" placeholder="Write your answer here. It saves in this browser." aria-label="Your answer">${(notes.get(qid) || "").replace(/</g, "&lt;")}</textarea>
        <div class="row"><button type="button" class="btn btn-quiet btn-sm reveal">Show model answer</button><span class="saved mono"></span></div>
        <div class="model">${it.a || ""}</div></div>`;
    }).join("");

    $$(".q", box).forEach((q, i) => {
      const it = items[i], qid = q.dataset.q;
      const verdict = (ok, extra) => {
        const w = $(".why", q);
        const old = $(".tally", w); if (old) old.remove();
        w.insertAdjacentHTML("afterbegin", `<b class="tally">${ok ? "Correct." : "Not quite."}${extra ? " " + extra : ""} </b>`);
        q.classList.add("done");
      };
      if (it.type === "mcq") {
        q.addEventListener("click", e => {
          const b = e.target.closest("button"); if (!b || q.classList.contains("done")) return;
          const ok = +b.dataset.j === it.a;
          $$("button", q).forEach(x => { if (+x.dataset.j === it.a) x.classList.add("right"); });
          if (!ok) b.classList.add("wrong");
          verdict(ok);
          store.set("q." + qid, ok ? 1 : 0);
          score(box);
        });
      } else if (it.type === "multi") {
        $(".check-btn", q).addEventListener("click", () => {
          const want = new Set(it.a);
          let ok = true;
          $$(".mopt", q).forEach(l => {
            const c = $("input", l), j = +c.dataset.j, should = want.has(j);
            l.classList.toggle("right", should);
            l.classList.toggle("wrong", c.checked && !should);
            l.classList.toggle("missed", !c.checked && should);
            if (c.checked !== should) ok = false;
          });
          verdict(ok, ok ? "" : "The right answers are marked.");
        });
      } else if (it.type === "sort" || it.type === "order") {
        $(".check-btn", q).addEventListener("click", () => {
          let good = 0;
          const rows = it.type === "order" ? it.rows.map((r, j) => [r, String(j + 1)]) : it.rows;
          $$("select", q).forEach(s => {
            const want = rows[+s.dataset.j][1];
            const ok = s.value === want;
            if (ok) good++;
            const row = s.closest(".srow");
            row.classList.toggle("right", ok);
            row.classList.toggle("wrong", !ok);
            row.querySelector(".mark").textContent = ok ? "" : want;
          });
          const w = $(".why", q);
          const old = $(".tally", w); if (old) old.remove();
          w.insertAdjacentHTML("afterbegin", `<b class="tally">${good} of ${rows.length} right. </b>`);
          q.classList.add("done");
        });
      } else if (it.type === "num") {
        const inp = $("input", q);
        const check = () => {
          const v = parseFloat(String(inp.value).replace(/[, $%]/g, ""));
          const tol = it.tol != null ? it.tol : Math.abs(it.a) * 0.01;
          const ok = !isNaN(v) && Math.abs(v - it.a) <= tol;
          notes.set(qid, inp.value);
          $(".res", q).textContent = ok ? "Correct" : "Not yet. Try again or read the working below";
          $(".res", q).className = "res " + (ok ? "good" : "bad");
          q.classList.add("done");
        };
        $(".check-btn", q).addEventListener("click", check);
        inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); check(); } });
      } else if (it.type === "fill") {
        const inp = $("input", q);
        const accept = (Array.isArray(it.a) ? it.a : [it.a]).map(norm);
        const check = () => {
          const ok = accept.includes(norm(inp.value));
          notes.set(qid, inp.value);
          $(".res", q).textContent = ok ? "Correct" : `Not quite. The answer is "${(Array.isArray(it.a) ? it.a[0] : it.a)}"`;
          $(".res", q).className = "res " + (ok ? "good" : "bad");
          q.classList.add("done");
        };
        $(".check-btn", q).addEventListener("click", check);
        inp.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
      } else {
        const ta = $("textarea", q), sv = $(".saved", q);
        const isCode = ta.classList.contains("cp-ta");
        if (!isCode && window.CodePad && window.CodePad.md) window.CodePad.md(ta);
        let t;
        if (isCode) {
          const sel = $(".cp-lang", q), fb = $(".cp-fb", q);
          window.CodePad.attach(ta, sel, qid);
          const check = () => { fb.innerHTML = window.CodePad.verdict(ta.value, it.checks || [], sel.value); };
          $(".cp-check", q).addEventListener("click", check);
          ta.addEventListener("cp-lang", () => { if (fb.innerHTML) check(); });
          ta.addEventListener("input", () => { if (fb.innerHTML) { clearTimeout(ta._c); ta._c = setTimeout(check, 400); } });
          fb.addEventListener("click", e => {
            const h = e.target.closest(".hint-btn"); if (!h) return;
            const tip = h.nextElementSibling, open = tip.hidden;
            tip.hidden = !open;
            h.textContent = open ? "Hide hint" : "Hint";
            h.setAttribute("aria-expanded", String(open));
          });
        }
        ta.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { notes.set(qid, isCode ? ta.value.replace(/\s+$/, "") : ta.value.trim()); sv.textContent = "saved"; }, 400); });
        $(".reveal", q).addEventListener("click", e => {
          q.classList.toggle("shown");
          e.target.textContent = q.classList.contains("shown") ? "Hide model answer" : "Show model answer";
        });
      }
    });
  }
  function score(box) {
    const qs = $$(".q.mcq", box);
    if (qs.length < 2) return;
    const done = qs.filter(q => q.classList.contains("done"));
    if (done.length !== qs.length) return;
    const right = qs.filter(q => !$(".wrong", q)).length;
    let s = $(".qscore", box);
    if (!s) { s = document.createElement("p"); s.className = "qscore"; box.appendChild(s); }
    s.innerHTML = `<b>${right} of ${qs.length}</b> right. ${right === qs.length ? "Well done. Mark the page done at the bottom." : "Read the explanations above, then go back to the part you missed."}`;
  }

  /* ---------- embedded course pages ---------- */
  const RETINT = `
    :root{--nyu-violet:#2a5791!important;--nyu-violet-dark:#1f4373!important;--nyu-violet-light:#5b7fb2!important;
      --nyu-violet-50:#f3f6fa!important;--nyu-violet-100:#e3eaf3!important;--nyu-violet-200:#c9d6e8!important;--nyu-violet-rgb:42,87,145!important;--nyu-glow:none!important}
    html,body{background:#f7f4ee!important;height:auto!important;min-height:0!important}
    .nyu-progress,.skip-link{display:none!important}
    body{overflow-wrap:break-word}
    img,video,iframe,canvas{max-width:100%!important;height:auto}
    @media (max-width:700px){
      html,body{overflow-x:hidden!important}
      body{margin:0!important}
      .nyu-course{padding:14px 12px 40px!important}
      table:not(.aic-stack){display:block!important;max-width:100%!important;overflow-x:auto!important;min-width:0!important}
      table:not(.aic-stack) th,table:not(.aic-stack) td{min-width:140px}
      table.aic-stack{display:block!important;min-width:0!important;width:100%!important;border:0!important;background:none!important;box-shadow:none!important}
      table.aic-stack caption{display:block;text-align:left}
      table.aic-stack thead{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
      table.aic-stack tbody,table.aic-stack tr,table.aic-stack td,table.aic-stack th{display:block!important;width:auto!important;min-width:0!important}
      table.aic-stack tr{border:1px solid #d9d2c5!important;border-radius:10px;margin:0 0 10px;padding:6px 12px;background:#fff!important}
      table.aic-stack td,table.aic-stack tbody th{border:0!important;padding:6px 0!important;position:static!important;text-align:left!important;background:none!important;color:#1f1d1a;white-space:normal!important;overflow-wrap:anywhere}
      table.aic-stack tr>*+*{border-top:1px dashed #e4ded3!important}
      table.aic-stack [data-label]::before{content:attr(data-label);display:block;font-size:12px;font-weight:700;letter-spacing:.02em;color:#5a544b;margin-bottom:2px}
      pre{max-width:100%;overflow-x:auto}
      .nyu-section__header{gap:12px!important}
      .nyu-section__num{width:36px!important;height:36px!important}
      .nyu-section__title{font-size:1.45rem!important;min-width:0}
      h1,h2,h3,h4{overflow-wrap:anywhere;min-width:0}
      [class*="__actions"],[class*="stepper"],[class*="-stepper__list"],[class*="__controls"],[class*="__buttons"]{flex-wrap:wrap!important}
      [class*="nyu-"],[class*="lab-"]{min-width:0}
      .nyu-card,[class*="__item"]{max-width:100%}
      [style*="grid-template-columns"],[class*="grid"]{max-width:100%}
      [style*="grid-template-columns"],.nyu-stats,.nyu-tf-strip__row,.nyu-split,.nyu-compare,.nyu-pillars,.nyu-stat-row,.nyu-cards{grid-template-columns:minmax(0,1fr)!important}
      .confusion-grid{grid-template-columns:minmax(0,auto) minmax(0,1fr) minmax(0,1fr)!important;font-size:13px}
      .nyu-define{white-space:normal!important;max-width:100%;text-align:left}
    }`;
  const RETINT_DARK = `
    :root{--ink:#efe9de!important;--ink-soft:#c9c1b5!important;--ink-mute:#a39b8f!important;--rule:rgba(239,233,222,.12)!important;
      --surface:#1c1a18!important;--surface-sunken:#161513!important;--code-bg:#262421!important;--code-ink:#efe9de!important;
      --nyu-violet:#84a9dd!important;--nyu-violet-dark:#a9c3e8!important;--nyu-violet-50:#1f2633!important;--nyu-violet-100:#243044!important;--nyu-violet-200:#2e3d57!important}
    html,body,.nyu-course{background:#161513!important;color:#efe9de!important}
    img{background:#f7f4ee}`;
  /* The course pages hard-code light boxes, so they always stay light and readable, in both themes. */
  const themeCss = () => RETINT;
  function fit(fr) {
    try {
      const d = fr.contentDocument; if (!d || !d.body) return;
      /* measure the content, not the frame, so the frame can also shrink */
      const cs = fr.contentWindow.getComputedStyle(d.body);
      const h = Math.ceil(d.body.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom));
      if (h > 50 && Math.abs(fr.offsetHeight - h) > 4) fr.style.height = (h + 4) + "px";
    } catch (e) {}
  }
  function initEmbeds() {
    $$("iframe.nyu").forEach(fr => {
      const setup = () => {
        try {
          const d = fr.contentDocument;
          let st = d.getElementById("aic-retint");
          if (!st) { st = d.createElement("style"); st.id = "aic-retint"; d.head.appendChild(st); }
          st.textContent = themeCss();
          /* links that leave the course open in a new tab */
          $$("a[href^='http']", d).forEach(a => a.setAttribute("target", "_blank"));
          /* label each cell with its column name, so tables can stack as cards on phones */
          $$("table", d).forEach(t => {
            if (t.classList.contains("aic-stack")) return;
            const heads = $$("thead th", t).map(th => th.textContent.trim());
            if (heads.length < 2) return;
            $$("tbody tr", t).forEach(tr => [...tr.children].forEach((c, i) => { if (heads[i]) c.setAttribute("data-label", heads[i]); }));
            t.classList.add("aic-stack");
          });
          fit(fr);
          if ("ResizeObserver" in window) new ResizeObserver(() => fit(fr)).observe(d.body);
          setTimeout(() => fit(fr), 600); setTimeout(() => fit(fr), 2000);
        } catch (e) { fr.style.height = "80vh"; }
      };
      fr.addEventListener("load", setup);
      if (fr.contentDocument && fr.contentDocument.readyState === "complete" && fr.src) setup();
    });
    window.addEventListener("resize", () => $$("iframe.nyu").forEach(fit));
    document.addEventListener("themechange", () => $$("iframe.nyu").forEach(fr => {
      try { const st = fr.contentDocument.getElementById("aic-retint"); if (st) st.textContent = themeCss(); } catch (e) {}
    }));
  }

  /* ---------- lab viewer ---------- */
  function initLab() {
    const fr = $("#lab-frame"); if (!fr) return;
    const p = new URLSearchParams(location.search);
    const m = parseInt(p.get("m"), 10), f = p.get("f") || "";
    if (!m || !/^interactive\/[\w\-./]+\.html$/.test(f) || f.includes("..")) { $("#lab-title").textContent = "Lab not found"; return; }
    const mod = (window.MODULES || []).find(x => x.n === m);
    const key = "module-" + String(m).padStart(2, "0");
    const lab = window.MODULE_FILES && window.MODULE_FILES[key] && window.MODULE_FILES[key].labs.find(l => l.f === f);
    const title = lab ? lab.t.replace(/:\s+/g, ". ") : "Interactive lab";
    document.title = title + ". Module " + m;
    $("#lab-title").textContent = title;
    $("#lab-crumb").textContent = "Module " + m + " lab";
    $("#lab-lede").textContent = "A hands-on lab from Module " + m + (mod ? ", " + mod.t.toLowerCase() : "") + ". Use the controls inside the frame. Nothing you do here leaves your browser.";
    $("#lab-back").innerHTML = `<a href="m${String(m).padStart(2, "0")}.html">Back to Module ${m}</a> · <a href="../course/defensive/${key}/${f}" target="_blank">Open the lab full screen</a>`;
    fr.src = `../course/defensive/${key}/${f}`;
    /* the done tick at the end of the page counts this lab in the defend tracker */
    const files = window.MODULE_FILES && window.MODULE_FILES[key] ? window.MODULE_FILES[key].labs : [];
    const idx = files.findIndex(l => l.f === f);
    const box = $('input[data-id="lab.defend.pending"]');
    if (box && idx >= 0) {
      box.dataset.id = `lab.defend.m${String(m).padStart(2, "0")}.${idx}`;
      box.checked = !!store.get(box.dataset.id);
    } else if (box) { box.closest(".done-end").remove(); }
    const grp = $(`.side-mod a.side-open[href="m${String(m).padStart(2, "0")}.html"]`);
    if (grp) { const d = grp.closest("details"); d.open = true; d.classList.add("cur"); }
  }

  /* ---------- sidebar and done marks ---------- */
  function initSide() {
    const btn = $(".side-btn"), nav = $("#side-nav"), side = $(".side");
    if (btn && nav) btn.addEventListener("click", () => { const o = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
    $$("[data-done]").forEach(a => { if (store.get(a.dataset.done)) a.classList.add("is-done"); });
    /* bring the current group into view inside the sidebar */
    const cur = $(".side .side-mod.cur") || $(".side [aria-current='page']");
    if (cur && side && window.innerWidth > 1000) side.scrollTop = Math.max(0, cur.offsetTop - 90);
    /* highlight the part of the page you are reading */
    const links = $$(".side-mod.cur a[href^='#']");
    if (links.length && "IntersectionObserver" in window) {
      const map = new Map(links.map(l => [l.getAttribute("href").slice(1), l]));
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(l => l.classList.remove("spy"));
        const l = map.get(e.target.id); if (l) l.classList.add("spy");
      }), { rootMargin: "-20% 0px -70% 0px" });
      map.forEach((l, id) => { const t = document.getElementById(id); if (t) io.observe(t); });
      links.forEach(l => l.addEventListener("click", () => { if (nav) nav.classList.remove("open"); }));
    }
    /* left and right arrow keys move between pages */
    document.addEventListener("keydown", e => {
      if (e.target.closest("input, textarea, select, [contenteditable], .scene") || e.altKey || e.ctrlKey || e.metaKey) return;
      const pg = e.key === "ArrowRight" ? $(".pager .next") : e.key === "ArrowLeft" ? $(".pager .prev") : null;
      if (pg && pg.href) location.href = pg.href;
    });
    $$("input[data-id]").forEach(i => {
      i.checked = store.get(i.dataset.id);
      i.addEventListener("change", () => {
        store.set(i.dataset.id, i.checked);
        $$(`[data-done="${i.dataset.id}"]`).forEach(a => a.classList.toggle("is-done", i.checked));
      });
    });
  }

  /* modules.js is needed by the lab viewer only */
  function needModules(cb) {
    if (window.MODULE_FILES || !$("#lab-frame")) return cb();
    const s = document.createElement("script"); s.src = "../assets/js/modules.js"; s.onload = cb; document.body.appendChild(s);
  }

  document.addEventListener("DOMContentLoaded", () => {
    $$(".qset").forEach(renderSet);
    if (window.AIC.enhanceAll) window.AIC.enhanceAll(document);
    initSide();
    initEmbeds();
    needModules(initLab);
  });
})();
