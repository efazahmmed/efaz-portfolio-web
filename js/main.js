/**
 * Main UI controller for Efaz Ahmmed Asfi's Cyber Architect 3D portfolio.
 * Coordinates 3D scene controls, filters, tilt physics, modals, and command palette.
 */
(function (global, doc) {
  'use strict';

  var Data = global.PortfolioData;
  if (!Data) return;

  var appState = {
    projectFilter: 'all',
    skillFilter: null,
    skillCategory: 'all',
    selectedSkill: null,
    timelineFilter: 'all',
    activeBeacon: null,
    cmdIndex: 0
  };

  var sceneApi = null;

  function $(sel, root) {
    return (root || doc).querySelector(sel);
  }

  function $all(sel, root) {
    return Array.prototype.slice.call((root || doc).querySelectorAll(sel));
  }

  function initThemeToggle() {
    var root = doc.documentElement;
    var buttons = $all('[data-theme-toggle]');
    var themeMeta = $('meta[name="theme-color"]');
    var fallbackTimer;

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
        var icon = $('[data-theme-icon]', button);
        var label = $('[data-theme-label]', button);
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
        themeMeta.setAttribute('content', isLight ? '#f4f6ff' : '#080711');
      }
      if (persist) {
        try {
          global.localStorage.setItem('portfolio-theme', isLight ? 'light' : 'dark');
        } catch (e) {}
      }
    }

    applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';

        if (doc.startViewTransition) {
          doc.startViewTransition(function () {
            applyTheme(next, true);
          });
        } else {
          root.classList.add('theme-transitioning');
          applyTheme(next, true);
          global.clearTimeout(fallbackTimer);
          fallbackTimer = global.setTimeout(function () {
            root.classList.remove('theme-transitioning');
          }, 520);
        }
        showToast(next === 'light' ? 'Light theme enabled' : 'Dark theme enabled');
      });
    });
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    var root = $('#toast-root');
    if (!root) return;
    var el = doc.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    root.appendChild(el);
    global.setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2600);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(function () {
          showToast(successMsg || 'Copied: ' + text);
        })
        .catch(function () {
          fallbackCopy(text, successMsg);
        });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    doc.body.appendChild(ta);
    ta.select();
    try {
      doc.execCommand('copy');
      showToast(successMsg || 'Copied: ' + text);
    } catch (e) {
      showToast('Copy not permitted by browser.');
    }
    doc.body.removeChild(ta);
  }

  /* ------------------------------------------------------------------------
     Hero, Highlights, Languages, Role Typer & 3D Beacons
     ------------------------------------------------------------------------ */
  function renderProfileSections() {
    var summaryEl = $('#hero-summary');
    if (summaryEl) summaryEl.textContent = Data.PROFILE.summary;

    var highlightsEl = $('#highlights-grid');
    if (highlightsEl) {
      highlightsEl.innerHTML = Data.PROFILE.highlights
        .map(function (h) {
          return (
            '<div class="glass-panel tilt-card highlight-card">' +
            '<span class="highlight-card__value">' +
            esc(h.value) +
            '</span>' +
            '<span class="highlight-card__label">' +
            esc(h.label) +
            '</span>' +
            '<span class="highlight-card__detail">' +
            esc(h.detail) +
            '</span>' +
            '</div>'
          );
        })
        .join('');
    }
  }

  function initRoleTyper() {
    var target = $('#role-typer');
    if (!target) return;
    var roles = Data.PROFILE.headlineRoles;
    var prefersReduced =
      global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      target.textContent = roles.join(' · ');
      return;
    }

    var roleIdx = 0;
    var charIdx = roles[0].length;
    var deleting = false;

    function tick() {
      var word = roles[roleIdx];
      if (!deleting) {
        charIdx++;
        target.textContent = word.slice(0, charIdx);
        if (charIdx >= word.length) {
          deleting = true;
          global.setTimeout(tick, 1800);
          return;
        }
        global.setTimeout(tick, 52);
      } else {
        charIdx--;
        target.textContent = word.slice(0, Math.max(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          roleIdx = (roleIdx + 1) % roles.length;
          global.setTimeout(tick, 280);
          return;
        }
        global.setTimeout(tick, 28);
      }
    }

    global.setTimeout(function () {
      deleting = true;
      tick();
    }, 2000);
  }

  function renderBeaconSelector() {
    var sel = $('#beacon-selector');
    if (!sel) return;
    sel.innerHTML = Data.BEACONS_3D.map(function (b) {
      return (
        '<button type="button" class="beacon-chip" data-beacon-pick="' +
        esc(b.id) +
        '" role="tab">' +
        esc(b.label) +
        '</button>'
      );
    }).join('');

    sel.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-beacon-pick]');
      if (!btn || !sceneApi) return;
      sceneApi.selectBeacon(btn.getAttribute('data-beacon-pick'));
    });

    var pulseBtn = $('#btn-beacon-pulse');
    if (pulseBtn) {
      pulseBtn.addEventListener('click', function () {
        if (sceneApi) sceneApi.emitPulse();
      });
    }

    var jumpBtn = $('#btn-beacon-jump');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', function () {
        var b = appState.activeBeacon;
        if (!b) return;
        if (b.targetSection === '#projects' && b.filter) {
          setSkillFilter(null);
          setProjectFilter(b.filter);
        } else if (b.targetSection === '#timeline' && b.filter) {
          setTimelineFilter(b.filter);
        }
        var target = $(b.targetSection);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }

  function updateBeaconInspector(beacon) {
    appState.activeBeacon = beacon;
    var sub = $('#beacon-sublabel');
    var title = $('#beacon-title');
    var jump = $('#btn-beacon-jump');

    if (sub) sub.textContent = beacon.sublabel;
    if (title) title.textContent = beacon.label;
    if (jump) jump.hidden = false;

    $all('[data-beacon-pick]').forEach(function (el) {
      el.classList.toggle('is-active', el.getAttribute('data-beacon-pick') === beacon.id);
    });
  }

  /* ------------------------------------------------------------------------
     Projects Grid, Filters & Detail Modal
     ------------------------------------------------------------------------ */
  function setProjectFilter(filter) {
    appState.projectFilter = filter;
    $all('[data-project-filter]').forEach(function (btn) {
      var active = btn.getAttribute('data-project-filter') === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    renderProjects();
  }

  function setSkillFilter(skill) {
    appState.skillFilter = skill;
    var banner = $('#active-skill-filter-bar');
    var nameEl = $('#active-skill-name');
    if (banner && nameEl) {
      banner.hidden = !skill;
      nameEl.textContent = skill || '';
    }
    renderProjects();
  }

  function renderProjects() {
    var grid = $('#projects-grid');
    if (!grid) return;

    var items = Data.PROJECTS.filter(function (p) {
      var catOk = appState.projectFilter === 'all' || p.category === appState.projectFilter;
      var skillOk =
        !appState.skillFilter ||
        p.skills.indexOf(appState.skillFilter) !== -1 ||
        p.stack.indexOf(appState.skillFilter) !== -1;
      return catOk && skillOk;
    });

    if (items.length === 0) {
      grid.innerHTML =
        '<div class="glass-panel project-card" style="grid-column:1/-1">' +
        '<h3>No projects match this filter combination</h3>' +
        '<p class="project-card__summary">Try clearing the active skill filter or switching back to All projects.</p>' +
        '<div><button type="button" class="btn btn--outline btn--sm" id="btn-empty-reset">Reset Filters</button></div>' +
        '</div>';
      var resetBtn = $('#btn-empty-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          setSkillFilter(null);
          setProjectFilter('all');
        });
      }
      return;
    }

    grid.innerHTML = items
      .map(function (p) {
        var statusClass =
          p.statusType === 'live'
            ? 'status-tag--live'
            : p.statusType === 'ongoing'
            ? 'status-tag--ongoing'
            : '';

        var linkMarkup = p.url
          ? '<a class="btn-link" href="' +
            esc(p.url) +
            '" target="_blank" rel="noopener noreferrer">Live Site &nearr;</a>'
          : '<span class="eyebrow-label">' + esc(p.categoryLabel) + '</span>';

        return (
          '<article class="glass-panel tilt-card project-card">' +
          '<div class="project-card__top">' +
          '<div class="project-glyph">' +
          esc(p.accentGlyph) +
          '</div>' +
          '<span class="status-tag ' +
          statusClass +
          '">' +
          esc(p.status) +
          '</span>' +
          '</div>' +
          '<h3 class="project-card__title">' +
          esc(p.title) +
          '</h3>' +
          '<p class="project-card__subtitle">' +
          esc(p.subtitle) +
          '</p>' +
          '<p class="project-card__summary">' +
          esc(p.summary) +
          '</p>' +
          '<div class="project-card__stack">' +
          p.stack
            .map(function (s) {
              return '<span>' + esc(s) + '</span>';
            })
            .join('') +
          '</div>' +
          '<div class="project-card__footer">' +
          linkMarkup +
          '<button type="button" class="btn-mini" data-project-open="' +
          esc(p.id) +
          '">Inspect &rarr;</button>' +
          '</div>' +
          '</article>'
        );
      })
      .join('');

    bindTiltCards(grid);
  }

  function openProjectModal(projectId) {
    var p = Data.PROJECTS.find(function (item) {
      return item.id === projectId;
    });
    if (!p) return;

    var modal = $('#project-modal');
    if (!modal) return;

    $('#modal-category').textContent = p.categoryLabel;
    $('#modal-title').textContent = p.title;
    $('#modal-org').textContent = p.organization;
    $('#modal-summary').textContent = p.summary;

    var statusClass =
      p.statusType === 'live'
        ? 'status-tag--live'
        : p.statusType === 'ongoing'
        ? 'status-tag--ongoing'
        : '';
    $('#modal-status-row').innerHTML =
      '<span class="status-tag ' + statusClass + '">' + esc(p.status) + '</span>';

    $('#modal-highlights').innerHTML = p.highlights
      .map(function (h) {
        return '<li>' + esc(h) + '</li>';
      })
      .join('');

    $('#modal-stack').innerHTML = p.stack
      .map(function (s) {
        return '<span>' + esc(s) + '</span>';
      })
      .join('');

    var footer = $('#modal-footer');
    footer.innerHTML = '';
    if (p.url) {
      var a = doc.createElement('a');
      a.className = 'btn btn--primary btn--sm';
      a.href = p.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = (p.urlLabel || 'Open Platform') + ' ↗';
      footer.appendChild(a);
    }

    var closeAction = doc.createElement('button');
    closeAction.type = 'button';
    closeAction.className = 'btn btn--outline btn--sm';
    closeAction.textContent = 'Close';
    closeAction.addEventListener('click', closeProjectModal);
    footer.appendChild(closeAction);

    modal.hidden = false;
    doc.body.style.overflow = 'hidden';
    var closeBtn = $('#btn-modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeProjectModal() {
    var modal = $('#project-modal');
    if (modal) modal.hidden = true;
    doc.body.style.overflow = '';
  }

  /* ------------------------------------------------------------------------
     Interactive Skills Matrix & Inspector
     ------------------------------------------------------------------------ */
  function renderSkills() {
    var tabsEl = $('#skills-tabs');
    var groupsEl = $('#skills-groups-container');
    if (!tabsEl || !groupsEl) return;

    var tabDefs = [{ id: 'all', label: 'All Skills' }].concat(
      Data.SKILL_GROUPS.map(function (g) {
        return { id: g.id, label: g.label };
      })
    );

    tabsEl.innerHTML = tabDefs
      .map(function (tab) {
        var active = appState.skillCategory === tab.id;
        return (
          '<button type="button" class="filter-btn' +
          (active ? ' is-active' : '') +
          '" data-skill-cat="' +
          esc(tab.id) +
          '" role="tab" aria-selected="' +
          (active ? 'true' : 'false') +
          '">' +
          esc(tab.label) +
          '</button>'
        );
      })
      .join('');

    var visibleGroups = Data.SKILL_GROUPS.filter(function (g) {
      return appState.skillCategory === 'all' || g.id === appState.skillCategory;
    });

    groupsEl.innerHTML = visibleGroups
      .map(function (g) {
        return (
          '<div class="skill-group">' +
          '<h3 class="skill-group__title">' +
          esc(g.label) +
          '</h3>' +
          '<div class="skill-chips">' +
          g.items
            .map(function (skill) {
              var selected = appState.selectedSkill === skill;
              return (
                '<button type="button" class="skill-chip' +
                (selected ? ' is-selected' : '') +
                '" data-skill-select="' +
                esc(skill) +
                '">' +
                esc(skill) +
                '</button>'
              );
            })
            .join('') +
          '</div>' +
          '</div>'
        );
      })
      .join('');
  }

  function selectSkill(skill) {
    appState.selectedSkill = skill;
    renderSkills();

    var titleEl = $('#skill-inspector-title');
    var matchesEl = $('#skill-inspector-projects');
    var filterBtn = $('#btn-filter-by-skill');

    var matches = Data.PROJECTS.filter(function (p) {
      return p.skills.indexOf(skill) !== -1 || p.stack.indexOf(skill) !== -1;
    });

    if (titleEl) titleEl.textContent = skill;

    if (matchesEl) {
      matchesEl.innerHTML =
        matches.length > 0
          ? matches
              .map(function (p) {
                return (
                  '<button type="button" class="skill-match-item" data-project-open="' +
                  esc(p.id) +
                  '">' +
                  '<div><strong>' +
                  esc(p.title) +
                  '</strong><small>' +
                  esc(p.subtitle) +
                  '</small></div>' +
                  '<span class="eyebrow-label">Open &rarr;</span>' +
                  '</button>'
                );
              })
              .join('')
          : '';
    }

    if (filterBtn) {
      filterBtn.hidden = matches.length === 0;
    }

    if (sceneApi) sceneApi.emitPulse();
  }

  /* ------------------------------------------------------------------------
     Timeline (Experience, Leadership & Education)
     ------------------------------------------------------------------------ */
  function setTimelineFilter(filter) {
    appState.timelineFilter = filter;
    $all('[data-timeline-filter]').forEach(function (btn) {
      var active = btn.getAttribute('data-timeline-filter') === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    renderTimeline();
  }

  function renderTimeline() {
    var list = $('#timeline-list');
    if (!list) return;

    var items = Data.TIMELINE.filter(function (entry) {
      return appState.timelineFilter === 'all' || entry.type === appState.timelineFilter;
    });

    list.innerHTML = items
      .map(function (item) {
        var bulletsHtml =
          item.bullets && item.bullets.length
            ? '<ul class="timeline-bullets">' +
              item.bullets
                .map(function (b) {
                  return '<li>' + esc(b) + '</li>';
                })
                .join('') +
              '</ul>'
            : '';

        return (
          '<article class="glass-panel timeline-item">' +
          '<div class="timeline-item__head">' +
          '<span class="timeline-badge">' +
          esc(item.badge) +
          '</span>' +
          '<span class="timeline-period">' +
          esc(item.period) +
          '</span>' +
          '</div>' +
          '<h3>' +
          esc(item.title) +
          '</h3>' +
          '<p class="timeline-org">' +
          esc(item.organization) +
          '</p>' +
          bulletsHtml +
          '</article>'
        );
      })
      .join('');
  }

  /* ------------------------------------------------------------------------
     3D Tilt Cards & Custom Cursor
     ------------------------------------------------------------------------ */
  function bindTiltCards(scope) {
    var prefersReduced =
      global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer =
      global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (prefersReduced || !finePointer) return;

    $all('.tilt-card', scope).forEach(function (card) {
      if (card.dataset.tiltBound === '1') return;
      card.dataset.tiltBound = '1';

      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var rx = ((y / rect.height) - 0.5) * -7;
        var ry = ((x / rect.width) - 0.5) * 7;
        card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
        card.style.setProperty('--ry', ry.toFixed(2) + 'deg');
        card.style.setProperty('--mx', x.toFixed(1) + 'px');
        card.style.setProperty('--my', y.toFixed(1) + 'px');
      });

      card.addEventListener('mouseleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  function initPortraitDepth() {
    var stage = $('.hero-stage-ui');
    var finePointer =
      global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var prefersReduced =
      global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!stage || !finePointer || prefersReduced) return;

    stage.addEventListener(
      'pointermove',
      function (e) {
        var rect = stage.getBoundingClientRect();
        var x = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        var y = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        stage.style.setProperty('--portrait-tilt-x', (y * -9).toFixed(2) + 'deg');
        stage.style.setProperty('--portrait-tilt-y', (x * 10).toFixed(2) + 'deg');
      },
      { passive: true }
    );

    stage.addEventListener('pointerleave', function () {
      stage.style.setProperty('--portrait-tilt-x', '0deg');
      stage.style.setProperty('--portrait-tilt-y', '0deg');
    });
  }

  function initCustomCursor() {
    var finePointer =
      global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    var dot = $('#cursor-dot');
    var ring = $('#cursor-ring');
    if (!dot || !ring) return;

    var rx = 0;
    var ry = 0;
    var tx = 0;
    var ty = 0;

    global.addEventListener(
      'mousemove',
      function (e) {
        doc.body.classList.add('has-cursor-active');
        tx = e.clientX;
        ty = e.clientY;
        dot.style.left = tx + 'px';
        dot.style.top = ty + 'px';
        doc.body.style.setProperty('--pointer-x', ((tx / global.innerWidth) * 100).toFixed(2) + '%');
        doc.body.style.setProperty('--pointer-y', ((ty / global.innerHeight) * 100).toFixed(2) + '%');

        var interactive = e.target.closest('a, button, input, select, textarea, .hero-3d-hitbox');
        doc.body.classList.toggle('is-cursor-hover', Boolean(interactive));
      },
      { passive: true }
    );

    doc.addEventListener('mouseleave', function () {
      doc.body.classList.remove('has-cursor-active');
    });

    function follow() {
      rx += (tx - rx) * 0.22;
      ry += (ty - ry) * 0.22;
      ring.style.left = rx.toFixed(1) + 'px';
      ring.style.top = ry.toFixed(1) + 'px';
      requestAnimationFrame(follow);
    }
    follow();
  }

  /* ------------------------------------------------------------------------
     Scroll Observers (Reveal, Progress, Scrollspy, Timeline Spine)
     ------------------------------------------------------------------------ */
  function initScrollMechanics() {
    var reveals = $all('.reveal');
    if ('IntersectionObserver' in global) {
      var obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var delay = entry.target.getAttribute('data-reveal-delay');
              if (delay) entry.target.style.transitionDelay = delay + 'ms';
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );
      reveals.forEach(function (el) {
        obs.observe(el);
      });
    } else {
      reveals.forEach(function (el) {
        el.classList.add('is-visible');
      });
    }

    var progressBar = $('#scroll-progress-bar');
    var spineFill = $('#timeline-spine-fill');
    var timelineSec = $('#timeline');
    var heroSec = $('#hero');
    var navLinks = $all('.nav-link');
    var sections = navLinks
      .map(function (link) {
        return $('#' + link.getAttribute('data-section'));
      })
      .filter(Boolean);

    function onScroll() {
      var scrollTop = global.scrollY || doc.documentElement.scrollTop;
      if (heroSec) {
        heroSec.classList.toggle('is-scrolled-past', scrollTop > 48);
      }
      var maxScroll = Math.max(1, doc.documentElement.scrollHeight - global.innerHeight);
      if (progressBar) {
        progressBar.style.width = ((scrollTop / maxScroll) * 100).toFixed(2) + '%';
      }

      if (spineFill && timelineSec) {
        var rect = timelineSec.getBoundingClientRect();
        var vh = global.innerHeight;
        var ratio = Math.max(0, Math.min(1, (vh * 0.65 - rect.top) / Math.max(1, rect.height - vh * 0.2)));
        spineFill.style.height = (ratio * 100).toFixed(1) + '%';
      }

      var currentId = sections[0] ? sections[0].id : 'hero';
      sections.forEach(function (sec) {
        if (sec.getBoundingClientRect().top <= 160) {
          currentId = sec.id;
        }
      });
      navLinks.forEach(function (link) {
        link.classList.toggle('is-active', link.getAttribute('data-section') === currentId);
      });
    }

    global.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ------------------------------------------------------------------------
     Studio Drawer, Contact Form & Command Palette
     ------------------------------------------------------------------------ */
  function initStudioDrawer() {
    var studio = $('#theme-studio');
    var toggleBtn = $('#btn-studio-toggle');
    var closeBtn = $('#btn-studio-close');
    var heroFocusBtn = $('#btn-hero-3d-focus');

    function setOpen(open) {
      if (!studio) return;
      studio.hidden = !open;
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        setOpen(studio.hidden);
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        setOpen(false);
      });
    }
    if (heroFocusBtn) {
      heroFocusBtn.addEventListener('click', function () {
        setOpen(true);
        if (sceneApi) sceneApi.emitPulse();
      });
    }

    var motionInput = $('#ctrl-motion');
    var densityInput = $('#ctrl-density');
    var wireInput = $('#ctrl-wireframe');
    var rotateInput = $('#ctrl-autorotate');
    var pulseBtn = $('#btn-studio-pulse');
    var resetBtn = $('#btn-studio-reset');

    if (motionInput) {
      motionInput.addEventListener('input', function () {
        if (sceneApi) sceneApi.setOptions({ motionScale: parseFloat(motionInput.value) });
      });
    }
    if (densityInput) {
      densityInput.addEventListener('input', function () {
        if (sceneApi) sceneApi.setOptions({ particleDensity: parseFloat(densityInput.value) });
      });
    }
    if (wireInput) {
      wireInput.addEventListener('change', function () {
        if (sceneApi) sceneApi.setOptions({ wireframe: wireInput.checked });
      });
    }
    if (rotateInput) {
      rotateInput.addEventListener('change', function () {
        if (sceneApi) sceneApi.setOptions({ autoRotate: rotateInput.checked });
      });
    }
    if (pulseBtn) {
      pulseBtn.addEventListener('click', function () {
        if (sceneApi) sceneApi.emitPulse();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (sceneApi) sceneApi.resetCamera();
        showToast('3D camera reset');
      });
    }
  }

  function initContactForm() {
    var form = $('#contact-form');
    var copyBtn = $('#btn-copy-draft');
    var feedback = $('#form-feedback');

    function buildMessage() {
      var name = ($('#cf-name').value || '').trim();
      var topic = $('#cf-topic').value;
      var msg = ($('#cf-message').value || '').trim();
      if (!name || !msg) {
        if (feedback) {
          feedback.classList.add('is-error');
          feedback.textContent = 'Please enter your name and message before sending or copying.';
        }
        return null;
      }
      if (feedback) {
        feedback.classList.remove('is-error');
        feedback.textContent = '';
      }
      return {
        subject: '[' + topic + '] Portfolio Inquiry from ' + name,
        body: 'Hi Efaz,\n\n' + msg + '\n\nBest regards,\n' + name
      };
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var draft = buildMessage();
        if (!draft) return;
        var mailtoUrl =
          'mailto:' +
          Data.PROFILE.email +
          '?subject=' +
          encodeURIComponent(draft.subject) +
          '&body=' +
          encodeURIComponent(draft.body);
        if (feedback) feedback.textContent = 'Opening your email app with the formatted draft...';
        global.location.href = mailtoUrl;
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var draft = buildMessage();
        if (!draft) return;
        var full = 'To: ' + Data.PROFILE.email + '\nSubject: ' + draft.subject + '\n\n' + draft.body;
        copyText(full, 'Formatted message copied to clipboard');
      });
    }
  }

  function printFullCV() {
    setSkillFilter(null);
    setProjectFilter('all');
    setTimelineFilter('all');
    appState.skillCategory = 'all';
    renderSkills();
    $all('.reveal').forEach(function (el) {
      el.classList.add('is-visible');
    });
    global.print();
  }

  function buildCommandItems() {
    var cmds = [];

    [
      { label: 'Overview', target: '#hero' },
      { label: 'Projects', target: '#projects' },
      { label: 'Skills', target: '#skills' },
      { label: 'Journey', target: '#timeline' },
      { label: 'Contact', target: '#contact' }
    ].forEach(function (nav) {
      cmds.push({
        title: nav.label,
        sub: nav.target,
        tag: 'Section',
        run: function () {
          var el = $(nav.target);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    Data.PROJECTS.forEach(function (p) {
      cmds.push({
        title: p.title,
        sub: p.subtitle,
        tag: 'Project',
        run: function () {
          openProjectModal(p.id);
        }
      });
    });

    cmds.push({
      title: 'Pulse 3D',
      sub: 'Emit energy wave',
      tag: '3D',
      run: function () {
        if (sceneApi) sceneApi.emitPulse();
      }
    });

    cmds.push({
      title: 'Copy Email',
      sub: Data.PROFILE.email,
      tag: 'Copy',
      run: function () {
        copyText(Data.PROFILE.email, 'Copied: ' + Data.PROFILE.email);
      }
    });

    cmds.push({
      title: 'Print CV',
      sub: 'Save as PDF',
      tag: 'CV',
      run: printFullCV
    });

    return cmds;
  }

  function initCommandPalette() {
    var palette = $('#command-palette');
    var input = $('#cmd-input');
    var resultsEl = $('#cmd-results');
    var openBtn = $('#btn-cmd-palette');
    if (!palette || !input || !resultsEl) return;

    var allCommands = buildCommandItems();
    var filtered = allCommands.slice();

    function renderList() {
      if (filtered.length === 0) {
        resultsEl.innerHTML =
          '<li class="cmd-item"><div><span class="cmd-item__title">No matches</span></div></li>';
        return;
      }
      resultsEl.innerHTML = filtered
        .slice(0, 10)
        .map(function (c, i) {
          return (
            '<li><button type="button" class="cmd-item' +
            (i === appState.cmdIndex ? ' is-active' : '') +
            '" data-cmd-idx="' +
            i +
            '">' +
            '<div><span class="cmd-item__title">' +
            esc(c.title) +
            '</span><span class="cmd-item__sub">' +
            esc(c.sub) +
            '</span></div>' +
            '<span class="cmd-item__tag">' +
            esc(c.tag) +
            '</span></button></li>'
          );
        })
        .join('');
    }

    function openPalette() {
      palette.hidden = false;
      input.value = '';
      filtered = allCommands.slice();
      appState.cmdIndex = 0;
      renderList();
      global.setTimeout(function () {
        input.focus();
      }, 20);
    }

    function closePalette() {
      palette.hidden = true;
    }

    function executeActive() {
      var cmd = filtered[appState.cmdIndex];
      if (!cmd) return;
      closePalette();
      cmd.run();
    }

    if (openBtn) openBtn.addEventListener('click', openPalette);

    palette.addEventListener('click', function (e) {
      if (e.target === palette) closePalette();
      var itemBtn = e.target.closest('[data-cmd-idx]');
      if (itemBtn) {
        appState.cmdIndex = parseInt(itemBtn.getAttribute('data-cmd-idx'), 10) || 0;
        executeActive();
      }
    });

    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      filtered = allCommands.filter(function (c) {
        return (
          c.title.toLowerCase().indexOf(q) !== -1 ||
          c.sub.toLowerCase().indexOf(q) !== -1 ||
          c.tag.toLowerCase().indexOf(q) !== -1
        );
      });
      appState.cmdIndex = 0;
      renderList();
    });

    input.addEventListener('keydown', function (e) {
      var visibleCount = Math.min(10, filtered.length);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        appState.cmdIndex = (appState.cmdIndex + 1) % Math.max(1, visibleCount);
        renderList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        appState.cmdIndex = (appState.cmdIndex - 1 + Math.max(1, visibleCount)) % Math.max(1, visibleCount);
        renderList();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeActive();
      } else if (e.key === 'Escape') {
        closePalette();
      }
    });

    doc.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (palette.hidden) openPalette();
        else closePalette();
        return;
      }

      if (e.key === 'Escape') {
        closePalette();
        closeProjectModal();
        var studio = $('#theme-studio');
        if (studio) studio.hidden = true;
        return;
      }

      if (!typing && palette.hidden && e.key === '/') {
        e.preventDefault();
        openPalette();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Global Event Listeners & Boot
     ------------------------------------------------------------------------ */
  function bindGlobalClicks() {
    doc.addEventListener('click', function (e) {
      var copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        copyText(copyBtn.getAttribute('data-copy'));
        return;
      }

      var projFilter = e.target.closest('[data-project-filter]');
      if (projFilter) {
        setProjectFilter(projFilter.getAttribute('data-project-filter'));
        return;
      }

      var projOpen = e.target.closest('[data-project-open]');
      if (projOpen) {
        openProjectModal(projOpen.getAttribute('data-project-open'));
        return;
      }

      var skillCat = e.target.closest('[data-skill-cat]');
      if (skillCat) {
        appState.skillCategory = skillCat.getAttribute('data-skill-cat');
        renderSkills();
        return;
      }

      var skillChip = e.target.closest('[data-skill-select]');
      if (skillChip) {
        selectSkill(skillChip.getAttribute('data-skill-select'));
        return;
      }

      var timelineBtn = e.target.closest('[data-timeline-filter]');
      if (timelineBtn) {
        setTimelineFilter(timelineBtn.getAttribute('data-timeline-filter'));
      }
    });

    var clearSkillBtn = $('#btn-clear-skill-filter');
    if (clearSkillBtn) {
      clearSkillBtn.addEventListener('click', function () {
        setSkillFilter(null);
      });
    }

    var filterBySkillBtn = $('#btn-filter-by-skill');
    if (filterBySkillBtn) {
      filterBySkillBtn.addEventListener('click', function () {
        if (!appState.selectedSkill) return;
        setProjectFilter('all');
        setSkillFilter(appState.selectedSkill);
        var projSection = $('#projects');
        if (projSection) projSection.scrollIntoView({ behavior: 'smooth' });
      });
    }

    var modal = $('#project-modal');
    var modalClose = $('#btn-modal-close');
    if (modalClose) modalClose.addEventListener('click', closeProjectModal);
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeProjectModal();
      });
    }

    var printBtn = $('#btn-print-cv');
    if (printBtn) {
      printBtn.addEventListener('click', printFullCV);
    }

    var mobileBtn = $('#btn-mobile-menu');
    var mobileDrawer = $('#mobile-drawer');
    if (mobileBtn && mobileDrawer) {
      mobileBtn.addEventListener('click', function () {
        var nextHidden = !mobileDrawer.hidden;
        mobileDrawer.hidden = nextHidden;
        mobileBtn.setAttribute('aria-expanded', nextHidden ? 'false' : 'true');
      });

      mobileDrawer.addEventListener('click', function (e) {
        if (e.target.closest('.mobile-nav__link')) {
          mobileDrawer.hidden = true;
          mobileBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  function init() {
    initThemeToggle();
    renderProfileSections();
    renderBeaconSelector();
    renderProjects();
    renderSkills();
    renderTimeline();
    bindGlobalClicks();
    bindTiltCards(doc);
    initPortraitDepth();
    initRoleTyper();
    initCustomCursor();
    initScrollMechanics();
    initStudioDrawer();
    initContactForm();
    initCommandPalette();

    if (global.Portfolio3D) {
      sceneApi = global.Portfolio3D.create({
        canvas: $('#webgl-canvas'),
        overlay: $('#beacon-overlay'),
        hitbox: $('#hero-3d-hitbox'),
        beacons: Data.BEACONS_3D,
        onBeaconSelect: updateBeaconInspector
      });

      if (sceneApi.lowPowerMode) {
        var motionControl = $('#ctrl-motion');
        var densityControl = $('#ctrl-density');
        if (motionControl) motionControl.value = '0.7';
        if (densityControl) densityControl.value = '0.7';
      }
    }

    selectSkill('Python');
    if (Data.BEACONS_3D[0] && sceneApi) {
      sceneApi.selectBeacon(Data.BEACONS_3D[0].id);
    }
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
