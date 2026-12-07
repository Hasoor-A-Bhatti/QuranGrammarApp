/**
 * Apple G2 Continuous Curvature (Squircle) Geometry Engine
 * ========================================================
 * Implements mathematically exact G2-continuous corners (C2 curvature match:
 * kappa = 0 at straight-edge entry/exit, matching a 45° central circular arc
 * at 22.5° / 67.5° with p = 1.528665 * r — matching Apple iOS/macOS continuous corners).
 *
 * Strategy:
 * - Browsers supporting native CSS `corner-shape: superellipse(1.65)` use pure CSS
 *   (zero JS runtime cost, native border, box-shadow, backdrop-filter, and overflow).
 * - All other browsers (Safari, Firefox, older Chromium) receive live pixel-accurate
 *   G2 `clip-path: path(...)` + crisp G2 hairline border SVG via CSS `::after`
 *   (no wrapper DOM nodes, preserving React reconciliation, flex/grid, and divide-y).
 */

const G2_P = 1.528665;
const G2_P1X = 0.956175;
const G2_P2X = 0.801088;
const G2_P3X = 0.617317;
const G2_P3Y = 0.07612;
const G2_Q1X = 0.372288;
const G2_Q1Y = 0.177614;

const CARD_SELECTOR =
  '.surface-card, .surface-vellum, .jewel-stage, .g2-squircle';

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
}

/**
 * Build an exact closed SVG path string for a rectangle of size (w × h)
 * with Apple G2 continuous corners of nominal radius `r` and optional uniform `inset`.
 */
export function buildAppleG2Path(
  w: number,
  h: number,
  radius: number,
  inset = 0
): string {
  const iw = w - inset * 2;
  const ih = h - inset * 2;
  if (iw <= 0 || ih <= 0) return '';

  const maxR = Math.min(iw, ih) / (2 * G2_P);
  const r = Math.max(0, Math.min(radius - inset * 0.5, maxR));

  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;

  if (r < 0.5) {
    return `M ${fmt(x0)} ${fmt(y0)} H ${fmt(x1)} V ${fmt(y1)} H ${fmt(x0)} Z`;
  }

  const p = G2_P * r;
  const p1 = G2_P1X * r;
  const p2 = G2_P2X * r;
  const p3x = G2_P3X * r;
  const p3y = G2_P3Y * r;
  const q1x = G2_Q1X * r;
  const q1y = G2_Q1Y * r;

  return [
    // Start top edge, moving right toward top-right corner
    `M ${fmt(x0 + p)} ${fmt(y0)}`,
    `L ${fmt(x1 - p)} ${fmt(y0)}`,
    // Top-right G2 corner
    `C ${fmt(x1 - p1)} ${fmt(y0)} ${fmt(x1 - p2)} ${fmt(y0)} ${fmt(x1 - p3x)} ${fmt(y0 + p3y)}`,
    `C ${fmt(x1 - q1x)} ${fmt(y0 + q1y)} ${fmt(x1 - q1y)} ${fmt(y0 + q1x)} ${fmt(x1 - p3y)} ${fmt(y0 + p3x)}`,
    `C ${fmt(x1)} ${fmt(y0 + p2)} ${fmt(x1)} ${fmt(y0 + p1)} ${fmt(x1)} ${fmt(y0 + p)}`,
    // Right edge toward bottom-right corner
    `L ${fmt(x1)} ${fmt(y1 - p)}`,
    // Bottom-right G2 corner
    `C ${fmt(x1)} ${fmt(y1 - p1)} ${fmt(x1)} ${fmt(y1 - p2)} ${fmt(x1 - p3y)} ${fmt(y1 - p3x)}`,
    `C ${fmt(x1 - q1y)} ${fmt(y1 - q1x)} ${fmt(x1 - q1x)} ${fmt(y1 - q1y)} ${fmt(x1 - p3x)} ${fmt(y1 - p3y)}`,
    `C ${fmt(x1 - p2)} ${fmt(y1)} ${fmt(x1 - p1)} ${fmt(y1)} ${fmt(x1 - p)} ${fmt(y1)}`,
    // Bottom edge toward bottom-left corner
    `L ${fmt(x0 + p)} ${fmt(y1)}`,
    // Bottom-left G2 corner
    `C ${fmt(x0 + p1)} ${fmt(y1)} ${fmt(x0 + p2)} ${fmt(y1)} ${fmt(x0 + p3x)} ${fmt(y1 - p3y)}`,
    `C ${fmt(x0 + q1x)} ${fmt(y1 - q1y)} ${fmt(x0 + q1y)} ${fmt(y1 - q1x)} ${fmt(x0 + p3y)} ${fmt(y1 - p3x)}`,
    `C ${fmt(x0)} ${fmt(y1 - p2)} ${fmt(x0)} ${fmt(y1 - p1)} ${fmt(x0)} ${fmt(y1 - p)}`,
    // Left edge toward top-left corner
    `L ${fmt(x0)} ${fmt(y0 + p)}`,
    // Top-left G2 corner
    `C ${fmt(x0)} ${fmt(y0 + p1)} ${fmt(x0)} ${fmt(y0 + p2)} ${fmt(x0 + p3y)} ${fmt(y0 + p3x)}`,
    `C ${fmt(x0 + q1y)} ${fmt(y0 + q1x)} ${fmt(x0 + q1x)} ${fmt(y0 + q1y)} ${fmt(x0 + p3x)} ${fmt(y0 + p3y)}`,
    `C ${fmt(x0 + p2)} ${fmt(y0)} ${fmt(x0 + p1)} ${fmt(y0)} ${fmt(x0 + p)} ${fmt(y0)}`,
    'Z',
  ].join(' ');
}

