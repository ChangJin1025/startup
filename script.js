(() => {
  // ---------- Edit this ----------
  const WHATSAPP = "60194755072"; // country code + number, no "+" or spaces
  // -------------------------------

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const wideFine = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 901px)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Text splitter (chars or words) ---------- */
  function splitText(root, mode) {
    const out = [];
    (function walk(node) {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            if (mode === "words") {
              const s = document.createElement("span");
              s.className = "sw";
              s.textContent = part;
              frag.appendChild(s);
              out.push(s);
            } else {
              const w = document.createElement("span");
              w.className = "w";
              [...part].forEach((ch) => {
                const c = document.createElement("span");
                c.className = "ch";
                c.textContent = ch;
                w.appendChild(c);
                out.push(c);
              });
              frag.appendChild(w);
            }
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    })(root);
    return out;
  }

  /* ---------- Hero: split title ---------- */
  const heroTitle = $(".hero-title");
  heroTitle.setAttribute("aria-label", heroTitle.textContent.replace(/\s+/g, " ").trim());
  const chars = splitText(heroTitle, "chars");
  $$(".line", heroTitle).forEach((l) => l.setAttribute("aria-hidden", "true"));
  $$(".w", heroTitle).forEach((w, i) => w.style.setProperty("--d", (0.2 + i * 0.07) + "s"));

  /* ---------- Hero: letters react to cursor ---------- */
  const hero = $(".hero");
  let centers = [];
  function measure() {
    centers = chars.map((c) => ({
      x: c.offsetLeft + c.offsetWidth / 2 + c.offsetParent.offsetLeft * 0,
      y: c.offsetTop + c.offsetHeight / 2,
      el: c,
    }));
    // offsets are relative to the nearest positioned ancestor; compute relative to hero
    centers = chars.map((c) => {
      let x = c.offsetWidth / 2, y = c.offsetHeight / 2, n = c;
      while (n && n !== hero) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return { x, y };
    });
  }

  if (finePointer && !reduce) {
    let mx = 0, my = 0, ticking = false;
    const apply = () => {
      ticking = false;
      chars.forEach((c, i) => {
        const p = centers[i];
        if (!p) return;
        const d = Math.hypot(p.x - mx, p.y - my);
        const s = Math.max(0, 1 - d / 220);
        c.style.transform = s > 0 ? `translateY(${-s * s * 30}px) scale(${1 + s * 0.14})` : "";
        c.classList.toggle("hot", s > 0.55);
      });
    };
    hero.addEventListener("mousemove", (e) => {
      const r = hero.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      if (!ticking) { ticking = true; requestAnimationFrame(apply); }
    });
    hero.addEventListener("mouseleave", () => {
      chars.forEach((c) => { c.style.transform = ""; c.classList.remove("hot"); });
    });
  }
  addEventListener("resize", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();

  /* ---------- Loader ---------- */
  const loader = $(".loader");
  const count = $(".loader-count");
  function finish() {
    loader.classList.add("done");
    document.body.classList.add("ready");
    measure();
  }
  if (reduce) {
    finish();
  } else {
    const start = performance.now();
    const dur = 1100;
    (function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      count.textContent = Math.round(p * 100);
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(finish, 150);
    })(start);
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach((el) => io.observe(el));

  /* ---------- Statement: words light up on scroll ---------- */
  const stEl = $(".statement > p");
  const words = splitText(stEl, "words");
  if (reduce) words.forEach((w) => w.classList.add("on"));

  /* ---------- Scroll: progress, header, words ---------- */
  const header = $(".site-header");
  const bar = $(".progress");
  let lastY = scrollY, scrollTick = false;
  function onScroll() {
    scrollTick = false;
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    header.classList.toggle("hidden", y > lastY && y > 200);
    lastY = y;

    if (!reduce) {
      const r = stEl.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.25)));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle("on", i < n));
    }
  }
  addEventListener("scroll", () => {
    if (!scrollTick) { scrollTick = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Work: floating preview follows cursor ---------- */
  const list = $("#workList");
  if (list && wideFine) {
    let active = null, cx = 0, cy = 0, tx = 0, ty = 0;
    $$(".work-item", list).forEach((item) => {
      const pv = $(".pv", item);
      item.addEventListener("mouseenter", (e) => {
        const r = list.getBoundingClientRect();
        tx = cx = e.clientX - r.left;
        ty = cy = e.clientY - r.top;
        active = pv;
      });
      item.addEventListener("mousemove", (e) => {
        const r = list.getBoundingClientRect();
        tx = e.clientX - r.left;
        ty = e.clientY - r.top;
      });
      item.addEventListener("mouseleave", () => { if (active === pv) active = null; });
    });
    (function loop() {
      if (active) {
        cx += (tx - cx) * 0.14;
        cy += (ty - cy) * 0.14;
        const tilt = Math.max(-8, Math.min(8, (tx - cx) * 0.06));
        active.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
        active.style.rotate = `${tilt - 3}deg`;
      }
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- Price estimator ---------- */
  const est = $(".est");
  if (est) {
    const totalEl = $("#total");
    const linesEl = $("#lines");
    const monthlyEl = $("#monthly");
    const sendEl = $("#sendQuote");
    const fmt = (n) => n.toLocaleString("en-MY");
    let shown = 0, raf;

    function animateTo(target, instant) {
      cancelAnimationFrame(raf);
      if (instant || reduce) { shown = target; totalEl.textContent = fmt(shown); return; }
      const from = shown, t0 = performance.now(), dur = 450;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const e = 1 - Math.pow(1 - p, 3);
        shown = Math.round(from + (target - from) * e);
        totalEl.textContent = fmt(shown);
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }

    function calc(instant) {
      const tier = $('input[name="tier"]:checked', est);
      const base = +tier.value;
      const rows = [[tier.dataset.name, base]];
      let sub = base, monthly = 0, rush = false;

      $$('input[type="checkbox"]:checked', est).forEach((cb) => {
        const kind = cb.dataset.kind;
        if (kind === "pct") {
          const v = Math.round((base * +cb.dataset.val) / 10) * 10;
          rows.push([cb.dataset.name, v]); sub += v;
        } else if (kind === "flat") {
          const v = +cb.value;
          rows.push([cb.dataset.name, v]); sub += v;
        } else if (kind === "rush") {
          rush = true;
        } else if (kind === "monthly") {
          monthly = +cb.value;
        }
      });
      if (rush) {
        const v = Math.round((sub * 0.2) / 10) * 10;
        rows.push(["Rush delivery", v]); sub += v;
      }

      linesEl.textContent = "";
      rows.forEach(([name, price]) => {
        const li = document.createElement("li");
        const a = document.createElement("span");
        const b = document.createElement("span");
        a.textContent = name;
        b.textContent = "RM " + fmt(price);
        li.append(a, b);
        linesEl.appendChild(li);
      });

      if (monthly) {
        monthlyEl.hidden = false;
        monthlyEl.textContent = `+ RM ${fmt(monthly)} / month care plan`;
      } else {
        monthlyEl.hidden = true;
      }

      animateTo(sub, instant);

      const msg =
        `Hi Studio Kita! I built a quote on your site:\n` +
        rows.map(([n, p]) => `• ${n}: RM ${fmt(p)}`).join("\n") +
        `\nEstimated total: RM ${fmt(sub)}` +
        (monthly ? `\nMonthly care plan: RM ${fmt(monthly)}/month` : "") +
        `\n\nMy business is: `;
      sendEl.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
    }

    est.addEventListener("change", () => calc(false));
    calc(true);
  }

  /* ---------- Clock ---------- */
  const clock = $("#clock");
  function updateClock() {
    clock.textContent = new Intl.DateTimeFormat("en-MY", {
      timeZone: "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit", hour12: true,
    }).format(new Date()).toUpperCase();
  }
  updateClock();
  setInterval(updateClock, 30000);

  /* ---------- Copy email ---------- */
  const copyBtn = $("#copyBtn");
  copyBtn.addEventListener("click", async () => {
    const email = $("#emailLink").textContent.trim();
    try {
      await navigator.clipboard.writeText(email);
      copyBtn.textContent = "Copied ✓";
    } catch {
      copyBtn.textContent = "Press Ctrl+C";
    }
    setTimeout(() => (copyBtn.textContent = "Copy email"), 1800);
  });

  /* ---------- Custom cursor ---------- */
  if (finePointer && !reduce) {
    document.documentElement.classList.add("has-cursor");
    const cur = $(".cursor");
    let tx = 0, ty = 0, x = 0, y = 0;
    addEventListener("mousemove", (e) => { tx = e.clientX; ty = e.clientY; cur.classList.add("show"); });
    document.addEventListener("mouseleave", () => cur.classList.remove("show"));
    (function loop() {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      cur.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    })();
    $$("a, button, label.opt, .work-item, .person").forEach((el) => {
      el.addEventListener("mouseenter", () => cur.classList.add("big"));
      el.addEventListener("mouseleave", () => cur.classList.remove("big"));
    });
  }

  /* ---------- Footer year ---------- */
  $("#year").textContent = new Date().getFullYear();
})();