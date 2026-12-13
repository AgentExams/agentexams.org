// The preview is an opaque sandbox. Only its srcdoc gets the screen palette.
// Keep the source record, download bytes, sandbox and print rules intact.
(() => {
  const sheet = document.querySelector('#view iframe');
  if (!sheet) return;
  const root = document.documentElement;
  const style = `<style id="ae-sheet-theme" media="screen">
    :root { color-scheme: dark; background: #11192a; scrollbar-color: #48627d #11192a; }
    body { color: #e4eaf5; background: #11192a; }
    h1, h2, h3, b, strong { color: #f7f8ff; }
    .sub, .small, td.note, th.note { color: #b6c4db; }
    code, a { color: #84e5da; }
    .cut { border-color: #475876; }
    .scroll { scrollbar-width: thin; }
    th, td { border-color: #4b5d77; }
    th { background: #23334b; color: #d4e6ff; }
    td.fill { background: #45371f; border-color: #af8d50; color: #ffdc9a; }
    ::selection { background: #23645e; color: white; }
    @media (max-width: 560px) {
      body { padding: 17px 16px; overflow-wrap: anywhere; }
      h1 { font-size: 20px; line-height: 1.28; }
    }
  </style>`;
  const update = () => {
    const current = sheet.getAttribute('srcdoc');
    if (!current) return;
    const source = current.replace(style, '');
    const next = root.dataset.aeTheme === 'dark'
      ? source.replace('</head>', style + '</head>')
      : source;
    if (next !== current) sheet.srcdoc = next;
  };
  const observer = new MutationObserver(update);
  observer.observe(sheet, { attributes: true, attributeFilter: ['srcdoc'] });
  observer.observe(root, { attributes: true, attributeFilter: ['data-ae-theme'] });
  update();
})();
