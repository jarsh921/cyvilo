"use client";

// Dev-diagnostic overlay for AutoFitText, active only when the URL has
// ?debug=autofit. Lets us pull real on-device measurements off a phone
// that has no way to attach a debugger (no Mac for iOS Safari's Remote
// Web Inspector) -- the "Copy log" button puts the full log on the
// clipboard so it can be pasted back verbatim instead of read off a
// screenshot.

let overlayEl: HTMLDivElement | null = null;
let logEl: HTMLDivElement | null = null;
const lines: string[] = [];

function render() {
  if (!logEl) return;
  logEl.textContent = lines.join("\n");
  logEl.scrollTop = logEl.scrollHeight;
}

function ensureOverlay() {
  if (overlayEl) return;

  overlayEl = document.createElement("div");
  overlayEl.style.cssText =
    "position:fixed;bottom:0;left:0;right:0;max-height:45vh;overflow:auto;" +
    "background:rgba(0,0,0,0.92);color:#4ade80;font:10px/1.4 ui-monospace,monospace;" +
    "z-index:2147483647;padding:8px;white-space:pre-wrap;word-break:break-all;" +
    "box-sizing:border-box;";

  const header = document.createElement("div");
  header.style.cssText = "display:flex;gap:8px;margin-bottom:6px;position:sticky;top:0;";

  const copyBtn = document.createElement("button");
  copyBtn.textContent = "Copy log";
  copyBtn.style.cssText = "font:11px monospace;padding:6px 10px;";
  copyBtn.onclick = () => {
    navigator.clipboard
      ?.writeText(lines.join("\n"))
      .then(
        () => {
          copyBtn.textContent = "Copied!";
          setTimeout(() => (copyBtn.textContent = "Copy log"), 1500);
        },
        () => {
          copyBtn.textContent = "Copy failed - select text below";
        }
      );
  };

  const clearBtn = document.createElement("button");
  clearBtn.textContent = "Clear";
  clearBtn.style.cssText = copyBtn.style.cssText;
  clearBtn.onclick = () => {
    lines.length = 0;
    render();
  };

  header.appendChild(copyBtn);
  header.appendChild(clearBtn);

  logEl = document.createElement("div");

  overlayEl.appendChild(header);
  overlayEl.appendChild(logEl);
  document.body.appendChild(overlayEl);

  log(`ua: ${navigator.userAgent}`);
  log(`viewport: ${window.innerWidth}x${window.innerHeight} dpr:${window.devicePixelRatio}`);
  log(`fonts.status@load: ${document.fonts?.status ?? "n/a"}`);

  window.addEventListener("error", (e) => {
    log(`window.error: ${e.message} @ ${e.filename}:${e.lineno}:${e.colno}`);
  });
  window.addEventListener("unhandledrejection", (e) => {
    log(`unhandledrejection: ${String(e.reason)}`);
  });
}

export function isAutoFitDebugEnabled(): boolean {
  return typeof window !== "undefined" && window.location.search.includes("debug=autofit");
}

export function log(line: string) {
  if (typeof window === "undefined") return;
  ensureOverlay();
  const t = performance.now().toFixed(0).padStart(6, " ");
  lines.push(`[${t}ms] ${line}`);
  if (lines.length > 400) lines.shift();
  render();
}
