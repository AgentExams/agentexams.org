// Scope these overrides to live, same-document workshop frames. The registered
// compressed files and the original bytes used by "Save tool" stay untouched.
(() => {
  'use strict';
  const root = document.documentElement;
  const host = document.getElementById('ed-window');
  const viewer = document.getElementById('ed-viewer');
  if (!host || !viewer) return;
  const cases = new Set((window.__DATA__?.tasks || []).map(t => t.id));
  const attached = new WeakSet();
  const documents = new WeakMap();

  // Twenty workshops use the same native light/dark switch and design tokens.
  const workshop = `
    :root[data-theme=light] {
      --muted:#505b6a;--faint:#596373;
      --sec-a:#225e98;--sec-b:#964420;--sec-c:#236843;--sec-e:#73561a;
    }
    :root[data-theme=dark] {
      --paper:#0a1020;--surface:#121c30;--surface2:#19253c;--sunk:#0c1528;
      --ink:#f0f4ff;--ink2:#d6dff1;--muted:#b6c4dc;--faint:#9fadc7;
      --rule:#394967;--rule2:#283752;
      --blue:#93b8ff;--blue2:#b8d0ff;--blue-line:#3c5890;--blue-wash:#1a2b4b;
      --ok:#7de5b4;--ok-wash:#10362f;--ok-line:#276451;
      --warn:#ffcf84;--warn-wash:#392d20;--warn-line:#705532;
      --err:#ff9f99;--err-wash:#402631;--err-line:#804356;
    }
    :root[data-theme=dark] .btn.pri { color:#08162b;background:#85affc;border-color:#85affc }
    :root[data-theme=dark] .btn.pri:hover:not(:disabled) { color:#08162b;background:#b5ceff;border-color:#b5ceff }
    :root[data-theme=dark] button:focus-visible { outline-color:#80e6d7 }
    :root[data-theme=dark] :is(.tag.dep,.tag.wait,.tag.off,.tag.cx,.tag.cy,.tag.s2,
        .pkg.on .box,.pg .mk,.mk-inline,.rchip.bad .n,#toast.err,.line .tog svg,.bk .tog svg) {
      color:#08162b
    }
    :root[data-theme=dark] :is(.pick,.pc-chip)[aria-pressed=true]:not(.over) {
      background:var(--blue);color:#08162b
    }
    :root[data-theme=dark] .pick.acc[aria-pressed=true]:not(.over) { background:var(--ok) }
    :root[data-theme=dark] .pick.wait[aria-pressed=true]:not(.over) { background:var(--warn) }
    :root[data-theme=dark] .spine .sg .tag { color:white }
  `;

  // The order desk and the delivery log predate the shared workshop controls.
  const orders = `
    :root[data-theme=dark] {
      --g:#7ce4ca;--t:#afc0d8;--b:#344662;--paper:#121d32;--r:#ffad9f;
      color:#f2f6fe;background:#090e20;color-scheme:dark;
    }
    header,.box,dialog { background:var(--paper) }
    button { border-color:var(--b) }
    button:hover:not(:disabled) { background:#22344e }
    button.primary { color:#081829 }
    button.primary:hover:not(:disabled) { background:#a1f6df;color:#081829 }
    button.plain:hover:not(:disabled) { color:#b8f8eb;background:transparent }
    .hero { background:#103d42 }
    .tag,.section.highlight { color:#8fe8c2;background:#123d37 }
    .tag.bad,.section.alert { color:var(--r);background:#432630 }
    .tag.alt { color:#ffd18f;background:#422f1e }
    thead { color:var(--t) }
    td,th,.section,.counter,.total { border-color:var(--b) }
    #batch tr:hover,.badge { background:#1d2c44 }
    #batch tr.current { background:#153740;color:#c1fff1;box-shadow:inset 3px 0 var(--g) }
    textarea { background:#0d1629 }
    .counter input { background:transparent }
    .track .cell { background:#21304b }
    .track .fill { background:#205257 }
    .track .beyond { background:#482d34 }
    .track .end { background:#22695b;color:white }
    .track .end.late { background:#9d392a }
    dialog::backdrop { background:#030713c9 }
    #toast { background:#24404d;box-shadow:0 8px 30px #0007 }
  `;
  const replay = `
    :root[data-theme=dark] {
      color-scheme:dark;--ink:#eff4ff;--muted:#b3c1d9;--line:#344561;
      --paper:#131d32;--back:#090e20;--primary:#97bcff;
      --a-ink:#83e4e6;--b-ink:#ffcf8a;--success:#79e4b4;
      --warning:#ffb89c;--dup:#d1baff;
    }
    header,dialog { background:var(--paper) }
    :is(button,#source,td,th) { border-color:var(--line) }
    button:hover:not(:disabled) { background:#263655;color:#cee2ff;border-color:#657ea7 }
    button.primary { color:#08182b }
    button.primary:hover:not(:disabled) { background:#bdd6ff;color:#08182b;border-color:#bdd6ff }
    :focus-visible { outline-color:#8ecffe }
    #chart-tooltip { background:#20304b;color:var(--ink) }
    .counter b { color:#9caecc }
    .badge,.rev { color:var(--a-ink);background:#113c48 }
    .badge.b,.tenant.b .rev { color:var(--b-ink);background:#413022 }
    .tenant .rev.missing { color:var(--warning);background:#342835;border-color:#cd876a }
    .tenant .rev.pending,.pill.future { color:#c4d3eb;background:#293757 }
    .action-line,.pill.wait,#compare-banner,dialog .alert { color:var(--warning);background:#422b31 }
    .action-line.ready,.pill,dialog .ok { color:var(--success);background:#123831 }
    .pill.dup { color:var(--dup);background:#342b53 }
    .filters,thead th { background:#0e182c;color:var(--muted) }
    .filters button[aria-pressed=true] { background:#2a405e }
    tr[data-step]:hover { background:#1b2c47 }
    tr.current { background:#203655 }
    tr.future td { color:#a0afc7 }
    #compare-banner button { background:#59333a;border-color:#865148 }
    dialog .field :is(input,textarea,select),dialog .file-row { background:var(--back);border-color:var(--line) }
    dialog .error { color:#ffb1a2 }
    dialog::backdrop { background:#020617bd }
  `;

  function eligible(frame) {
    return frame?.parentElement === host && frame.matches('iframe[data-case][srcdoc]:not([src])')
      && cases.has(frame.dataset.case) && frame.contentDocument?.URL === 'about:srcdoc';
  }

  function sync(frame) {
    const theme = root.dataset.aeTheme;
    if ((theme !== 'light' && theme !== 'dark') || !eligible(frame)) return;
    const doc = frame.contentDocument;
    const id = frame.dataset.case;
    if (!doc.head || !doc.body) return;
    let style = documents.get(doc);
    if (!style) {
      style = doc.createElement('style');
      style.media = 'screen';
      doc.head.append(style);
      documents.set(doc, style);
      const toggle = doc.getElementById('btn-theme');
      // Directly bind to the reviewed control. No global message handler, no
      // cross-origin access, and no competing preference in the nested tool.
      toggle?.addEventListener('click', event => {
        if (!event.isTrusted || !viewer.open || frame.hidden || !eligible(frame) ||
            frame.contentDocument !== doc || typeof window.AETheme?.set !== 'function') return;
        event.preventDefault();
        event.stopImmediatePropagation();
        window.AETheme.set(root.dataset.aeTheme === 'dark' ? 'light' : 'dark');
      }, true);
    }
    if (style.dataset.aeApplied === theme && doc.documentElement.dataset.theme === theme) return;
    style.dataset.aeApplied = theme;
    doc.documentElement.setAttribute('data-ae-paint','');
    const palette = id === 'split-order' ? (theme === 'dark' ? orders : ':root { --t:#54615f } .slash { color:var(--t) }')
      : id === 'replay-counters' ? (theme === 'dark' ? replay : '.counter b { color:#9caecc }') : workshop;
    style.textContent = palette + '\n:root[data-ae-paint] * { transition:none!important }';
    doc.documentElement.dataset.theme = theme;
    doc.documentElement.style.colorScheme = theme;
    // Let the new colors reach the screen before restoring hover transitions.
    const win = doc.defaultView;
    win.requestAnimationFrame(() => win.requestAnimationFrame(() => {
      if (style.dataset.aeApplied === theme) doc.documentElement.removeAttribute('data-ae-paint');
    }));
    const toggle = doc.getElementById('btn-theme');
    if (toggle) {
      toggle.title = theme === 'dark' ? 'Use light theme' : 'Use dark theme';
      toggle.setAttribute('aria-label', toggle.title);
    }
    if (!frame.hidden && viewer.open) {
      if (id === 'cover-crop' && win.__TOOL__?.drawCanvas) win.__TOOL__.drawCanvas();
      else win.dispatchEvent(new win.Event('resize'));
    }
  }
  function scan() {
    for (const frame of host.querySelectorAll(':scope > iframe[data-case]')) {
      if (!attached.has(frame)) {
        attached.add(frame);
        frame.addEventListener('load', () => sync(frame));
      }
      sync(frame);
    }
  }
  new MutationObserver(scan).observe(host, {childList:true});
  new MutationObserver(scan).observe(root, {attributes:true,attributeFilter:['data-ae-theme','data-ae-mode']});
  scan();
})();
