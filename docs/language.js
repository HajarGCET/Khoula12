(() => {
  const root = document.documentElement;
  const key = 'khoula12-language';
  const strings = [...document.querySelectorAll('[data-en], [data-en-label], [data-en-alt]')].map(node => {
    if (node.dataset.en !== undefined) return {node, ar:node.textContent, en:node.dataset.en};
    const attribute = node.dataset.enLabel !== undefined ? 'aria-label' : 'alt';
    return {node, attribute, ar:node.getAttribute(attribute), en:node.dataset.enLabel ?? node.dataset.enAlt};
  });
  const buttons = [...document.querySelectorAll('[data-language]')];
  function apply(language) {
    root.lang = language;
    root.dir = language === 'en' ? 'ltr' : 'rtl';
    strings.forEach(({node, attribute, ...translations}) => {
      if (attribute) node.setAttribute(attribute, translations[language]);
      else node.textContent = translations[language];
    });
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === language)));
    document.dispatchEvent(new Event('book-language-change'));
  }
  let initial = 'ar';
  try { if (localStorage.getItem(key) === 'en') initial = 'en'; } catch {}
  apply(initial);
  buttons.forEach(button => button.addEventListener('click', () => {
    const language = button.dataset.language;
    if (language === root.lang) return;
    try { localStorage.setItem(key, language); } catch {}
    apply(language);
  }));
})();
