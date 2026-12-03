"use client";

import { useEffect, useRef } from "react";
import styles from "./GlowContactButton.module.css";

const WHATSAPP_URL =
  "https://wa.me/393756072523?text=Ciao%2C%20ti%20volevo%20contattare%20per%20un%20mio%20progetto.";

/**
 * Bottone di contatto luminoso sotto il riquadro di accesso del portale
 * (porta da bottone-glow/index.html). Tre effetti, tutti fermati quando il
 * componente sparisce:
 * - stelline che salgono dentro il bottone quando è acceso;
 * - luce sul bordo che segue il cursore;
 * - linea chiara che gira lungo il bordo, un giro ogni 16 secondi.
 * Sul telefono (nessun mouse) restano solo la linea e l'alone; al tocco il
 * bottone si illumina per un attimo e poi apre WhatsApp.
 * Con "riduci movimento" attivo sul dispositivo gli effetti restano fermi.
 */
export function GlowContactButton() {
  const btnRef = useRef<HTMLAnchorElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const btn = btnRef.current;
    const canvas = canvasRef.current;
    const svg = svgRef.current;
    const ctx = canvas?.getContext("2d");
    if (!btn || !canvas || !svg || !ctx) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const noHover = matchMedia("(hover: none)").matches;
    const frames = new Set<number>();
    const raf = (fn: FrameRequestCallback) => {
      const id = requestAnimationFrame((t) => {
        frames.delete(id);
        fn(t);
      });
      frames.add(id);
      return id;
    };
    const cleanups: (() => void)[] = [];

    // --- Stelline -------------------------------------------------------
    type Star = { x: number; y: number; r: number; vy: number; vx: number; tw: number; ph: number; light: boolean };
    let W = 0;
    let H = 0;
    let stars: Star[] = [];
    let running = false;
    let last = 0;
    let offAt = 0;

    const makeStar = (fromBottom: boolean): Star => ({
      x: Math.random() * W,
      y: fromBottom ? H + Math.random() * 6 : H * (0.25 + 0.75 * Math.sqrt(Math.random())),
      r: 0.45 + Math.random() * Math.random() * 1.5,
      vy: 5 + Math.random() * 14,
      vx: (Math.random() - 0.5) * 3,
      tw: 1.5 + Math.random() * 3,
      ph: Math.random() * Math.PI * 2,
      light: Math.random() < 0.35,
    });

    const draw = (t: number, dt: number) => {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < stars.length; i++) {
        let s = stars[i];
        if (!reduce) {
          s.y -= s.vy * dt;
          s.x += s.vx * dt;
          if (s.y < -3) stars[i] = s = makeStar(true);
        }
        const twinkle = reduce ? 0.8 : 0.45 + 0.55 * Math.sin(t * s.tw + s.ph);
        const fade = Math.min(1, Math.max(0, s.y / H) * 1.6);
        const a = Math.min(1, Math.max(0, twinkle) * (0.45 + 0.75 * fade));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.light ? `rgba(224,122,69,${a})` : `rgba(173,83,48,${a})`;
        ctx.shadowColor = s.light ? "rgba(255,138,61,.6)" : "rgba(224,122,69,.6)";
        ctx.shadowBlur = s.r > 0.9 ? 4 : 0;
        ctx.fill();
      }
    };

    const resizeStars = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round((W * H) / 220) }, () => makeStar(false));
      draw(0, 0);
    };

    const starLoop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(now / 1000, dt);
      if (running || now < offAt) raf(starLoop);
      else last = 0;
    };
    const starsOn = () => {
      if (running) return;
      running = true;
      if (!reduce && !last) raf(starLoop);
    };
    const starsOff = () => {
      running = false;
      offAt = performance.now() + 700;
    };

    // --- Luce sul bordo ---------------------------------------------------
    const RANGE = 90;
    let tx = 0;
    let ty = 0;
    let ti = 0;
    let x = 0;
    let y = 0;
    let i = 0;
    let edgeFrame = 0;

    const apply = () => {
      btn.style.setProperty("--x", `${x.toFixed(1)}px`);
      btn.style.setProperty("--y", `${y.toFixed(1)}px`);
      btn.style.setProperty("--i", i.toFixed(3));
    };
    const tick = () => {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      i += (ti - i) * 0.12;
      apply();
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.3 || Math.abs(ti - i) > 0.004) edgeFrame = raf(tick);
      else {
        x = tx;
        y = ty;
        i = ti;
        apply();
        edgeFrame = 0;
      }
    };
    const kick = () => {
      if (!edgeFrame) edgeFrame = raf(tick);
    };
    const track = (e: PointerEvent) => {
      const r = btn.getBoundingClientRect();
      const k = r.width / btn.offsetWidth || 1;
      const lx = (e.clientX - r.left) / k;
      const ly = (e.clientY - r.top) / k;
      const bw = btn.offsetWidth;
      const bh = btn.offsetHeight;
      const d = Math.hypot(Math.max(-lx, 0, lx - bw), Math.max(-ly, 0, ly - bh));
      tx = lx;
      ty = ly;
      ti = Math.max(0, 1 - d / RANGE);
      if (i === 0 && ti > 0) {
        x = tx;
        y = ty;
      }
      kick();
    };
    const lightOff = () => {
      ti = 0;
      kick();
    };
    const onFocus = () => {
      starsOn();
      tx = btn.offsetWidth / 2;
      ty = 0;
      ti = 1;
      if (!i) {
        x = tx;
        y = ty;
      }
      kick();
    };
    const onBlur = () => {
      starsOff();
      lightOff();
    };

    // --- Linea che gira lungo il bordo -----------------------------------
    const NS = "http://www.w3.org/2000/svg";
    const LEN = 46;
    const STEPS = 44;
    const rects: { el: SVGRectElement; offset: number }[] = [];
    const addRect = (len: number, core: boolean, opacity: number) => {
      const el = document.createElementNS(NS, "rect");
      el.setAttribute("pathLength", "100");
      el.setAttribute("stroke-dasharray", `${len} ${100 - len}`);
      if (core) el.setAttribute("class", styles.core);
      el.style.opacity = String(opacity);
      svg.appendChild(el);
      rects.push({ el, offset: LEN - len });
    };
    for (let k = 1; k <= STEPS; k++) addRect((LEN * k) / STEPS, false, 0.07);
    addRect(3, true, 1);
    cleanups.push(() => rects.forEach((r) => r.el.remove()));

    const fitTrace = () => {
      const w = btn.offsetWidth;
      const h = btn.offsetHeight;
      for (const { el } of rects) {
        el.setAttribute("x", "1");
        el.setAttribute("y", "1");
        el.setAttribute("width", String(Math.max(0, w - 2)));
        el.setAttribute("height", String(Math.max(0, h - 2)));
        el.setAttribute("rx", "7");
        el.setAttribute("ry", "7");
      }
    };
    const placeTrace = (p: number) => {
      for (const { el, offset } of rects) el.style.strokeDashoffset = String(-(p + offset));
    };
    const LAP = 16000;

    // --- Avvio ------------------------------------------------------------
    const resizeObserver = new ResizeObserver(() => {
      resizeStars();
      fitTrace();
    });
    resizeObserver.observe(btn);
    resizeStars();
    fitTrace();
    cleanups.push(() => resizeObserver.disconnect());

    if (reduce) placeTrace(0);
    else {
      const runTrace = (now: number) => {
        placeTrace(((now % LAP) / LAP) * 100);
        raf(runTrace);
      };
      raf(runTrace);
    }

    if (noHover) {
      // Telefono: il bottone resta a riposo (solo la linea sul bordo e
      // l'alone). Al tocco si illumina per un attimo nel punto toccato, poi
      // si apre WhatsApp. Si apre nella stessa scheda perché i telefoni
      // bloccano le nuove schede aperte in ritardo; con "indietro" si torna
      // al login.
      if (!reduce) {
        const FLASH_MS = 450;
        let flashTimer = 0;
        const clearFlash = () => {
          window.clearTimeout(flashTimer);
          btn.classList.remove(styles.flash);
          starsOff();
          lightOff();
        };
        const onClick = (e: MouseEvent) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          if (btn.classList.contains(styles.flash)) return;
          const r = btn.getBoundingClientRect();
          x = tx = e.clientX ? e.clientX - r.left : btn.offsetWidth / 2;
          y = ty = e.clientY ? e.clientY - r.top : 0;
          ti = 1;
          kick();
          btn.classList.add(styles.flash);
          starsOn();
          flashTimer = window.setTimeout(() => {
            window.location.href = WHATSAPP_URL;
            window.setTimeout(clearFlash, 600);
          }, FLASH_MS);
        };
        // Tornando indietro la pagina può essere ripristinata ancora accesa.
        const onPageShow = () => clearFlash();
        btn.addEventListener("click", onClick);
        window.addEventListener("pageshow", onPageShow);
        cleanups.push(() => {
          window.clearTimeout(flashTimer);
          btn.removeEventListener("click", onClick);
          window.removeEventListener("pageshow", onPageShow);
        });
      }
    } else {
      btn.addEventListener("mouseenter", starsOn);
      btn.addEventListener("mouseleave", starsOff);
      window.addEventListener("pointermove", track, { passive: true });
      document.documentElement.addEventListener("pointerleave", lightOff);
      cleanups.push(() => {
        btn.removeEventListener("mouseenter", starsOn);
        btn.removeEventListener("mouseleave", starsOff);
        window.removeEventListener("pointermove", track);
        document.documentElement.removeEventListener("pointerleave", lightOff);
      });
    }
    btn.addEventListener("focus", onFocus);
    btn.addEventListener("blur", onBlur);
    cleanups.push(() => {
      btn.removeEventListener("focus", onFocus);
      btn.removeEventListener("blur", onBlur);
    });

    return () => {
      frames.forEach((id) => cancelAnimationFrame(id));
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <a ref={btnRef} className={styles.btn} href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
      <span className={styles.halo} aria-hidden="true" />
      <span className={styles.aura} aria-hidden="true" />
      <span className={styles.bloom} aria-hidden="true" />
      <span className={styles.inner}>
        <span className={styles.space} aria-hidden="true" />
        <span className={styles.sheen} aria-hidden="true" />
        <canvas ref={canvasRef} className={styles.stars} aria-hidden="true" />
        <span className={styles.label}>
          Ti serve un gestionale online o un sito web? Scrivimi qui: 3756072523 - Jacopo
        </span>
      </span>
      <span className={styles.edgeGlow} aria-hidden="true">
        <span className={styles.edge} />
      </span>
      <span className={styles.edge} aria-hidden="true" />
      <svg ref={svgRef} className={styles.trace} aria-hidden="true" />
    </a>
  );
}
