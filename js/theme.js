(function (global, doc) {
  'use strict';

  var root = doc.documentElement;
  var buttons = Array.prototype.slice.call(doc.querySelectorAll('[data-theme-toggle]'));
  var themeMeta = doc.querySelector('meta[name="theme-color"]');
  var fallbackTimer;
  var mobileDevice =
    global.matchMedia &&
    (global.matchMedia('(max-width: 760px)').matches ||
      global.matchMedia('(pointer: coarse)').matches);

  function applyTheme(theme, persist) {
    var isLight = theme === 'light';
    root.setAttribute('data-theme', isLight ? 'light' : 'dark');

    buttons.forEach(function (button) {
      button.setAttribute(
        'aria-label',
        isLight ? 'Switch to dark theme' : 'Switch to light theme'
      );
      button.setAttribute(
        'title',
        isLight ? 'Switch to dark theme' : 'Switch to light theme'
      );

      var icon = button.querySelector('[data-theme-icon]');
      var label = button.querySelector('[data-theme-label]');
      if (icon) icon.textContent = isLight ? '☾' : '☀';
      if (label) {
        if (button.getAttribute('data-theme-label-mode') === 'current') {
          label.textContent = isLight ? 'Light theme' : 'Dark theme';
        } else {
          label.textContent = isLight ? 'Dark' : 'Light';
        }
      }
    });

    if (themeMeta) {
      themeMeta.setAttribute('content', isLight ? '#f3f5ef' : '#0b1719');
    }

    if (persist) {
      try {
        global.localStorage.setItem('portfolio-theme', isLight ? 'light' : 'dark');
      } catch (e) {}
    }
  }

  function notifyThemeChange(theme) {
    global.dispatchEvent(
      new global.CustomEvent('portfolio-theme-change', { detail: { theme: theme } })
    );
  }

  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';

      if (doc.startViewTransition && !mobileDevice) {
        doc.startViewTransition(function () {
          applyTheme(next, true);
          notifyThemeChange(next);
        });
      } else {
        root.classList.add('theme-transitioning');
        applyTheme(next, true);
        notifyThemeChange(next);
        global.clearTimeout(fallbackTimer);
        fallbackTimer = global.setTimeout(function () {
          root.classList.remove('theme-transitioning');
        }, 520);
      }
    });
  });
})(window, document);
