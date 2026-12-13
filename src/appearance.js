// Resolve before CSS loads, including when returning from an exercise.
(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'agentexams.appearance.v1';
  const labels = {system:'Follow system', light:'Light', dark:'Dark'};
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const valid = value => Object.prototype.hasOwnProperty.call(labels, value);
  const saved = () => {
    try {
      const value = localStorage.getItem(key);
      return valid(value) ? value : 'system';
    } catch { return 'system'; }
  };
  let mode = saved();
  let volatile = false;
  function apply() {
    const theme = mode === 'system' ? (dark.matches ? 'dark' : 'light') : mode;
    root.dataset.aeMode = mode;
    root.dataset.aeTheme = theme;
    root.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#060818' : '#f9faff';
    for (const item of document.querySelectorAll('.ae-appearance [data-ae-choice]')) {
      const name = item.dataset.aeChoice;
      const checked = name === mode;
      item.setAttribute('aria-checked', String(checked));
      item.tabIndex = checked ? 0 : -1;
      const text = labels[name] + (name === 'system' ? ' (' + themeName() + ')' : '');
      item.setAttribute('aria-label', text);
      item.dataset.hint = text;
    }
  }
  function themeName() { return dark.matches ? 'Dark' : 'Light'; }
  function set(value) {
    if (!valid(value)) return;
    mode = value;
    try {
      if (mode === 'system') localStorage.removeItem(key);
      else localStorage.setItem(key, mode);
      volatile = false;
    } catch { volatile = true; }
    apply();
  }
  window.AETheme = Object.freeze({set});
  apply();
  if (dark.addEventListener) dark.addEventListener('change', apply);
  else dark.addListener(apply);
  addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    if (!volatile) { mode = saved(); apply(); }
  });
  addEventListener('pageshow', () => {
    if (!volatile) mode = saved();
    apply();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const group = document.querySelector('.ae-appearance');
    if (!group) return;
    const buttons = Array.from(group.querySelectorAll('[data-ae-choice]'));
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => set(button.dataset.aeChoice));
      button.addEventListener('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const moves = {ArrowRight:index+1, ArrowLeft:index-1, ArrowDown:index+1, ArrowUp:index-1, Home:0, End:buttons.length-1};
        if (!Object.prototype.hasOwnProperty.call(moves,event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        const next = buttons[(moves[event.key] + buttons.length) % buttons.length];
        next.focus();
        set(next.dataset.aeChoice);
      });
    });
    apply();
  }, {once:true});
})();
