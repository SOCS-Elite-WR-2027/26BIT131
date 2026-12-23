(function () {
  'use strict';

  var Data = window.SilverSafeData;
  var State = window.SilverSafeState;
  var Accounts = window.SilverSafeAccounts;
  var Bridge = window.SilverSafeBridge;
  var Icons = window.SilverSafeIcons;

  var appState = State.loadState();
  var activeTab = 'home';
  var activeCategory = 'all';
  var searchQuery = '';
  var onlyBookmarked = false;
  var activeSafetyPanel = 'scam';
  var openGuideId = null;
  var isSpeaking = false;
  var toastTimer = null;
  var quizIndex = 0;
  var quizAnswers = {};

  var SCALES = ['normal', 'large', 'xlarge'];
  var SCALE_LABELS = {
    normal: 'Aa Normal',
    large: 'Aa Large',
    xlarge: 'Aa Extra'
  };

  function el(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hydrateStaticIcons() {
    if (!Icons) return;
    document.querySelectorAll('[data-icon]').forEach(function (node) {
      var name = node.getAttribute('data-icon');
      node.innerHTML = Icons.getIcon(name, 'ui-icon');
    });
  }

  function showToast(message, type) {
    var toast = el('toast');
    if (!toast) return;
    var tone = type === 'success' || type === 'error' ? type : 'info';
    toast.textContent = message;
    toast.className = 'toast toast-' + tone;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.hidden = true;
    }, 2600);
  }

  function persistState() {
    var ok = State.saveState(appState);
    if (!ok) {
      showToast('Could not save changes on this device (storage may be full or blocked).', 'error');
    }
    return ok;
  }

  function setButtonBusy(btn, busy, busyText) {
    if (!btn) return;
    if (busy) {
      btn.setAttribute('aria-busy', 'true');
      btn.disabled = true;
      if (busyText) {
        if (btn.dataset.busyOriginal === undefined) {
          btn.dataset.busyOriginal = btn.innerHTML;
        }
        btn.innerHTML = '<span>' + escapeHtml(busyText) + '</span>';
      }
    } else {
      btn.removeAttribute('aria-busy');
      btn.disabled = false;
      if (btn.dataset.busyOriginal !== undefined) {
        btn.innerHTML = btn.dataset.busyOriginal;
        delete btn.dataset.busyOriginal;
      }
    }
  }

  function applyDisplayPreferences() {
    document.documentElement.setAttribute('data-theme', appState.theme);
    document.documentElement.setAttribute('data-scale', appState.textScale);
    el('text-scale-label').textContent = SCALE_LABELS[appState.textScale] || 'Aa Large';
    if (el('welcome-scale-label')) {
      el('welcome-scale-label').textContent =
        'Text Size: ' + (SCALE_LABELS[appState.textScale] || 'Aa Large');
    }
    el('theme-label').textContent = appState.theme === 'dark' ? 'Light Mode' : 'Dark Mode';
  }

  function renderWelcomeScreen() {
    var ws = el('welcome-screen');
    var shell = document.querySelector('.app-shell');
    if (!ws) return;
    if (window.location.hash === '#dashboard') {
      ws.hidden = true;
      if (shell) shell.hidden = false;
      return;
    }
    ws.hidden = Boolean(appState.hasSeenWelcome);
    if (shell) shell.hidden = !ws.hidden;
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('.tab-view').forEach(function (view) {
      view.classList.toggle('active', view.id === 'view-' + tabName);
    });
    document.querySelectorAll('.nav-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    el('app-main').scrollTop = 0;
  }

  function switchSafetyPanel(panelName) {
    activeSafetyPanel = panelName;
    document.querySelectorAll('.seg-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-safety-panel') === panelName);
    });
    document.querySelectorAll('.safety-panel').forEach(function (panel) {
      panel.classList.toggle('active', panel.id === 'panel-' + panelName);
    });
  }

  function openCategory(categoryId) {
    searchQuery = '';
    var searchInput = el('library-search');
    if (searchInput) searchInput.value = '';
    activeCategory = categoryId;
    onlyBookmarked = false;
    renderLibrary();
    switchTab('library');
  }

  function getCategoryInfo(catId) {
    return (
      Data.CATEGORIES.find(function (c) {
        return c.id === catId;
      }) || { id: catId, label: 'Legal Topic' }
    );
  }

  function renderHome() {
    var dayIdx = new Date().getDate() % Data.LEGAL_GUIDES.length;
    var spotlight = Data.LEGAL_GUIDES[dayIdx] || Data.LEGAL_GUIDES[0];
    el('spotlight-title').textContent = spotlight.title;
    el('spotlight-summary').textContent = spotlight.summary;
    el('btn-open-spotlight').onclick = function () {
      openGuideModal(spotlight.id);
    };
    el('btn-speak-spotlight').onclick = function () {
      speakGuide(spotlight);
    };

    var progress = State.computeChecklistProgress(Data.DOCUMENT_CHECKLIST, appState.checkedDocs);
    el('home-doc-progress').textContent = progress.done + ' of ' + progress.total + ' ready';
    el('home-bookmark-count').textContent = appState.bookmarks.length + ' bookmarked';
    el('home-contact-count').textContent = appState.trustedContacts.length + ' saved';

    if (el('dash-quiz-status')) {
      el('dash-quiz-status').textContent =
        typeof appState.quizBestScore === 'number'
          ? 'Best score: ' + appState.quizBestScore + ' of ' + Data.QUIZ_QUESTIONS.length + ' - Practice again'
          : Data.QUIZ_QUESTIONS.length + ' quick questions to test your safety skills';
    }

    var catGrid = el('home-category-grid');
    catGrid.innerHTML = Data.CATEGORIES.filter(function (c) {
      return c.id !== 'all';
    })
      .map(function (c) {
        return (
          '<button type="button" class="cat-card" data-open-category="' +
          escapeHtml(c.id) +
          '">' +
          '<span class="cat-icon">' +
          Icons.getCategoryIcon(c.id, 'ui-icon') +
          '</span>' +
          '<span>' +
          escapeHtml(c.label) +
          '</span>' +
          '</button>'
        );
      })
      .join('');

    catGrid.querySelectorAll('[data-open-category]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openCategory(btn.getAttribute('data-open-category'));
      });
    });
  }

  function renderLibrary() {
    var chipsRow = el('library-category-chips');
    chipsRow.innerHTML = Data.CATEGORIES.map(function (c) {
      var isActive = activeCategory === c.id;
      return (
        '<button type="button" class="chip-btn ' +
        (isActive ? 'active' : '') +
        '" data-cat="' +
        escapeHtml(c.id) +
        '">' +
        escapeHtml(c.label) +
        '</button>'
      );
    }).join('');

    chipsRow.querySelectorAll('[data-cat]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        activeCategory = chip.getAttribute('data-cat');
        renderLibrary();
      });
    });

    el('btn-filter-bookmarks').classList.toggle('active', onlyBookmarked);

    var filtered = State.filterGuides(Data.LEGAL_GUIDES, {
      category: activeCategory,
      query: searchQuery,
      onlyBookmarked: onlyBookmarked,
      bookmarks: appState.bookmarks
    });

    el('library-count').textContent =
      'Showing ' + filtered.length + (filtered.length === 1 ? ' guide' : ' guides');

    var listEl = el('library-list');
    if (filtered.length === 0) {
      listEl.innerHTML =
        '<div class="card"><p>No guides matched your filter. Try clearing the search box or choosing "All Topics".</p></div>';
      return;
    }

    listEl.innerHTML = filtered
      .map(function (g) {
        var cat = getCategoryInfo(g.category);
        var isSaved = appState.bookmarks.indexOf(g.id) !== -1;
        return (
          '<article class="guide-card">' +
          '  <div class="guide-card-top">' +
          '    <span class="badge">' +
          Icons.getCategoryIcon(g.category) +
          '<span>' +
          escapeHtml(cat.label) +
          '</span></span>' +
          '    <button type="button" class="chip-btn ' +
          (isSaved ? 'active' : '') +
          '" data-toggle-bookmark="' +
          escapeHtml(g.id) +
          '">' +
          (isSaved ? 'Saved' : 'Save') +
          '</button>' +
          '  </div>' +
          '  <h3>' +
          escapeHtml(g.title) +
          '</h3>' +
          '  <p class="law-ref">' +
          escapeHtml(g.lawRef) +
          '</p>' +
          '  <p>' +
          escapeHtml(g.summary) +
          '</p>' +
          '  <div class="card-actions">' +
          '    <button type="button" class="btn btn-primary" data-read-guide="' +
          escapeHtml(g.id) +
          '">' +
          Icons.getIcon('book', 'ui-icon') +
          '<span>Read Steps</span></button>' +
          '    <button type="button" class="btn btn-outline" data-speak-guide="' +
          escapeHtml(g.id) +
          '">' +
          Icons.getIcon('speaker', 'ui-icon') +
          '<span>Listen</span></button>' +
          '  </div>' +
          '</article>'
        );
      })
      .join('');

    listEl.querySelectorAll('[data-read-guide]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openGuideModal(btn.getAttribute('data-read-guide'));
      });
    });

    listEl.querySelectorAll('[data-speak-guide]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var guide = Data.LEGAL_GUIDES.find(function (g) {
          return g.id === btn.getAttribute('data-speak-guide');
        });
        if (guide) speakGuide(guide);
      });
    });

    listEl.querySelectorAll('[data-toggle-bookmark]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-toggle-bookmark');
        appState.bookmarks = State.toggleListItem(appState.bookmarks, id);
        persistState();
        renderLibrary();
        renderHome();
      });
    });
  }

  function renderSafety() {
    var result = State.evaluateScamCheck(Data.SCAM_SCENARIOS, appState.scamAnswers);
    var banner = el('scam-result-banner');
    banner.classList.toggle('danger', result.flaggedCount > 0);
    banner.classList.toggle('neutral', result.flaggedCount === 0);
    el('scam-verdict').textContent = result.verdict;
    el('scam-verdict-sub').textContent =
      result.flaggedCount > 0
        ? result.flaggedCount +
          ' high-risk warning sign(s) detected. Do NOT send money, share OTPs, or sign papers.'
        : 'Tap Yes or No below for instant step-by-step guidance.';

    var qList = el('scam-questions-list');
    qList.innerHTML = Data.SCAM_SCENARIOS.map(function (sc, index) {
      var ans = appState.scamAnswers[sc.id];
      return (
        '<div class="scam-q-card ' +
        (ans === 'yes' ? 'flagged' : '') +
        '">' +
        '  <div><strong>' +
        (index + 1) +
        '.</strong> ' +
        escapeHtml(sc.question) +
        '</div>' +
        '  <div class="row-actions">' +
        '    <button type="button" class="chip-btn ' +
        (ans === 'yes' ? 'active' : '') +
        '" data-scam-id="' +
        escapeHtml(sc.id) +
        '" data-scam-val="yes">Yes, happening</button>' +
        '    <button type="button" class="chip-btn ' +
        (ans === 'no' ? 'active' : '') +
        '" data-scam-id="' +
        escapeHtml(sc.id) +
        '" data-scam-val="no">No</button>' +
        '  </div>' +
        (ans === 'yes'
          ? '<div class="scam-advice"><strong>' +
            escapeHtml(sc.riskLevel) +
            ':</strong> ' +
            escapeHtml(sc.explanation) +
            '<br /><strong>Do this now:</strong> ' +
            escapeHtml(sc.action) +
            '</div>'
          : '') +
        '</div>'
      );
    }).join('');

    qList.querySelectorAll('[data-scam-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-scam-id');
        var val = btn.getAttribute('data-scam-val');
        appState.scamAnswers[id] = val;
        persistState();
        renderSafety();
      });
    });

    var progress = State.computeChecklistProgress(Data.DOCUMENT_CHECKLIST, appState.checkedDocs);
    el('docs-progress-badge').textContent = progress.percent + '%';
    el('docs-progress-bar').style.width = progress.percent + '%';
    el('docs-progress-text').textContent =
      progress.done + ' of ' + progress.total + ' items marked ready';

    var docsEl = el('docs-checklist');
    docsEl.innerHTML = Data.DOCUMENT_CHECKLIST.map(function (item) {
      var checked = appState.checkedDocs.indexOf(item.id) !== -1;
      return (
        '<label class="check-item ' +
        (checked ? 'checked' : '') +
        '">' +
        '  <input type="checkbox" data-doc-id="' +
        escapeHtml(item.id) +
        '" ' +
        (checked ? 'checked' : '') +
        ' />' +
        '  <div>' +
        '    <strong>' +
        escapeHtml(item.title) +
        '</strong>' +
        '    <div class="muted-text">' +
        escapeHtml(item.detail) +
        '</div>' +
        '  </div>' +
        '</label>'
      );
    }).join('');

    docsEl.querySelectorAll('[data-doc-id]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        appState.checkedDocs = State.toggleListItem(
          appState.checkedDocs,
          cb.getAttribute('data-doc-id')
        );
        persistState();
        renderSafety();
        renderHome();
      });
    });
  }

  function renderHelp() {
    var hlEl = el('helplines-list');
    hlEl.innerHTML = Data.HELPLINES.map(function (h) {
      return (
        '<div class="helpline-card">' +
        '  <div class="helpline-head">' +
        '    <strong>' +
        escapeHtml(h.name) +
        '</strong>' +
        '    <span class="helpline-number">' +
        escapeHtml(h.number) +
        '</span>' +
        '  </div>' +
        '  <span class="badge">' +
        escapeHtml(h.hours) +
        '</span>' +
        '  <p class="muted-text">' +
        escapeHtml(h.purpose) +
        '</p>' +
        '  <div class="row-actions">' +
        '    <button type="button" class="btn btn-primary" data-dial="' +
        escapeHtml(h.number) +
        '">' +
        Icons.getIcon('phone', 'ui-icon') +
        '<span>Dial ' +
        escapeHtml(h.number) +
        '</span></button>' +
        '  </div>' +
        '</div>'
      );
    }).join('');

    var tcEl = el('trusted-contacts-list');
    if (appState.trustedContacts.length === 0) {
      tcEl.innerHTML =
        '<div class="card"><p class="muted-text">No trusted contacts saved yet. Add a family member or legal advisor above for quick one-tap calling.</p></div>';
    } else {
      tcEl.innerHTML = appState.trustedContacts
        .map(function (c) {
          return (
            '<div class="contact-card">' +
            '  <div class="helpline-head">' +
            '    <strong>' +
            escapeHtml(c.name) +
            '</strong>' +
            '    <span class="badge">' +
            escapeHtml(c.relation) +
            '</span>' +
            '  </div>' +
            '  <div class="helpline-number">' +
            escapeHtml(c.phone) +
            '</div>' +
            '  <div class="row-actions">' +
            '    <button type="button" class="btn btn-primary" data-dial="' +
            escapeHtml(c.phone) +
            '">' +
            Icons.getIcon('phone', 'ui-icon') +
            '<span>Call</span></button>' +
            '    <button type="button" class="btn btn-outline" data-del-contact="' +
            escapeHtml(c.id) +
            '">Remove</button>' +
            '  </div>' +
            '</div>'
          );
        })
        .join('');
    }

    tcEl.querySelectorAll('[data-del-contact]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-del-contact');
        appState.trustedContacts = appState.trustedContacts.filter(function (c) {
          return c.id !== id;
        });
        persistState();
        renderHelp();
        renderHome();
        showToast('Contact removed.', 'success');
      });
    });

    bindDialButtons();
  }

  function bindDialButtons() {
    document.querySelectorAll('[data-dial]').forEach(function (btn) {
      if (btn.dataset.dialBound) return;
      btn.dataset.dialBound = '1';
      btn.addEventListener('click', function () {
        var num = btn.getAttribute('data-dial');
        Bridge.dialHelpline(num);
      });
    });
  }

  function ensureHomeTab() {
    if (activeTab !== 'home') {
      activeTab = 'home';
      document.querySelectorAll('.tab-view').forEach(function (view) {
        view.classList.toggle('active', view.id === 'view-home');
      });
      document.querySelectorAll('.nav-btn').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === 'home');
      });
    }
  }

    async function speakGuide(guide, triggerBtn) {
    if (isSpeaking) {
      setButtonBusy(triggerBtn, true);
      try {
        await Bridge.stopSpeaking();
      } catch (e) {
        isSpeaking = false;
      }
      setButtonBusy(triggerBtn, false);
      isSpeaking = false;
      updateSpeakButton();
      showToast('Stopped audio.', 'info');
      return;
    }
    var speech = guide.title + '. ' + guide.summary;
    if (guide.rights && guide.rights.length > 0) {
      speech += '. Key rights: ' + guide.rights.join('. ');
    }
    if (guide.steps && guide.steps.length > 0) {
      speech += '. Steps to take: ' + guide.steps.join('. ');
    }
    isSpeaking = true;
    updateSpeakButton();
    setButtonBusy(triggerBtn, true);
    var res;
    try {
      res = await Bridge.speakText(speech);
    } catch (e) {
      res = { ok: false };
    }
    setButtonBusy(triggerBtn, false);
    if (!res.ok) {
      isSpeaking = false;
      updateSpeakButton();
      showToast('Text-to-speech is unavailable on this browser.', 'error');
    } else {
      showToast('Reading guide aloud...', 'info');
    }
  }

  function updateSpeakButton() {
    var label = isSpeaking ? 'Stop Audio' : 'Listen Aloud';
    var btn = el('btn-modal-speak');
    if (btn) {
      btn.innerHTML = Icons.getIcon('speaker', 'ui-icon') + '<span>' + label + '</span>';
    }
    var rightsBtn = el('btn-speak-rights');
    if (rightsBtn) {
      rightsBtn.innerHTML = Icons.getIcon('speaker', 'ui-icon') + '<span>' + label + '</span>';
    }
    var spotlightBtn = el('btn-speak-spotlight');
    if (spotlightBtn) {
      spotlightBtn.innerHTML = Icons.getIcon('speaker', 'ui-icon') + '<span>' + label + '</span>';
    }
  }

  function openGuideModal(guideId) {
    var guide = Data.LEGAL_GUIDES.find(function (g) {
      return g.id === guideId;
    });
    if (!guide) return;
    openGuideId = guideId;

    var cat = getCategoryInfo(guide.category);
    el('modal-category-badge').innerHTML =
      Icons.getCategoryIcon(guide.category) + '<span>' + escapeHtml(cat.label) + '</span>';
    el('modal-title').textContent = guide.title;
    el('modal-law-ref').textContent = guide.lawRef;
    el('modal-summary').textContent = guide.summary;

    el('modal-rights').innerHTML = guide.rights
      .map(function (r) {
        return '<li>' + escapeHtml(r) + '</li>';
      })
      .join('');
    el('modal-steps').innerHTML = guide.steps
      .map(function (s) {
        return '<li>' + escapeHtml(s) + '</li>';
      })
      .join('');
    el('modal-docs').innerHTML = guide.documents
      .map(function (d) {
        return '<span class="badge">' + Icons.getIcon('property') + '<span>' + escapeHtml(d) + '</span></span>';
      })
      .join('');

    var isSaved = appState.bookmarks.indexOf(guide.id) !== -1;
    el('btn-modal-bookmark').innerHTML =
      Icons.getIcon('bookmark', 'ui-icon') + '<span>' + (isSaved ? 'Saved' : 'Save Guide') + '</span>';
    el('btn-modal-share').innerHTML =
      Icons.getIcon('share', 'ui-icon') + '<span>Share</span>';
    updateSpeakButton();

    el('guide-modal').hidden = false;
  }

  function closeGuideModal() {
    openGuideId = null;
    if (isSpeaking) {
      Bridge.stopSpeaking();
      isSpeaking = false;
      updateSpeakButton();
    }
    el('guide-modal').hidden = true;
  }

  function bindEvents() {
    el('btn-text-scale').addEventListener('click', function () {
      var idx = SCALES.indexOf(appState.textScale);
      appState.textScale = SCALES[(idx + 1) % SCALES.length];
      persistState();
      applyDisplayPreferences();
    });

    el('btn-theme-toggle').addEventListener('click', function () {
      appState.theme = appState.theme === 'dark' ? 'light' : 'dark';
      persistState();
      applyDisplayPreferences();
    });

    document.querySelectorAll('.nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

    if (el('brand-home-link')) {
      el('brand-home-link').addEventListener('click', function () {
        ensureHomeTab();
        el('app-main').scrollTop = 0;
      });
    }

    document.querySelectorAll('[data-jump]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-jump');
        if (btn.getAttribute('data-bookmarks') === 'true') {
          searchQuery = '';
          var searchInput = el('library-search');
          if (searchInput) searchInput.value = '';
          onlyBookmarked = true;
          activeCategory = 'all';
          renderLibrary();
        }
        if (btn.getAttribute('data-safety-tab')) {
          switchSafetyPanel(btn.getAttribute('data-safety-tab'));
        }
        switchTab(target);
      });
    });

    el('library-search').addEventListener('input', function (e) {
      searchQuery = e.target.value;
      renderLibrary();
    });

    el('btn-filter-bookmarks').addEventListener('click', function () {
      onlyBookmarked = !onlyBookmarked;
      renderLibrary();
    });

    document.querySelectorAll('.seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchSafetyPanel(btn.getAttribute('data-safety-panel'));
      });
    });

    el('btn-reset-scam').addEventListener('click', function () {
      appState.scamAnswers = {};
      persistState();
      renderSafety();
      showToast('Scam check reset.');
    });

    el('btn-reset-checklist').addEventListener('click', function () {
      appState.checkedDocs = [];
      persistState();
      renderSafety();
      renderHome();
      showToast('Checklist cleared.');
    });

    el('btn-share-checklist').addEventListener('click', async function () {
      var progress = State.computeChecklistProgress(Data.DOCUMENT_CHECKLIST, appState.checkedDocs);
      var lines = [
        'SilverSafe – Document Readiness (' + progress.done + '/' + progress.total + ' ready)',
        ''
      ];
      Data.DOCUMENT_CHECKLIST.forEach(function (item) {
        var done = appState.checkedDocs.indexOf(item.id) !== -1;
        lines.push((done ? '[x] ' : '[ ] ') + item.title);
      });
      var res = await Bridge.shareSummary('SilverSafe Document Checklist', lines.join('\n'));
      showToast(res.ok ? 'Checklist shared / copied!' : 'Unable to share on this device.');
    });

    ['contact-name', 'contact-relation', 'contact-phone'].forEach(function (fieldId) {
      var field = el(fieldId);
      if (field) {
        field.addEventListener('input', function () {
          var errEl = el('contact-error');
          if (errEl) errEl.hidden = true;
        });
      }
    });

    el('contact-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = el('contact-name').value;
      var relation = el('contact-relation').value;
      var phone = el('contact-phone').value;
      var errEl = el('contact-error');
      var check = State.validateTrustedContact(name, relation, phone);
      if (!check.ok) {
        errEl.textContent = check.error;
        errEl.hidden = false;
        showToast(check.error, 'error');
        return;
      }
      if (appState.trustedContacts.length >= 50) {
        errEl.textContent = 'You can save up to 50 trusted contacts on this device.';
        errEl.hidden = false;
        showToast(errEl.textContent, 'error');
        return;
      }
      var duplicate = appState.trustedContacts.some(function (c) {
        return c.phone.replace(/\D/g, '') === check.contact.phone.replace(/\D/g, '');
      });
      if (duplicate) {
        errEl.textContent = 'This phone number is already saved in your trusted contacts.';
        errEl.hidden = false;
        showToast(errEl.textContent, 'error');
        return;
      }
      errEl.hidden = true;
      appState.trustedContacts.push(check.contact);
      persistState();
      el('contact-form').reset();
      renderHelp();
      renderHome();
      showToast('Trusted contact saved offline.', 'success');
    });

    el('btn-close-modal').addEventListener('click', closeGuideModal);
    el('guide-modal').addEventListener('click', function (e) {
      if (e.target === el('guide-modal')) closeGuideModal();
    });

    el('btn-modal-speak').addEventListener('click', function () {
      var guide = Data.LEGAL_GUIDES.find(function (g) {
        return g.id === openGuideId;
      });
      if (guide) speakGuide(guide);
    });

    el('btn-modal-bookmark').addEventListener('click', function () {
      if (!openGuideId) return;
      appState.bookmarks = State.toggleListItem(appState.bookmarks, openGuideId);
      persistState();
      var isSaved = appState.bookmarks.indexOf(openGuideId) !== -1;
      el('btn-modal-bookmark').innerHTML =
        Icons.getIcon('bookmark', 'ui-icon') + '<span>' + (isSaved ? 'Saved' : 'Save Guide') + '</span>';
      renderLibrary();
      renderHome();
    });

    el('btn-modal-share').addEventListener('click', async function () {
      var guide = Data.LEGAL_GUIDES.find(function (g) {
        return g.id === openGuideId;
      });
      if (!guide) return;
      var res = await Bridge.shareSummary(guide.title, State.formatGuideForShare(guide));
      showToast(res.ok ? 'Guide shared / copied!' : 'Share is unavailable here.');
    });

    // Welcome screen events
    if (el('btn-enter-dashboard')) {
      el('btn-enter-dashboard').addEventListener('click', function () {
        appState.hasSeenWelcome = true;
        persistState();
        renderWelcomeScreen();
        switchTab('home');
        el('app-main').scrollTop = 0;
      });
    }
    if (el('btn-welcome-scale')) {
      el('btn-welcome-scale').addEventListener('click', function () {
        var idx = SCALES.indexOf(appState.textScale);
        appState.textScale = SCALES[(idx + 1) % SCALES.length];
        persistState();
        applyDisplayPreferences();
      });
    }
    if (el('btn-show-welcome')) {
      el('btn-show-welcome').addEventListener('click', function () {
        if (window.location.hash === '#dashboard') {
          window.location.hash = '';
        }
        appState.hasSeenWelcome = false;
        renderWelcomeScreen();
      });
    }

    if (el('welcome-quick-safety')) {
      el('welcome-quick-safety').addEventListener('click', function () {
        appState.hasSeenWelcome = true;
        persistState();
        renderWelcomeScreen();
        switchSafetyPanel('scam');
        switchTab('safety');
      });
    }
    if (el('welcome-quick-help')) {
      el('welcome-quick-help').addEventListener('click', function () {
        appState.hasSeenWelcome = true;
        persistState();
        renderWelcomeScreen();
        switchTab('help');
      });
    }

    // 6-Section Dashboard cards
    el('dash-digital-safety').addEventListener('click', function () {
      openCategory('cyber');
    });
    el('dash-legal-awareness').addEventListener('click', function () {
      openCategory('all');
    });
    el('dash-rights-resp').addEventListener('click', openRightsModal);
    el('dash-fraud-prevention').addEventListener('click', function () {
      switchSafetyPanel('scam');
      switchTab('safety');
    });
    el('dash-senior-awareness').addEventListener('click', function () {
      openCategory('elder');
    });
    el('dash-quiz').addEventListener('click', openQuizModal);

    // Rights & Responsibilities modal
    el('btn-close-rights').addEventListener('click', closeRightsModal);
    el('rights-modal').addEventListener('click', function (e) {
      if (e.target === el('rights-modal')) closeRightsModal();
    });
    el('btn-speak-rights').addEventListener('click', function () {
      var rr = Data.RIGHTS_AND_RESPONSIBILITIES;
      var speech =
        'Your Legal Rights: ' +
        rr.rights.map(function (r) { return r.title + '. ' + r.detail; }).join(' ') +
        ' Your Safety Responsibilities: ' +
        rr.responsibilities.map(function (r) { return r.title + '. ' + r.detail; }).join(' ');
      speakGuide({ title: 'Rights and Responsibilities', summary: speech, rights: [], steps: [] });
    });

    // Quiz modal
    el('btn-close-quiz').addEventListener('click', closeQuizModal);
    el('quiz-modal').addEventListener('click', function (e) {
      if (e.target === el('quiz-modal')) closeQuizModal();
    });

    // Optional account modal
    if (el('welcome-open-account')) {
      el('welcome-open-account').addEventListener('click', openAccountModal);
    }
    if (el('btn-open-account')) {
      el('btn-open-account').addEventListener('click', openAccountModal);
    }
    el('btn-close-account').addEventListener('click', closeAccountModal);
    el('account-modal').addEventListener('click', function (e) {
      if (e.target === el('account-modal')) closeAccountModal();
    });
    document.querySelectorAll('[data-account-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchAccountMode(btn.getAttribute('data-account-mode'));
      });
    });
    ['login-email', 'login-password', 'register-name', 'register-email', 'register-password', 'register-confirm'].forEach(function (fieldId) {
      var field = el(fieldId);
      if (field) {
        field.addEventListener('input', function () {
          var form = field.closest('form');
          var errEl = form ? form.querySelector('.error-text') : null;
          if (errEl) errEl.hidden = true;
        });
      }
    });

    el('login-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var errEl = el('login-error');
      var submitBtn = el('login-form').querySelector('button[type="submit"]');
      errEl.hidden = true;
      setButtonBusy(submitBtn, true, 'Signing in...');
      var res;
      try {
        res = await Accounts.login(el('login-email').value, el('login-password').value);
      } catch (err) {
        res = { ok: false, error: 'Unable to sign in right now. Please try again.' };
      }
      setButtonBusy(submitBtn, false);
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.hidden = false;
        showToast(res.error, 'error');
        return;
      }
      errEl.hidden = true;
      closeAccountModal();
      renderAccountStatus();
      showToast('Signed in as ' + res.user.name + '.', 'success');
    });

    el('register-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var errEl = el('register-error');
      var submitBtn = el('register-form').querySelector('button[type="submit"]');
      errEl.hidden = true;
      setButtonBusy(submitBtn, true, 'Creating account...');
      var res;
      try {
        res = await Accounts.register(
          el('register-name').value,
          el('register-email').value,
          el('register-password').value,
          el('register-confirm').value
        );
      } catch (err) {
        res = { ok: false, error: 'Unable to create account right now. Please try again.' };
      }
      setButtonBusy(submitBtn, false);
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.hidden = false;
        showToast(res.error, 'error');
        return;
      }
      errEl.hidden = true;
      closeAccountModal();
      renderAccountStatus();
      showToast('Account created. Signed in as ' + res.user.name + '.', 'success');
    });

    el('btn-account-signout').addEventListener('click', function () {
      Accounts.logout();
      closeAccountModal();
      renderAccountStatus();
      showToast('Signed out. Your offline data is unchanged.');
    });
  }

  function openRightsModal() {
    var rr = Data.RIGHTS_AND_RESPONSIBILITIES;
    el('rights-list').innerHTML = rr.rights
      .map(function (item) {
        return '<div class="rr-item"><strong>' + escapeHtml(item.title) + '</strong><p>' + escapeHtml(item.detail) + '</p></div>';
      })
      .join('');
    el('responsibilities-list').innerHTML = rr.responsibilities
      .map(function (item) {
        return '<div class="rr-item"><strong>' + escapeHtml(item.title) + '</strong><p>' + escapeHtml(item.detail) + '</p></div>';
      })
      .join('');
    el('rights-modal').hidden = false;
  }

  function closeRightsModal() {
    if (isSpeaking) {
      Bridge.stopSpeaking();
      isSpeaking = false;
      updateSpeakButton();
    }
    el('rights-modal').hidden = true;
  }

  function openQuizModal() {
    quizIndex = 0;
    quizAnswers = {};
    renderQuizStage();
    el('quiz-modal').hidden = false;
  }

  function closeQuizModal() {
    el('quiz-modal').hidden = true;
  }

  function renderQuizStage() {
    var questions = Data.QUIZ_QUESTIONS;
    var stage = el('quiz-stage');
    var pill = el('quiz-progress-pill');
    var bar = el('quiz-progress-bar');

    if (quizIndex >= questions.length) {
      var summary = State.evaluateQuiz(questions, quizAnswers);
      if (typeof appState.quizBestScore !== 'number' || summary.correct > appState.quizBestScore) {
        appState.quizBestScore = summary.correct;
        persistState();
        renderHome();
      }
      pill.textContent = 'Quiz Complete';
      bar.style.width = '100%';
      stage.innerHTML =
        '<div class="quiz-score-box">' +
        '  <div class="quiz-score-big">' + summary.correct + ' / ' + summary.total + '</div>' +
        '  <strong>' + (summary.percent >= 80 ? 'Excellent Legal & Scam Awareness!' : 'Good Effort - Keep Practicing!') + '</strong>' +
        '  <p class="muted-text">You scored ' + summary.percent + '% on the SilverSafe Awareness Quiz.</p>' +
        '</div>' +
        '<div class="row-actions" style="margin-top:14px;">' +
        '  <button type="button" id="btn-quiz-retake" class="btn btn-primary">Retake Quiz</button>' +
        '  <button type="button" id="btn-quiz-share" class="btn btn-purple">Share Score</button>' +
        '</div>';
      el('btn-quiz-retake').addEventListener('click', openQuizModal);
      el('btn-quiz-share').addEventListener('click', async function () {
        var res = await Bridge.shareSummary(
          'SilverSafe Quiz Score',
          'I scored ' + summary.correct + '/' + summary.total + ' (' + summary.percent + '%) on the SilverSafe – Legal Awareness Quiz!'
        );
        showToast(res.ok ? 'Score shared / copied!' : 'Share is unavailable here.');
      });
      return;
    }

    var q = questions[quizIndex];
    var picked = quizAnswers[q.id];
    var hasPicked = typeof picked === 'number';
    pill.textContent = 'Question ' + (quizIndex + 1) + ' of ' + questions.length;
    bar.style.width = Math.round(((quizIndex + 1) / questions.length) * 100) + '%';

    stage.innerHTML =
      '<span class="quiz-topic-tag">' + escapeHtml(q.topic) + '</span>' +
      '<p class="quiz-question">' + escapeHtml(q.question) + '</p>' +
      '<div class="quiz-options">' +
      q.options
        .map(function (opt, idx) {
          var cls = 'quiz-opt-btn';
          if (hasPicked) {
            if (idx === q.correctIndex) cls += ' correct';
            else if (idx === picked) cls += ' wrong';
          }
          return (
            '<button type="button" class="' + cls + '" data-quiz-opt="' + idx + '" ' + (hasPicked ? 'disabled' : '') + '>' +
            '<span>' + String.fromCharCode(65 + idx) + '.</span>' +
            '<span>' + escapeHtml(opt) + '</span>' +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      (hasPicked
        ? '<div class="quiz-feedback"><strong>' +
          (picked === q.correctIndex ? 'Correct! ' : 'Good to know: ') +
          '</strong>' + escapeHtml(q.explanation) +
          '</div>' +
          '<div class="row-actions" style="margin-top:14px;">' +
          '  <button type="button" id="btn-quiz-next" class="btn btn-primary btn-full">' +
          (quizIndex + 1 === questions.length ? 'See Final Score' : 'Next Question') +
          '</button>' +
          '</div>'
        : '');

    stage.querySelectorAll('[data-quiz-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        quizAnswers[q.id] = parseInt(btn.getAttribute('data-quiz-opt'), 10);
        renderQuizStage();
      });
    });

    if (hasPicked && el('btn-quiz-next')) {
      el('btn-quiz-next').addEventListener('click', function () {
        quizIndex += 1;
        renderQuizStage();
      });
    }
  }

  function renderAccountStatus() {
    var statusEl = el('account-status-text');
    var openBtn = el('btn-open-account');
    var session = Accounts ? Accounts.getSession() : null;
    if (statusEl) {
      statusEl.textContent = session
        ? 'Signed in as ' + session.name + ' (' + session.email + '). Preferences stored offline on this device.'
        : 'Preferences stored offline on this device. No account signed in.';
    }
    if (openBtn) {
      openBtn.textContent = session ? 'Manage Account' : 'Sign In / Create Account';
    }
  }

  function switchAccountMode(mode) {
    var isRegister = mode === 'register';
    var loginForm = el('login-form');
    var registerForm = el('register-form');
    if (loginForm) loginForm.hidden = isRegister;
    if (registerForm) registerForm.hidden = !isRegister;
    document.querySelectorAll('[data-account-mode]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-account-mode') === mode);
    });
    ['login-error', 'register-error'].forEach(function (id) {
      var errEl = el(id);
      if (errEl) errEl.hidden = true;
    });
  }

  function openAccountModal() {
    if (!Accounts) {
      showToast('Account storage is unavailable.');
      return;
    }
    var session = Accounts.getSession();
    var authPanel = el('account-auth-panel');
    var sessionPanel = el('account-session-panel');
    if (authPanel) authPanel.hidden = Boolean(session);
    if (sessionPanel) sessionPanel.hidden = !session;
    if (session) {
      el('account-session-detail').textContent =
        'Signed in as ' +
        session.name +
        ' (' +
        session.email +
        '). Your guides, bookmarks, checklist, and contacts stay saved on this device after signing out.';
    } else {
      switchAccountMode('login');
    }
    el('account-modal').hidden = false;
  }

  function closeAccountModal() {
    var loginForm = el('login-form');
    var registerForm = el('register-form');
    if (loginForm) loginForm.reset();
    if (registerForm) registerForm.reset();
    ['login-error', 'register-error'].forEach(function (id) {
      var errEl = el(id);
      if (errEl) errEl.hidden = true;
    });
    el('account-modal').hidden = true;
  }

  async function init() {
    hydrateStaticIcons();
    applyDisplayPreferences();
    renderWelcomeScreen();
    renderHome();
    renderLibrary();
    renderSafety();
    renderHelp();
    bindEvents();
    bindDialButtons();
    renderAccountStatus();

    var info = await Bridge.getAppInfo();
    el('native-status-text').textContent =
      info && info.nativeBridge
        ? 'Android Java Native Bridge active • Version ' +
          info.versionName +
          ' • Android SDK ' +
          info.sdkInt +
          ' (' +
          info.deviceModel +
          ')'
        : 'Running in Web preview mode (Android Java bridge activates inside the APK).';
  }

  document.addEventListener('DOMContentLoaded', init);
})();
