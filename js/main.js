/**
 * Main UI controller for Efaz Ahmmed Asfi's portfolio.
 * Coordinates the particle background, filters, tilt effects, modals, and command palette.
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
    cmdIndex: 0
  };

  var particleApi = null;
  var scrollRevealObserver = null;
  var scrollRevealReady = false;

  function $(sel, root) {
    return (root || doc).querySelector(sel);
  }

  function $all(sel, root) {
    return Array.prototype.slice.call((root || doc).querySelectorAll(sel));
  }

  function observeScrollReveals(scope) {
    if (!scrollRevealReady) return;

    $all('[data-scroll-reveal]', scope).forEach(function (el) {
      var delay = el.getAttribute('data-scroll-delay');
      if (delay) el.style.setProperty('--scroll-delay', delay + 'ms');

      if (scrollRevealObserver) {
        scrollRevealObserver.observe(el);
      } else {
        el.classList.add('is-visible');
      }
    });
  }

  function initThemeFeedback() {
    global.addEventListener('portfolio-theme-change', function (event) {
      showToast(event.detail.theme === 'light' ? 'Light theme enabled' : 'Dark theme enabled');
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
     Hero, Highlights, Languages & Role Typer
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

  function initHeroGreeting() {
    var current = $('#hero-greeting-current');
    var next = $('#hero-greeting-next');
    if (!current || !next) return;

    var greetings = ['Hello', 'Hola', 'Bonjour', 'Ciao', 'Namaste'];

    var motionPreference = global.matchMedia
      ? global.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    if (motionPreference && motionPreference.matches) return;

    var currentIndex = 0;
    var transitionDuration = 1050;
    var interval = 3000;

    function renderGreetingCharacters(element, greeting) {
      element.textContent = '';
      Array.from(greeting).forEach(function (character, index) {
        var span = doc.createElement('span');
        span.className = 'hero-title__greeting-character';
        span.style.setProperty('--character-index', index);
        span.textContent = character;
        element.appendChild(span);
      });
    }

    function advanceGreeting() {
      if (motionPreference && motionPreference.matches) return;

      var nextIndex = (currentIndex + 1) % greetings.length;
      renderGreetingCharacters(next, greetings[nextIndex]);
      next.classList.add('is-entering');
      current.classList.add('is-exiting');

      global.setTimeout(function () {
        current.classList.remove('is-exiting');
        next.classList.remove('is-entering');
        current.textContent = greetings[nextIndex];
        next.textContent = '';
        currentIndex = nextIndex;
        if (!motionPreference || !motionPreference.matches) {
          global.setTimeout(advanceGreeting, interval - transitionDuration);
        }
      }, transitionDuration);
    }

    global.setTimeout(advanceGreeting, interval);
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
      .map(function (p, index) {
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
          '<article class="glass-panel project-card" data-project-id="' +
          esc(p.id) +
          '" data-scroll-reveal data-scroll-delay="' +
          ((index % 3) * 90) +
          '">' +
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
          '<div class="project-card__details">' +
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
          '</div>' +
          '</article>'
        );
      })
      .join('');

    observeScrollReveals(grid);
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
  var DEVICON_CDN = 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/';
  var SKILL_LOGO_SOURCES = {
    Java: DEVICON_CDN + 'java/java-original.svg',
    Python: DEVICON_CDN + 'python/python-original.svg',
    C: DEVICON_CDN + 'c/c-original.svg',
    'C++': DEVICON_CDN + 'cplusplus/cplusplus-original.svg',
    JavaScript: DEVICON_CDN + 'javascript/javascript-original.svg',
    HTML5: DEVICON_CDN + 'html5/html5-original.svg',
    CSS3: DEVICON_CDN + 'css3/css3-original.svg',
    React: DEVICON_CDN + 'react/react-original.svg',
    'Node.js': DEVICON_CDN + 'nodejs/nodejs-original.svg',
    Git: DEVICON_CDN + 'git/git-original.svg',
    GitHub: DEVICON_CDN + 'github/github-original.svg',
    Docker: DEVICON_CDN + 'docker/docker-original.svg',
    'Adobe Photoshop': DEVICON_CDN + 'photoshop/photoshop-plain.svg',
    'Adobe Illustrator': DEVICON_CDN + 'illustrator/illustrator-plain.svg',
    'Adobe Premiere Pro': DEVICON_CDN + 'premierepro/premierepro-plain.svg',
    'DaVinci Resolve': 'https://cdn.simpleicons.org/davinciresolve/ffffff',
    'Google Workspace': DEVICON_CDN + 'google/google-original.svg'
  };
  var SKILL_LOGO_SVGS = {
    Microservices:
      '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4"><path d="M24 13v8M24 27v8M13 24h8M27 24h8"/><rect x="18" y="4" width="12" height="9" rx="2"/><rect x="18" y="35" width="12" height="9" rx="2"/><rect x="4" y="18" width="9" height="12" rx="2"/><rect x="35" y="18" width="9" height="12" rx="2"/></g></svg>',
    'Cloud Platforms':
      '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 35h22a8 8 0 0 0 1-16 12 12 0 0 0-23-2 9 9 0 0 0 0 18Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    'Microsoft Office Suite':
      '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="M4 5h18v18H4zM26 5h18v18H26zM4 27h18v18H4zM26 27h18v18H26z"/></svg>'
  };

  function renderSkillLogoCloud() {
    var track = $('#skills-logo-track');
    if (!track || track.childElementCount) return;

    var seenSkills = Object.create(null);
    var skills = [];
    Data.SKILL_GROUPS.forEach(function (group) {
      group.items.forEach(function (skill) {
        if (!seenSkills[skill]) {
          seenSkills[skill] = true;
          skills.push(skill);
        }
      });
    });

    function renderItem(skill) {
      var source = SKILL_LOGO_SOURCES[skill];
      var icon = SKILL_LOGO_SVGS[skill];
      var initials = skill
        .replace(/[+./]/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(function (part) {
          return part.charAt(0);
        })
        .join('')
        .toUpperCase();
      var content;

      if (source) {
        content =
          '<span class="skills-logo-cloud__fallback" aria-hidden="true">' +
          esc(initials) +
          '</span><img class="skills-logo-cloud__icon" src="' +
          esc(source) +
          '" alt="" loading="eager" decoding="async" data-skill-logo="' +
          esc(skill) +
          '">';
      } else if (icon) {
        content = '<span class="skills-logo-cloud__icon">' + icon + '</span>';
      } else {
        console.error('Missing technology logo for "' + skill + '".');
        content =
          '<span class="skills-logo-cloud__fallback skills-logo-cloud__fallback--visible" aria-hidden="true">' +
          esc(initials) +
          '</span>';
      }

      return (
        '<span class="skills-logo-cloud__item" role="listitem" aria-label="' +
        esc(skill) +
        '" title="' +
        esc(skill) +
        '">' +
        content +
        '</span>'
      );
    }

    var itemsMarkup = skills.map(renderItem).join('');
    track.innerHTML =
      '<div class="skills-logo-cloud__group" role="list" aria-label="Technology stack">' +
      itemsMarkup +
      '</div><div class="skills-logo-cloud__group" aria-hidden="true">' +
      itemsMarkup +
      '</div>';

    $all('img[data-skill-logo]', track).forEach(function (image) {
      image.addEventListener(
        'error',
        function () {
          image.hidden = true;
          image.parentElement.classList.add('is-fallback');
          console.error('Unable to load technology logo for "' + image.getAttribute('data-skill-logo') + '".');
        },
        { once: true }
      );
    });
  }

  function renderSkills() {
    var tabsEl = $('#skills-tabs');
    var groupsEl = $('#skills-groups-container');
    if (!tabsEl || !groupsEl) return;
    renderSkillLogoCloud();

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
      .map(function (g, index) {
        return (
          '<div class="skill-group" data-scroll-reveal data-scroll-delay="' +
          (index * 70) +
          '">' +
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

    observeScrollReveals(groupsEl);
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

    if (particleApi) particleApi.emitPulse();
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
      .map(function (item, index) {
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
          '<article class="glass-panel timeline-item" data-scroll-reveal data-scroll-delay="' +
          ((index % 2) * 100) +
          '">' +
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

    observeScrollReveals(list);
  }

  /* ------------------------------------------------------------------------
     Tilt Cards & Custom Cursor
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
        var rx = ((y / rect.height) - 0.5) * -2.5;
        var ry = ((x / rect.width) - 0.5) * 2.5;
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

        var interactive = e.target.closest('a, button, input, select, textarea');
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
    var reduceMotion =
      global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollRevealReady = true;
    var reveals = $all('.reveal, [data-scroll-reveal]');
    if ('IntersectionObserver' in global && !reduceMotion) {
      scrollRevealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var delay = entry.target.getAttribute('data-reveal-delay');
              var scrollDelay = entry.target.getAttribute('data-scroll-delay');
              if (delay) entry.target.style.setProperty('--scroll-delay', delay + 'ms');
              if (scrollDelay) entry.target.style.setProperty('--scroll-delay', scrollDelay + 'ms');
              entry.target.classList.add('is-visible');
              scrollRevealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14, rootMargin: '0px 0px -7% 0px' }
      );
      reveals.forEach(function (el) {
        scrollRevealObserver.observe(el);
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
    var navLinks = $all('.site-menu__link');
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
    var toggleBtn = $('#btn-particle-toggle');
    var closeBtn = $('#btn-studio-close');
    var particleSettingsBtn = $('#btn-particle-settings');

    function setOpen(open) {
      if (!studio) return;
      studio.hidden = !open;
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (particleSettingsBtn) {
        particleSettingsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }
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
    if (particleSettingsBtn) {
      particleSettingsBtn.addEventListener('click', function () {
        setOpen(true);
        if (particleApi) particleApi.emitPulse();
      });
    }

    var motionInput = $('#ctrl-motion');
    var densityInput = $('#ctrl-density');
    var driftInput = $('#ctrl-drift');
    var pulseBtn = $('#btn-studio-pulse');
    var resetBtn = $('#btn-studio-reset');

    if (motionInput) {
      motionInput.addEventListener('input', function () {
        if (particleApi) particleApi.setOptions({ motionScale: parseFloat(motionInput.value) });
      });
    }
    if (densityInput) {
      densityInput.addEventListener('input', function () {
        if (particleApi) particleApi.setOptions({ particleDensity: parseFloat(densityInput.value) });
      });
    }
    if (driftInput) {
      driftInput.addEventListener('change', function () {
        if (particleApi) particleApi.setOptions({ drift: driftInput.checked });
      });
    }
    if (pulseBtn) {
      pulseBtn.addEventListener('click', function () {
        if (particleApi) particleApi.emitPulse();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (particleApi) particleApi.reset();
        showToast('Particle field reset');
      });
    }
  }

  function initContactSection() {
    var statusPill = $('.contact-status-pill');
    var statusDot = $('.status-dot');
    var ctaLink = $('.contact-intro__link');
    var contactCards = $all('.contact-card');
    var formFields = $all('.form-row input, .form-row select, .form-row textarea');
    var typingHint = $('#form-typing-hint');
    var messageInput = $('#cf-message');

    // Status pill hover: cycle colors
    if (statusPill && statusDot) {
      var colorCycle = false;
      statusPill.addEventListener('mouseenter', function () {
        if (!colorCycle) {
          colorCycle = true;
          statusDot.style.animation = 'color-cycle 1.5s infinite, pulse-dot 2s infinite';
        }
      });
      statusPill.addEventListener('mouseleave', function () {
        colorCycle = false;
        statusDot.style.animation = 'pulse-dot 2s infinite';
      });
    }

    // CTA link hover: emit pulse particles
    if (ctaLink) {
      ctaLink.addEventListener('mouseenter', function () {
        if (typeof particleApi !== 'undefined' && particleApi) {
          particleApi.emitPulse();
        }
      });
    }

    // Contact cards: 3D tilt on hover
    contactCards.forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var rect = card.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        var centerX = rect.width / 2;
        var centerY = rect.height / 2;
        var rotateY = (x - centerX) / centerX * 8;
        var rotateX = (centerY - y) / centerY * 8;
        card.style.transform = 'perspective(1000px) rotateX(' + rotateX + 'deg) rotateY(' + rotateY + 'deg) scale(1.02)';
      });
      card.addEventListener('mouseleave', function () {
        card.style.transform = '';
      });
    });

    // Form field focus interactions
    formFields.forEach(function (field) {
      field.addEventListener('focus', function () {
        field.style.transform = 'scale(1.03)';
        field.style.transition = 'all 300ms cubic-bezier(0.22, 1, 0.36, 1)';
        if (field.id === 'cf-message' && typingHint) {
          typingHint.classList.add('show');
        }
      });
      field.addEventListener('blur', function () {
        field.style.transform = '';
        if (field.id === 'cf-message' && typingHint) {
          typingHint.classList.remove('show');
        }
      });
    });

    // Enhanced typing hint
    if (messageInput && typingHint) {
      messageInput.addEventListener('input', function () {
        var len = messageInput.value.length;
        if (len === 0) {
          typingHint.textContent = 'Type a message to unlock the magic ✨';
        } else if (len < 20) {
          typingHint.textContent = '✍️ Keep going, tell me more...';
        } else if (len < 100) {
          typingHint.textContent = '⚡ Great detail! I love it.';
        } else {
          typingHint.textContent = '🚀 Epic proposal incoming!';
        }
      });
    }

    // Heading micro-interaction: typewriter effect on scroll into view
    var contactIntro = $('#contact');
    var heading = contactIntro ? contactIntro.querySelector('h2') : null;
    if (heading) {
      var originalHTML = heading.innerHTML;
      var hasAnimated = false;
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !hasAnimated) {
            hasAnimated = true;
            heading.style.opacity = '0';
            heading.innerHTML = '';

            var charIdx = 0;
            var currentHTML = '';
            function type() {
              if (charIdx < originalHTML.length) {
                if (originalHTML[charIdx] === '<') {
                  var endTag = originalHTML.indexOf('>', charIdx);
                  currentHTML += originalHTML.slice(charIdx, endTag + 1);
                  charIdx = endTag + 1;
                } else {
                  currentHTML += originalHTML[charIdx];
                  charIdx++;
                }
                heading.innerHTML = currentHTML;
                setTimeout(type, 30);
              }
            }

            setTimeout(function () {
              heading.style.transition = 'opacity 400ms ease';
              heading.style.opacity = '1';
              type();
            }, 200);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.3 });
      observer.observe(contactIntro);
    }
  }

  function initContactForm() {
    var form = $('#contact-form');
    var copyBtn = $('#btn-copy-draft');
    var feedback = $('#form-feedback');
    var topicSelect = $('#cf-topic');
    var messageInput = $('#cf-message');
    var vibePills = $all('.vibe-pill');
    var typingHint = $('#form-typing-hint');

    function buildMessage() {
      var name = ($('#cf-name').value || '').trim();
      var topic = topicSelect.value;
      var msg = (messageInput.value || '').trim();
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

    function syncVibePill() {
      if (!topicSelect || vibePills.length === 0) return;
      vibePills.forEach(function (pill) {
        if (pill.dataset.topic === topicSelect.value) {
          vibePills.forEach(function (p) { return p.classList.remove('active'); });
          pill.classList.add('active');
        }
      });
    }

    if (vibePills.length > 0) {
      vibePills.forEach(function (pill) {
        pill.addEventListener('click', function () {
          vibePills.forEach(function (p) { return p.classList.remove('active'); });
          pill.classList.add('active');
          if (topicSelect) {
            topicSelect.value = pill.dataset.topic;
            showToast('Topic updated: ' + pill.dataset.topic);
          }
        });
      });
    }

    if (topicSelect) {
      topicSelect.addEventListener('change', syncVibePill);
      syncVibePill();
    }

    if (messageInput && typingHint) {
      messageInput.addEventListener('input', function () {
        var len = messageInput.value.length;
        if (len === 0) {
          typingHint.textContent = 'Type a message to unlock the magic ✨';
        } else if (len < 20) {
          typingHint.textContent = '✍️ Keep going, tell me more...';
        } else if (len < 100) {
          typingHint.textContent = '⚡ Great detail! I love it.';
        } else {
          typingHint.textContent = '🚀 Epic proposal incoming!';
        }
      });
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

        // Fun feedback
        showToast('✨ Launching message draft!');
        if (typeof particleApi !== 'undefined' && particleApi) {
          particleApi.emitPulse();
        }

        setTimeout(function () {
          global.location.href = mailtoUrl;
        }, 300);
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var draft = buildMessage();
        if (!draft) return;
        var full = 'To: ' + Data.PROFILE.email + '\nSubject: ' + draft.subject + '\n\n' + draft.body;

        // Fun feedback
        if (typeof particleApi !== 'undefined' && particleApi) {
          particleApi.emitPulse();
        }

        copyText(full, 'Formatted message copied to clipboard ✨');

        // Visual feedback on copy button
        copyBtn.classList.add('copied');
        setTimeout(function () {
          copyBtn.classList.remove('copied');
        }, 2000);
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
      { label: 'Journey', target: '#timeline' },
      { label: 'Skills', target: '#skills' },
      { label: 'Projects', target: '#projects' },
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
      title: 'Particle burst',
      sub: 'Scatter the background particles',
      tag: 'Visual',
      run: function () {
        if (particleApi) particleApi.emitPulse();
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

    var menuToggle = $('#btn-mobile-menu');
    var siteMenu = $('#site-menu');
    if (menuToggle && siteMenu) {
      function setMenuOpen(open) {
        menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
        siteMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
        siteMenu.inert = !open;
        siteMenu.classList.toggle('is-open', open);
      }

      menuToggle.addEventListener('click', function () {
        setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
      });

      siteMenu.addEventListener('click', function (e) {
        if (e.target.closest('.site-menu__link')) {
          setMenuOpen(false);
        }
      });

      doc.addEventListener('click', function (e) {
        if (
          menuToggle.getAttribute('aria-expanded') === 'true' &&
          !siteMenu.contains(e.target) &&
          !menuToggle.contains(e.target)
        ) {
          setMenuOpen(false);
        }
      });

      doc.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
          setMenuOpen(false);
          menuToggle.focus();
        }
      });
    }
  }

  function init() {
    initThemeFeedback();
    renderProfileSections();
    renderProjects();
    renderSkills();
    renderTimeline();
    bindGlobalClicks();
    bindTiltCards(doc);
    initHeroGreeting();
    initRoleTyper();
    initCustomCursor();
    initScrollMechanics();
    initStudioDrawer();
    initContactSection();
    initContactForm();
    initCommandPalette();

    initLogoEntrance();

    function initLogoEntrance() {
    var mark = $('#brand__mark');
    var text = $('#brand__text');
    if (!mark || !text) return;

    // Trigger the entrance animations
    mark.classList.add('brand__mark--opened');
    text.classList.add('brand__text--opened');
}

// Make Data available on global for init() to reference
global.PortfolioData = global.PortfolioData || {};

function init() {
    } else {
      particleApi = global.ParticleField.create({
        canvas: $('#particle-canvas')
      });

      if (particleApi.lowPowerMode) {
        var motionControl = $('#ctrl-motion');
        var densityControl = $('#ctrl-density');
        if (motionControl) motionControl.value = '0.7';
        if (densityControl) densityControl.value = '0.7';
      }
    }

    selectSkill('Python');
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window, document);
