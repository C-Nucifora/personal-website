// Set the saved preference before the page paints. System uses CSS color-scheme.
(function () {
  const key = "cn-site-theme";
  const root = document.documentElement;
  let preference = "system";
  try {
    const saved = localStorage.getItem(key);
    if (saved === "light" || saved === "dark") preference = saved;
  } catch {
    // Private browsing or file previews can block storage.
  }

  function apply() {
    if (preference === "system") delete root.dataset.theme;
    else root.dataset.theme = preference;
  }

  apply();
  // A painted canvas needs a redraw when the effective colour scheme changes.
  window.watchSiteTheme = (onChange) => {
    const dark = matchMedia("(prefers-color-scheme: dark)");
    let current;
    function sync() {
      const theme = root.dataset.theme || (dark.matches ? "dark" : "light");
      if (theme === current) return;
      current = theme;
      onChange(theme);
    }
    new MutationObserver(sync).observe(root, { attributeFilter: ["data-theme"] });
    dark.addEventListener("change", sync);
    sync();
  };

  document.addEventListener("DOMContentLoaded", () => {
    const picker = document.querySelector("[data-theme-select]");
    if (!picker) return;
    picker.value = preference;
    const describe = () => {
      picker.title = `Change theme (${picker.selectedOptions[0].text})`;
    };
    describe();
    picker.closest("label").hidden = false;
    picker.addEventListener("change", () => {
      preference = picker.value;
      apply();
      describe();
      try {
        localStorage.setItem(key, preference);
      } catch {
        // The selected theme still applies on this page.
      }
    });
  });
})();
