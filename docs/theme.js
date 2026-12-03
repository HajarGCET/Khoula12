(() => {
  const root = document.documentElement;
  const key = 'khoula12-theme';
  try {
    if (localStorage.getItem(key) === 'neon') root.dataset.theme = 'neon';
  } catch {}

  document.addEventListener('DOMContentLoaded', () => {
    const buttons = [...document.querySelectorAll('[data-set-theme]')];
    function update(theme) {
      root.dataset.theme = theme;
      buttons.forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.setTheme === theme));
      });
    }

    update(root.dataset.theme);
    buttons.forEach(button => button.addEventListener('click', () => {
      const theme = button.dataset.setTheme;
      update(theme);
      try { localStorage.setItem(key, theme); } catch {}
    }));
    window.addEventListener('storage', event => {
      if (event.key === key) update(event.newValue === 'neon' ? 'neon' : 'soft');
    });
  });
})();
