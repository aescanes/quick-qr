/**
 * Google Analytics 4 (gtag.js), on the hosted website only, and only after the visitor accepts.
 * Never loaded in the Tauri desktop app, on localhost (except the banner in `npm run dev`, see DEV), or when the browser sends Do Not Track.
 * The choice is stored in localStorage; the footer link "Analytics" reopens the banner.
 */
/** Measurement ID, injected at build time (VITE_GA_ID). Unset means analytics is off. */
const GA_ID = (import.meta.env.VITE_GA_ID as string | undefined)?.trim() ?? "";
const WEB_HOST = "aescanes.github.io";
export const CONSENT_KEY = "quickqr:consent:v1";

export type Consent = "granted" | "denied";

/** True where analytics may exist at all: the hosted site, not the desktop app, no Do Not Track. */
export function analyticsAvailable(host: string, isTauri: boolean, dnt: string | null | undefined, dev = false): boolean {
  return !isTauri && (host === WEB_HOST || dev) && dnt !== "1";
}

/** Reads a stored value; anything unexpected counts as "no choice yet". Never throws. */
export function parseConsent(raw: unknown): Consent | null {
  return raw === "granted" || raw === "denied" ? raw : null;
}

function readConsent(): Consent | null {
  try { return parseConsent(localStorage.getItem(CONSENT_KEY)); } catch { return null; }
}
function writeConsent(c: Consent): void {
  try { localStorage.setItem(CONSENT_KEY, c); } catch { /* storage unavailable: choice lasts for this visit only */ }
}

/** `npm run dev` only: show the banner for testing but never send data to the real property. */
const DEV = import.meta.env.DEV;

let loaded = false;
function loadGa(): void {
  if (loaded) return;
  loaded = true;
  if (DEV) { console.info("[analytics] consent granted; gtag.js not loaded in dev"); return; }
  const w = window as unknown as { dataLayer?: unknown[] };
  const dl = (w.dataLayer = w.dataLayer || []);
  // gtag.js only understands the `arguments` object, not an array, so this must be a plain function.
  function gtag(..._: unknown[]) { dl.push(arguments); }
  gtag("js", new Date());
  gtag("config", GA_ID, { anonymize_ip: true });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
}

function showBanner(): void {
  if (document.getElementById("consent")) return;
  const el = document.createElement("div");
  el.id = "consent";
  el.className = "consent";
  el.setAttribute("role", "region");
  el.setAttribute("aria-label", "Analytics consent");
  el.innerHTML =
    `<p>QuickQR uses Google Analytics to count visits. Your QR content is never sent. Allow it?</p>` +
    `<div class="consent-actions"><button type="button" class="reset-btn" data-c="denied">No thanks</button>` +
    `<button type="button" class="reset-btn consent-yes" data-c="granted">Allow</button></div>`;
  el.addEventListener("click", (e) => {
    const c = parseConsent((e.target as HTMLElement).closest("button")?.dataset.c);
    if (!c) return;
    writeConsent(c);
    if (c === "granted") loadGa();
    el.remove();
  });
  document.body.appendChild(el);
  el.querySelector<HTMLButtonElement>("button")?.focus();
}

export function initAnalytics(): void {
  const w = window as unknown as { __TAURI_INTERNALS__?: unknown };
  if (!GA_ID && !DEV) return;
  if (!analyticsAvailable(location.hostname, !!w.__TAURI_INTERNALS__, navigator.doNotTrack, DEV)) return;
  const choice = readConsent();
  if (choice === "granted") loadGa();
  else if (choice === null) showBanner();
  const link = document.getElementById("analytics-link");
  if (link) {
    link.hidden = false;
    link.addEventListener("click", showBanner);
  }
}
