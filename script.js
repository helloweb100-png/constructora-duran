/* ==========================================================
   CONSTRUCTORA DURAN — «Del plano a la obra»
   JS nativo, sin librerías. Cada módulo va en su propio try/catch
   para que un fallo nunca deje la página vacía.
   ========================================================== */

/* Número de WhatsApp: 52 + 10 dígitos. Una sola constante para todo el sitio.
   Si queda vacía, el botón flotante, los CTA de WhatsApp y el formulario se ocultan. */
const WHATSAPP_NUMERO = "525618574081";

window.__duran = true;

(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const RM = root.classList.contains("rm");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const safe = (fn, nombre) => { try { fn(); } catch (e) { if (window.console) console.warn("[duran]", nombre || "", e); } };
  const FINE = window.matchMedia && matchMedia("(pointer:fine)").matches;

  let vh = window.innerHeight, vw = window.innerWidth;
  let listo = false;

  /* ---------- WhatsApp ---------- */
  function waUrl(msg) {
    return "https://wa.me/" + WHATSAPP_NUMERO + "?text=" + encodeURIComponent(msg);
  }
  safe(function () {
    if (!WHATSAPP_NUMERO) { root.classList.add("sin-wa"); return; }
    $$("[data-wa]").forEach(function (a) {
      const msg = a.getAttribute("data-wa-msg") || "Hola, vi la página de Constructora Duran y quiero cotizar mi obra.";
      a.setAttribute("href", waUrl(msg));
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    });
  }, "wa");

  /* ==========================================================
     CARGADOR
     ========================================================== */
  function arrancar() {
    if (listo) return;
    listo = true;
    root.classList.add("ready");
    document.dispatchEvent(new Event("loader:done"));
  }

  safe(function () {
    const L = $("#loader");
    if (!L) { arrancar(); return; }
    const bar = $("#ldBar"), num = $("#ldNum"), est = $("#ldEstado");
    const textos = ["Nivelando terreno…", "Armando estructura…", "Levantando muros…", "Entregando acabados…"];
    const MIN = RM ? 300 : 1300, MAX = RM ? 500 : 1650;
    const t0 = performance.now();
    let cargado = document.readyState === "complete", salio = false, ult = -1;
    window.addEventListener("load", function () { cargado = true; });

    function salir() {
      if (salio) return;
      salio = true;
      if (bar) bar.style.transform = "scaleX(1)";
      if (num) num.textContent = "100";
      L.classList.add("salida");
      setTimeout(function () {
        if (L.parentNode) L.parentNode.removeChild(L);
        arrancar();
      }, RM ? 80 : 700);
    }
    function paso(now) {
      if (salio) return;
      const t = now - t0;
      const pr = clamp(t / MAX);
      if (bar) bar.style.transform = "scaleX(" + pr.toFixed(3) + ")";
      if (num) num.textContent = String(Math.round(pr * 100)).padStart(3, "0");
      const k = Math.floor(t / 450) % textos.length;
      if (k !== ult && est) { est.textContent = textos[k]; ult = k; }
      if ((cargado && t >= MIN) || t >= MAX) salir(); else requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);
    setTimeout(salir, MAX + 400);
  }, "loader");
  /* Respaldo absoluto: aunque el cargador falle, el sitio arranca */
  setTimeout(arrancar, 3200);

  /* ==========================================================
     MOTOR DE SCROLL
     ========================================================== */
  const scrubs = $$("[data-scrub]");
  const hero = $("#hero");
  const hdr = $("#hdr");
  const hdrProg = $("#hdrProg");
  const rielLinks = $$("#riel a");
  const rielSecs = rielLinks.map(function (a) { return $(a.getAttribute("href")); });
  const rielFill = $("#rielFill");
  const riel = $("#riel");
  let lastY = window.scrollY, ticking = false;
  let scrollVel = 0;
  const hooks = []; // funciones que reciben (p, el) por sección
  const fnScroll = []; // funciones extra por cada tick

  function progreso(el) {
    const r = el.getBoundingClientRect();
    const pin = el.hasAttribute("data-pin") && !RM && root.classList.contains("js") &&
      !(el.getAttribute("data-pin") === "md" && vw < 768);
    if (RM || !root.classList.contains("js")) return { p: el.id === "contacto" ? .5 : 1, r: r, pin: false };
    if (pin) return { p: clamp(-r.top / Math.max(1, r.height - vh)), r: r, pin: true };
    return { p: clamp((vh - r.top) / (vh + r.height)), r: r, pin: false };
  }

  function tick() {
    ticking = false;
    vh = window.innerHeight; vw = window.innerWidth;
    const y = window.scrollY;
    scrollVel = y - lastY;
    const dy = scrollVel;

    /* Variables --p por sección */
    scrubs.forEach(function (el) {
      const o = progreso(el);
      el.style.setProperty("--p", o.p.toFixed(4));
      el._p = o.p;
    });

    /* Parallax de salida del hero */
    if (hero && !RM) {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--hp", clamp(-r.top / Math.max(1, r.height)).toFixed(4));
    }

    /* Header: fondo, ocultar al bajar, progreso de lectura */
    if (hdr) {
      hdr.classList.toggle("fondo", y > 40);
      const menuAbierto = $("#menu") && $("#menu").classList.contains("abierto");
      if (y > 200 && dy > 4 && !menuAbierto) hdr.classList.add("hide");
      else if (dy < -4 || y < 200 || menuAbierto) hdr.classList.remove("hide");
    }
    const total = Math.max(1, document.documentElement.scrollHeight - vh);
    const pg = clamp(y / total);
    if (hdrProg) hdrProg.style.transform = "scaleX(" + pg.toFixed(4) + ")";

    /* Riel de niveles */
    if (riel && rielSecs.length) {
      let act = 0;
      rielSecs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= vh * 0.5) act = i; });
      rielLinks.forEach(function (a, i) { a.classList.toggle("act", i === act); });
      riel.style.setProperty("--rp", pg.toFixed(4));
    }

    fnScroll.forEach(function (f) { safe(function () { f(y); }, "scroll"); });
    lastY = y;
  }
  function pedirTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(tick); }
  }
  window.addEventListener("scroll", pedirTick, { passive: true });
  window.addEventListener("resize", pedirTick);
  window.addEventListener("load", pedirTick);
  safe(tick, "tick0");

  /* ==========================================================
     REVELADOS (IO + respaldo por geometría)
     ========================================================== */
  safe(function () {
    const items = $$(".reveal, .titulo");
    function mostrar(el) { el.classList.add("in"); }
    function geo() {
      items.forEach(function (el) {
        if (el.classList.contains("in")) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.94 && r.bottom > 0) mostrar(el);
      });
    }
    let io = null;
    function iniciar() {
      if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) { mostrar(e.target); io.unobserve(e.target); } });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
        items.forEach(function (el) { io.observe(el); });
      }
      geo();
    }
    function geoRaf() { requestAnimationFrame(geo); }
    window.addEventListener("scroll", geoRaf, { passive: true });
    window.addEventListener("resize", geoRaf);
    if (RM) { items.forEach(mostrar); return; }
    document.addEventListener("loader:done", function () {
      iniciar();
      setTimeout(geo, 2000);
      setTimeout(geo, 3500);
    });
    /* Si el cargador no emite el evento en 3.5 s, se revela igual */
    setTimeout(function () { geo(); }, 3600);
  }, "reveal");

  /* Entrada del botón de WhatsApp y su píldora */
  safe(function () {
    const wf = $("#waFloat"), pill = $("#waPill");
    if (!wf) return;
    document.addEventListener("loader:done", function () {
      setTimeout(function () { wf.classList.add("show"); }, 200);
      if (!pill || RM) return;
      setTimeout(function () {
        pill.classList.add("ver");
        setTimeout(function () { pill.classList.remove("ver"); }, 5000);
      }, 6000);
    });
    setTimeout(function () { wf.classList.add("show"); }, 3400);
  }, "wafloat");

  /* ==========================================================
     MENÚ MÓVIL
     ========================================================== */
  safe(function () {
    const b = $("#burger"), m = $("#menu");
    if (!b || !m) return;
    function cerrar() {
      b.setAttribute("aria-expanded", "false");
      m.classList.remove("abierto");
      m.setAttribute("aria-hidden", "true");
    }
    b.addEventListener("click", function () {
      const abre = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(abre));
      m.classList.toggle("abierto", abre);
      m.setAttribute("aria-hidden", String(!abre));
      hdr && hdr.classList.remove("hide");
    });
    $$("a", m).forEach(function (a) { a.addEventListener("click", cerrar); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });
    window.addEventListener("resize", function () { if (window.innerWidth >= 1100) cerrar(); });
  }, "menu");

  /* ==========================================================
     HERO: canvas de plano, láser y partículas
     ========================================================== */
  const heroState = { visible: true, mx: 0, my: 0, tx: 0, ty: 0, px: -999, py: -999 };
  let dibujarHero = function () {};

  safe(function () {
    const c = $("#plano");
    if (!c || !hero) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, dpr = 1;
    const PASO = 56;
    let parts = [];

    function crearParts() {
      const n = vw < 768 ? 24 : 60;
      parts = [];
      for (let i = 0; i < n; i++) {
        parts.push({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 1.5, v: 0.15 + Math.random() * 0.45, ph: Math.random() * 6.28, ox: 0, oy: 0 });
      }
    }
    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = hero.clientWidth; h = hero.clientHeight;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      crearParts();
      if (RM) dibujarHero(0);
    }

    dibujarHero = function (t) {
      ctx.clearRect(0, 0, w, h);
      heroState.mx = lerp(heroState.mx, heroState.tx, 0.06);
      heroState.my = lerp(heroState.my, heroState.ty, 0.06);
      const ox = heroState.mx * 12, oy = heroState.my * 12;
      const laserY = h * (0.5 + 0.5 * Math.sin((t / 7000) * Math.PI * 2));

      /* cuadrícula */
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(242,196,90,0.06)";
      ctx.beginPath();
      for (let x = (ox % PASO) - PASO; x < w + PASO; x += PASO) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, h); }
      for (let y = (oy % PASO) - PASO; y < h + PASO; y += PASO) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(w, Math.round(y) + 0.5); }
      ctx.stroke();

      /* cruces en intersecciones; se iluminan cerca del láser */
      for (let x = (ox % PASO) - PASO; x < w + PASO; x += PASO) {
        for (let y = (oy % PASO) - PASO; y < h + PASO; y += PASO) {
          const d = Math.abs(y - laserY);
          const a = d < 60 ? 0.12 + (1 - d / 60) * 0.7 : 0.12;
          ctx.strokeStyle = "rgba(242,196,90," + a.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4);
          ctx.stroke();
        }
      }

      /* láser de nivel */
      const g = ctx.createLinearGradient(0, laserY - 28, 0, laserY + 28);
      g.addColorStop(0, "rgba(242,196,90,0)"); g.addColorStop(0.5, "rgba(242,196,90,0.16)"); g.addColorStop(1, "rgba(242,196,90,0)");
      ctx.fillStyle = g; ctx.fillRect(0, laserY - 28, w, 56);
      ctx.fillStyle = "rgba(255,228,154,0.9)"; ctx.fillRect(0, laserY, w, 1);
      ctx.fillStyle = "rgba(242,196,90,0.9)";
      ctx.font = "11px 'IBM Plex Mono',monospace";
      ctx.fillText("NL +" + (laserY / h * 3.2).toFixed(2), 12, laserY - 8);

      /* partículas: chispas de soldadura */
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (!RM) {
          p.y -= p.v; p.x += Math.sin(t / 900 + p.ph) * 0.22;
          const dx = p.x - heroState.px, dy = p.y - heroState.py, d2 = dx * dx + dy * dy;
          if (d2 < 14400) { const d = Math.sqrt(d2) || 1, f = (120 - d) / 120; p.ox += dx / d * f * 2.2; p.oy += dy / d * f * 2.2; }
          p.ox *= 0.92; p.oy *= 0.92;
          if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        }
        const al = 0.35 + 0.55 * Math.abs(Math.sin(t / 700 + p.ph));
        ctx.fillStyle = "rgba(255,214,120," + al.toFixed(2) + ")";
        ctx.shadowColor = "rgba(242,196,90,0.9)"; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(p.x + p.ox, p.y + p.oy, p.r, 0, 6.283); ctx.fill();
      }
      ctx.shadowBlur = 0;
    };

    medir();
    let rz = 0;
    window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(medir, 150); });
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) { heroState.visible = es[0].isIntersecting; }).observe(hero);
    }
    hero.addEventListener("pointermove", function (e) {
      const r = hero.getBoundingClientRect();
      heroState.px = e.clientX - r.left; heroState.py = e.clientY - r.top;
      heroState.tx = (heroState.px / r.width - 0.5) * 2;
      heroState.ty = (heroState.py / r.height - 0.5) * 2;
      hero.style.setProperty("--mx", heroState.tx.toFixed(3));
      hero.style.setProperty("--my", heroState.ty.toFixed(3));
    });
    hero.addEventListener("pointerleave", function () { heroState.px = -999; heroState.py = -999; });
  }, "hero");

  /* ==========================================================
     CINTA (marquee con velocidad ligada al scroll)
     ========================================================== */
  const tracks = [];
  safe(function () {
    const cinta = $("#cinta");
    if (!cinta) return;
    $$(".m-track", cinta).forEach(function (t) {
      const g = t.firstElementChild;
      if (!g) return;
      const dir = parseInt(t.getAttribute("data-dir"), 10) || -1;
      const o = { el: t, g: g, dir: dir, pos: 0, unit: 0 };
      function medir() {
        o.unit = g.getBoundingClientRect().width || g.offsetWidth;
        const necesarios = Math.ceil((vw * 1.2) / Math.max(1, o.unit)) + 1;
        while (t.children.length < Math.max(2, necesarios)) t.appendChild(g.cloneNode(true));
        if (dir > 0 && o.pos === 0) o.pos = -o.unit;
      }
      medir();
      window.addEventListener("load", medir);
      window.addEventListener("resize", medir);
      tracks.push(o);
    });
  }, "cinta");
  const cintaEl = $("#cinta");
  let vSuave = 0;

  function moverCinta(dt) {
    if (RM || !tracks.length) return;
    vSuave = lerp(vSuave, Math.min(Math.abs(scrollVel), 80), 0.08);
    scrollVel *= 0.9;
    if (cintaEl) cintaEl.style.setProperty("--sk", (Math.min(vSuave, 60) * 0.02).toFixed(3) + "deg");
    tracks.forEach(function (o) {
      if (!o.unit) return;
      const base = o.unit / 30; // px por segundo: vuelta en 30 s
      const sp = (base + vSuave * 55) * dt;
      o.pos += o.dir * -1 * sp * -1; // dir -1 → izquierda
      if (o.dir < 0) { if (o.pos <= -o.unit) o.pos += o.unit; if (o.pos > 0) o.pos -= o.unit; }
      else { if (o.pos >= 0) o.pos -= o.unit; if (o.pos < -o.unit) o.pos += o.unit; }
      o.el.style.transform = "translate3d(" + o.pos.toFixed(2) + "px,0,0)";
    });
  }
  /* corrección de signo: dir -1 mueve a la izquierda (pos decrece), dir 1 a la derecha (pos crece) */
  (function () {
    const orig = moverCinta;
    moverCinta = function (dt) {
      if (RM || !tracks.length) return;
      vSuave = lerp(vSuave, Math.min(Math.abs(scrollVel), 80), 0.08);
      scrollVel *= 0.9;
      if (cintaEl) cintaEl.style.setProperty("--sk", (Math.min(vSuave, 60) * 0.02).toFixed(3) + "deg");
      tracks.forEach(function (o) {
        if (!o.unit) return;
        const sp = (o.unit / 30 + vSuave * 55) * dt;
        o.pos += o.dir * sp;
        if (o.pos <= -o.unit) o.pos += o.unit;
        if (o.pos > 0) o.pos -= o.unit;
        o.el.style.transform = "translate3d(" + o.pos.toFixed(2) + "px,0,0)";
      });
    };
    void orig;
  })();

  /* ==========================================================
     CURSOR PERSONALIZADO
     ========================================================== */
  const cur = { x: -100, y: -100, rx: -100, ry: -100, on: false };
  safe(function () {
    if (!FINE || RM || window.innerWidth < 1100) return;
    const dot = $("#curDot"), ring = $("#curRing");
    if (!dot || !ring) return;
    root.classList.add("cursor");
    cur.on = true; cur.dot = dot; cur.ring = ring;
    window.addEventListener("pointermove", function (e) {
      cur.x = e.clientX; cur.y = e.clientY;
      const t = e.target.closest ? e.target.closest("a,button,summary,input,select,textarea,[data-cursor]") : null;
      const ver = t && t.hasAttribute && t.hasAttribute("data-cursor");
      ring.classList.toggle("ver", !!ver);
      ring.classList.toggle("hov", !!t && !ver);
    }, { passive: true });
  }, "cursor");

  /* Efecto imán en CTA */
  safe(function () {
    if (!FINE || RM) return;
    const mags = $$(".magnet");
    window.addEventListener("pointermove", function (e) {
      mags.forEach(function (b) {
        const r = b.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy);
        if (d < Math.max(r.width, 160) * 0.8) {
          b.style.transform = "translate(" + (dx * 0.22).toFixed(1) + "px," + (dy * 0.3).toFixed(1) + "px)";
        } else if (b.style.transform) { b.style.transform = ""; }
      });
    }, { passive: true });
  }, "magnet");

  /* ==========================================================
     BUCLE CONTINUO (hero, cinta, cursor)
     ========================================================== */
  let tPrev = performance.now();
  function bucle(now) {
    const dt = Math.min(0.05, (now - tPrev) / 1000);
    tPrev = now;
    if (!document.hidden) {
      if (heroState.visible && !RM) safe(function () { dibujarHero(now); }, "dibujar");
      safe(function () { moverCinta(dt); }, "cinta");
      if (cur.on) {
        cur.rx = lerp(cur.rx, cur.x, 0.16); cur.ry = lerp(cur.ry, cur.y, 0.16);
        cur.dot.style.transform = "translate3d(" + cur.x + "px," + cur.y + "px,0)";
        cur.ring.style.transform = "translate3d(" + cur.rx + "px," + cur.ry + "px,0)";
      }
    }
    requestAnimationFrame(bucle);
  }
  requestAnimationFrame(bucle);
  if (RM) safe(function () { dibujarHero(0); }, "estatico");

  /* ==========================================================
     MANIFIESTO: palabras que se encienden
     ========================================================== */
  safe(function () {
    const p = $("#manifP");
    if (!p) return;
    const sec = p.closest("[data-scrub]");
    const palabras = [];
    function envolver(nodo) {
      Array.from(nodo.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          const partes = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          partes.forEach(function (s) {
            if (!s) return;
            if (/^\s+$/.test(s)) { frag.appendChild(document.createTextNode(s)); return; }
            const sp = document.createElement("span");
            sp.className = "w"; sp.textContent = s;
            frag.appendChild(sp); palabras.push(sp);
          });
          nodo.replaceChild(frag, n);
        } else if (n.nodeType === 1) envolver(n);
      });
    }
    envolver(p);
    const ems = $$("em", p);
    function actualizar() {
      if (RM) { palabras.forEach(function (w) { w.classList.add("on"); }); ems.forEach(function (e) { e.classList.add("on"); }); return; }
      const pr = clamp(((sec ? sec._p : 1) - 0.18) / 0.4);
      const n = palabras.length;
      palabras.forEach(function (w, i) { w.classList.toggle("on", pr > i / n); });
      ems.forEach(function (e) {
        const ws = $$(".w", e);
        e.classList.toggle("on", ws.length && ws[ws.length - 1].classList.contains("on"));
      });
    }
    fnScroll.push(actualizar);
    actualizar();
  }, "manifiesto");

  /* ==========================================================
     SERVICIOS: apilado con escala y parallax interno
     ========================================================== */
  safe(function () {
    const cards = $$(".svc");
    if (!cards.length) return;
    fnScroll.push(function () {
      cards.forEach(function (c, i) {
        const r = c.getBoundingClientRect();
        const img = $(".svc-foto img", c);
        if (img && !RM) {
          const py = clamp(((r.top + r.height / 2) - vh / 2) / vh, -1, 1) * -30;
          img.style.setProperty("--py", py.toFixed(1) + "px");
        }
        const sig = cards[i + 1];
        if (!sig || RM) { c.style.setProperty("--sp", 0); return; }
        const rs = sig.getBoundingClientRect();
        const sp = clamp(1 - (rs.top - r.top) / r.height);
        c.style.setProperty("--sp", (rs.top < r.top + r.height ? sp : 0).toFixed(3));
      });
    });
  }, "servicios");

  /* ==========================================================
     PROCESO: torre isométrica
     ========================================================== */
  safe(function () {
    const sec = $("#proceso");
    const torre = $("#torre");
    if (!sec || !torre) return;
    const pisos = $$(".piso", torre);
    const pasos = $$(".paso", sec);
    const nl = $("#nlCont");
    const cta = $("#procCta");
    let prevRoof = false;
    const wrap = $("#torreWrap");

    function ver() {
      const pr = RM || !root.classList.contains("js") ? 1 : (sec._p == null ? 1 : sec._p);
      const idx = Math.min(3, Math.floor(pr / 0.2));
      pasos.forEach(function (el, i) { el.classList.toggle("act", i === idx); });
      if (RM || !root.classList.contains("js")) {
        pisos.forEach(function (p) { p.classList.add("on"); });
        if (nl) nl.textContent = "+3.20";
        if (cta) cta.classList.add("show");
        return;
      }
      pisos.forEach(function (p, i) {
        const umbral = i === 4 ? 0.82 : 0.02 + i * 0.2;
        p.classList.toggle("on", pr > umbral);
        if (i < 4) p.classList.toggle("act", pr > umbral && idx === i && pr < 0.82);
      });
      const roof = pr > 0.82;
      if (roof && !prevRoof) {
        const t = pisos[4]; t.classList.remove("flash"); void t.getBoundingClientRect(); t.classList.add("flash");
      }
      prevRoof = roof;
      if (cta) cta.classList.toggle("show", pr > 0.86);
      if (nl) nl.textContent = "+" + (pr * 3.2).toFixed(2);
      const seg = ((pr - 0.02) / 0.2);
      const hk = seg < 0 ? 0 : (seg >= 4.2 ? 0 : seg % 1);
      torre.style.setProperty("--hk", hk.toFixed(3));
    }
    fnScroll.push(ver);
    ver();

    if (FINE && !RM && wrap) {
      wrap.addEventListener("pointermove", function (e) {
        const r = wrap.getBoundingClientRect();
        torre.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
      });
      wrap.addEventListener("pointerleave", function () { torre.style.setProperty("--ry", 0); });
    }
  }, "torre");

  /* ==========================================================
     ETAPAS: comparador obra negra / acabado
     ========================================================== */
  safe(function () {
    const wipe = $("#wipe");
    const sec = $("#etapas");
    const linea = $("#wipeLinea");
    if (!wipe || !sec) return;
    const chips = $$("#chips li");
    let manual = false;
    function poner(w) {
      w = clamp(w);
      wipe.style.setProperty("--w", w.toFixed(4));
      if (linea) linea.setAttribute("aria-valuenow", String(Math.round(w * 100)));
      const umbrales = [0.02, 0.25, 0.5, 0.75];
      chips.forEach(function (c, i) { c.classList.toggle("on", w > umbrales[i]); });
    }
    fnScroll.push(function () {
      if (manual) return;
      if (RM || !root.classList.contains("js")) { poner(1); return; }
      poner(clamp(((sec._p == null ? 1 : sec._p) - 0.3) / 0.35));
    });
    poner(1);
    function desdeEvento(e) {
      const r = wipe.getBoundingClientRect();
      poner(1 - clamp((e.clientX - r.left) / r.width));
    }
    let arr = false;
    wipe.addEventListener("pointerdown", function (e) {
      arr = true; manual = true; wipe.setPointerCapture && wipe.setPointerCapture(e.pointerId); desdeEvento(e);
    });
    wipe.addEventListener("pointermove", function (e) { if (arr) desdeEvento(e); });
    ["pointerup", "pointercancel"].forEach(function (n) { wipe.addEventListener(n, function () { arr = false; }); });
    if (linea) linea.addEventListener("keydown", function (e) {
      const cur0 = parseFloat(wipe.style.getPropertyValue("--w")) || 1;
      if (e.key === "ArrowLeft") { manual = true; poner(cur0 + 0.05); e.preventDefault(); }
      if (e.key === "ArrowRight") { manual = true; poner(cur0 - 0.05); e.preventDefault(); }
      if (e.key === "Home") { manual = true; poner(1); e.preventDefault(); }
      if (e.key === "End") { manual = true; poner(0); e.preventDefault(); }
    });
  }, "etapas");

  /* ==========================================================
     BENTO: spotlight + tilt 3D
     ========================================================== */
  safe(function () {
    if (!FINE || RM) return;
    $$("[data-tilt]").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        card.style.setProperty("--ry", ((x - 0.5) * 12).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - y) * 12).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg");
      });
    });
  }, "bento");

  /* ==========================================================
     GALERÍA: contador, parallax y visor (lightbox con FLIP)
     ========================================================== */
  safe(function () {
    const sec = $("#obra");
    const cards = $$(".g-card", sec);
    if (!sec || !cards.length) return;
    const n = $("#galN");

    fnScroll.push(function () {
      const pin = !RM && root.classList.contains("js") && vw >= 768;
      if (n) {
        let i;
        if (pin) i = Math.min(cards.length, Math.floor((sec._p || 0) * cards.length) + 1);
        else {
          i = 1; let best = 1e9;
          cards.forEach(function (c, k) { const r = c.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - vw / 2); if (d < best) { best = d; i = k + 1; } });
        }
        n.textContent = String(i).padStart(2, "0");
      }
      cards.forEach(function (c) {
        if (RM) return;
        const img = $("img", c);
        const r = c.getBoundingClientRect();
        if (r.right < -100 || r.left > vw + 100) return;
        const px = clamp(((r.left + r.width / 2) - vw / 2) / vw, -1, 1) * -40;
        img.style.setProperty("--px", px.toFixed(1) + "px");
      });
    });
    const vista = $(".gal-vista", sec);
    if (vista) vista.addEventListener("scroll", pedirTick, { passive: true });

    /* Visor */
    const lb = $("#lb"), lbImg = $("#lbImg"), lbCap = $("#lbCap");
    const x = $("#lbX"), prev = $("#lbPrev"), next = $("#lbNext");
    if (!lb) return;
    let idx = 0, ultimoFoco = null, abierto = false;

    function datos(i) {
      const c = cards[i];
      const im = $("img", c);
      return { src: im.getAttribute("src"), alt: im.getAttribute("alt") || "", cap: $(".g-cap", c).textContent.replace("N°", "N° ") };
    }
    function poner(i, animar) {
      idx = (i + cards.length) % cards.length;
      const d = datos(idx);
      lbImg.src = d.src; lbImg.alt = d.alt; lbCap.textContent = d.cap;
      if (animar && !RM && lbImg.animate) lbImg.animate([{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    function abrir(i, desde) {
      ultimoFoco = document.activeElement;
      abierto = true;
      poner(i, false);
      lb.classList.add("abierto"); lb.setAttribute("aria-hidden", "false");
      root.classList.add("lb-open");
      const volar = function () {
        if (RM || !lbImg.animate || !desde) return;
        const a = desde.getBoundingClientRect(), b = lbImg.getBoundingClientRect();
        if (!b.width) return;
        const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top + a.height / 2 - (b.top + b.height / 2);
        lbImg.animate([{ transform: "translate(" + dx + "px," + dy + "px) scale(" + (a.width / b.width) + "," + (a.height / b.height) + ")", borderRadius: "22px" }, { transform: "none", borderRadius: "14px" }], { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" });
      };
      if (lbImg.complete) volar(); else lbImg.onload = volar;
      setTimeout(function () { x.focus(); }, 60);
    }
    function cerrar() {
      if (!abierto) return;
      abierto = false;
      lb.classList.remove("abierto"); lb.setAttribute("aria-hidden", "true");
      root.classList.remove("lb-open");
      if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus({ preventScroll: true });
    }
    cards.forEach(function (c, i) { c.addEventListener("click", function () { abrir(i, $("img", c)); }); });
    x.addEventListener("click", cerrar);
    prev.addEventListener("click", function () { poner(idx - 1, true); });
    next.addEventListener("click", function () { poner(idx + 1, true); });
    lb.addEventListener("click", function (e) { if (e.target === lb) cerrar(); });
    document.addEventListener("keydown", function (e) {
      if (!abierto) return;
      if (e.key === "Escape") cerrar();
      else if (e.key === "ArrowLeft") poner(idx - 1, true);
      else if (e.key === "ArrowRight") poner(idx + 1, true);
      else if (e.key === "Tab") {
        const f = [x, prev, next]; const k = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    let tx = 0;
    lb.addEventListener("touchstart", function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      const d = e.changedTouches[0].clientX - tx;
      if (Math.abs(d) > 50) poner(idx + (d < 0 ? 1 : -1), true);
    }, { passive: true });
  }, "galeria");

  /* ==========================================================
     ACORDEÓN (uno abierto a la vez)
     ========================================================== */
  safe(function () {
    const qs = $$("#acordeon details");
    qs.forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) qs.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
  }, "acordeon");

  /* ==========================================================
     FORMULARIO → WHATSAPP
     ========================================================== */
  safe(function () {
    const f = $("#formWa");
    if (!f) return;
    const nombre = $("#f-nombre"), err = $("#e-nombre"), ok = $("#formOk");
    nombre.addEventListener("input", function () { err.textContent = ""; nombre.classList.remove("inv"); nombre.removeAttribute("aria-invalid"); });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      const n = nombre.value.trim();
      if (!n) {
        err.textContent = "Escribe tu nombre para que sepamos con quién hablamos.";
        nombre.classList.add("inv"); nombre.setAttribute("aria-invalid", "true"); nombre.focus();
        return;
      }
      if (!WHATSAPP_NUMERO) { ok.textContent = "Por ahora escríbenos por teléfono: 56 1857 4081."; return; }
      const serv = $("#f-serv").value;
      const zona = $("#f-zona").value.trim();
      const msg = $("#f-msg").value.trim();
      let t = "Hola, soy " + n + ". Me interesa " + serv.toLowerCase();
      t += zona ? " en " + zona + "." : ".";
      if (msg) t += " " + msg.replace(/[.\s]+$/, "") + ".";
      t += " Vi la página de Constructora Duran.";
      ok.textContent = "Abriendo WhatsApp…";
      const url = waUrl(t);
      const w = window.open(url, "_blank", "noopener");
      if (!w) window.location.href = url;
    });
  }, "form");

  /* ==========================================================
     VOLVER ARRIBA
     ========================================================== */
  safe(function () {
    const b = $("#subir");
    if (b) b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" }); });
  }, "subir");

  /* Cierra la lista si cambia el tamaño y refresca todo */
  window.addEventListener("orientationchange", function () { setTimeout(pedirTick, 300); });
  setTimeout(pedirTick, 600);
})();