const TINT_STROKE_MAP: Record<string, string> = {
  'card-tint-emerald': 'rgba(16,185,129,0.24)',
  'card-tint-sky': 'rgba(14,165,233,0.24)',
  'card-tint-amber': 'rgba(245,158,11,0.26)',
  'card-tint-violet': 'rgba(139,92,246,0.24)',
  'card-tint-rose': 'rgba(244,63,94,0.24)',
  'card-tint-teal': 'rgba(20,184,166,0.24)',
};

function buildG2BorderSvgDataUri(
  w: number,
  h: number,
  radius: number,
  outerStroke: string
): string {
  const outerPath = buildAppleG2Path(w, h, radius, 0.5);
  const innerPath = buildAppleG2Path(w, h, radius, 1.5);

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(w)}" height="${fmt(h)}" viewBox="0 0 ${fmt(w)} ${fmt(h)}" fill="none">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="rgba(255,255,255,0.98)"/>` +
    `<stop offset="40%" stop-color="rgba(255,255,255,0.38)"/>` +
    `<stop offset="100%" stop-color="rgba(15,23,42,0.04)"/>` +
    `</linearGradient></defs>` +
    `<path d="${innerPath}" stroke="url(#g)" stroke-width="1"/>` +
    `<path d="${outerPath}" stroke="${outerStroke}" stroke-width="1"/>` +
    `</svg>`;

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function supportsNativeCornerShape(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') {
    return false;
  }
  return (
    CSS.supports('corner-shape', 'superellipse(1.65)') ||
    CSS.supports('corner-shape', 'squircle')
  );
}

function isGlassOrScrollable(el: HTMLElement): boolean {
  if (el.hasAttribute('data-g2-skip')) {
    return true;
  }
  if (el.hasAttribute('data-glass-host') || el.closest('[data-glass-host]') === el) {
    return true;
  }
  // Never clip a container that directly hosts an overhanging WebGL2 LiquidGlass control
  if (el.querySelector(':scope > [data-glass-host], [data-glass-host]')) {
    return true;
  }
  return (
    el.classList.contains('overflow-y-auto') ||
    el.classList.contains('overflow-x-auto') ||
    el.classList.contains('overflow-auto')
  );
}

const lastDims = new WeakMap<HTMLElement, string>();

function applyG2ToElement(el: HTMLElement): void {
  if (isGlassOrScrollable(el)) return;

  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (w < 16 || h < 16) return;

  const style = getComputedStyle(el);
  const rawRadius = parseFloat(style.borderTopLeftRadius) || 0;
  // Skip non-rounded or full pill shapes (radius >= half height)
  if (rawRadius < 8 || rawRadius >= Math.min(w, h) * 0.48) return;

  const key = `${w}x${h}x${Math.round(rawRadius)}`;
  if (lastDims.get(el) === key) return;
  lastDims.set(el, key);

  const clipPath = buildAppleG2Path(w, h, rawRadius, 0);
  el.style.clipPath = `path("${clipPath}")`;

  const isSurface =
    el.classList.contains('surface-card') ||
    el.classList.contains('surface-vellum') ||
    el.classList.contains('jewel-stage');

  if (isSurface) {
    let outerStroke = 'rgba(15,23,42,0.08)';
    for (const [cls, stroke] of Object.entries(TINT_STROKE_MAP)) {
      if (el.classList.contains(cls)) {
        outerStroke = stroke;
        break;
      }
    }
    const borderUri = buildG2BorderSvgDataUri(w, h, rawRadius, outerStroke);
    el.style.setProperty('--g2-border-svg', borderUri);
    el.setAttribute('data-g2-clipped', 'true');
  }
}

/**
 * Initialize Apple G2 continuous curvature curves across all cards & panels.
 * Uses pure CSS `corner-shape` when natively supported; falls back seamlessly
 * to live ResizeObserver-driven G2 Bezier clipping + hairline border SVG otherwise.
 */
export function initAppleG2Curves(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  if (supportsNativeCornerShape()) {
    document.documentElement.classList.add('supports-g2-native');
    return () => {};
  }

  document.documentElement.classList.add('supports-g2-clip');

  const observed = new WeakSet<HTMLElement>();
  let rafId: number | null = null;
  const pending = new Set<HTMLElement>();

  const flush = () => {
    rafId = null;
    pending.forEach((el) => {
      if (el.isConnected) {
        applyG2ToElement(el);
      }
    });
    pending.clear();
  };

  const schedule = (el: HTMLElement) => {
    pending.add(el);
    if (rafId === null) {
      rafId = window.requestAnimationFrame(flush);
    }
  };

  const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      if (entry.target instanceof HTMLElement) {
        schedule(entry.target);
      }
    }
  });

  const trackElement = (el: HTMLElement) => {
    if (observed.has(el) || isGlassOrScrollable(el)) return;
    observed.add(el);
    resizeObserver.observe(el);
    schedule(el);
  };

  const scanRoot = (root: ParentNode) => {
    if (root instanceof HTMLElement && root.matches(CARD_SELECTOR)) {
      trackElement(root);
    }
    const matches = root.querySelectorAll<HTMLElement>(CARD_SELECTOR);
    matches.forEach(trackElement);
  };

  scanRoot(document.body);

  let disposed = false;
  if (document.fonts?.ready) {
    void document.fonts.ready.then(() => {
      if (!disposed) {
        document.querySelectorAll<HTMLElement>(CARD_SELECTOR).forEach((el) => {
          if (!isGlassOrScrollable(el)) schedule(el);
        });
      }
    });
  }

  const mutationObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof HTMLElement) {
          scanRoot(node);
        }
      }
    }
  });

  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });

  return () => {
    disposed = true;
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    resizeObserver.disconnect();
    mutationObserver.disconnect();
  };
}
