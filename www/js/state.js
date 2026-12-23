(function (globalScope) {
  'use strict';

  var STORAGE_KEY = 'silversafe_state_v1';

  var DEFAULT_STATE = {
    hasSeenWelcome: false,
    theme: 'light',
    textScale: 'large',
    bookmarks: ['elder-maintenance-act', 'cyber-digital-arrest'],
    checkedDocs: [],
    scamAnswers: {},
    trustedContacts: [],
    quizBestScore: null
  };

  function cloneDefaultState() {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  function cleanStringList(value, maxItems) {
    if (!Array.isArray(value)) return [];
    var limit = typeof maxItems === 'number' && maxItems > 0 ? maxItems : 200;
    return value
      .filter(function (item) {
        return typeof item === 'string' && item.trim().length > 0 && item.length <= 120;
      })
      .map(function (item) {
        return item.trim();
      })
      .slice(0, limit);
  }

  function cleanScamAnswers(value) {
    var result = {};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
    Object.keys(value).forEach(function (key) {
      if (key.length <= 120 && (value[key] === 'yes' || value[key] === 'no')) {
        result[key] = value[key];
      }
    });
    return result;
  }

  function cleanTrustedContacts(value) {
    if (!Array.isArray(value)) return [];
    return value
      .filter(function (c) {
        return (
          c &&
          typeof c.id === 'string' &&
          typeof c.name === 'string' &&
          typeof c.relation === 'string' &&
          typeof c.phone === 'string'
        );
      })
      .slice(0, 50)
      .map(function (c) {
        var phone = String(c.phone).replace(/[^\d+\-\s()]/g, '').trim().slice(0, 24);
        var digitsOnly = phone.replace(/\D/g, '');
        return {
          id: String(c.id).slice(0, 80),
          name: String(c.name).replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 80),
          relation: String(c.relation).replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 60) || 'Family / Trusted',
          phone: phone
        };
      })
      .filter(function (c) {
        var digitsOnly = c.phone.replace(/\D/g, '');
        return c.name.length >= 2 && digitsOnly.length >= 3 && digitsOnly.length <= 15;
      });
  }

  function loadState(storage) {
    var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return cloneDefaultState();
    try {
      var raw = store.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaultState();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return cloneDefaultState();
      return {
        hasSeenWelcome: Boolean(parsed.hasSeenWelcome),
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        textScale: ['normal', 'large', 'xlarge'].indexOf(parsed.textScale) >= 0 ? parsed.textScale : 'large',
        bookmarks: cleanStringList(parsed.bookmarks, 200),
        checkedDocs: cleanStringList(parsed.checkedDocs, 200),
        scamAnswers: cleanScamAnswers(parsed.scamAnswers),
        trustedContacts: cleanTrustedContacts(parsed.trustedContacts),
        quizBestScore:
          typeof parsed.quizBestScore === 'number' && isFinite(parsed.quizBestScore) && parsed.quizBestScore >= 0
            ? parsed.quizBestScore
            : null
      };
    } catch (e) {
      return cloneDefaultState();
    }
  }

  function saveState(state, storage) {
    var store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return false;
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function filterGuides(guides, options) {
    var list = Array.isArray(guides) ? guides : [];
    var opts = options || {};
    var category = opts.category || 'all';
    var query = String(opts.query || '').trim().toLowerCase();
    var onlyBookmarked = Boolean(opts.onlyBookmarked);
    var bookmarks = Array.isArray(opts.bookmarks) ? opts.bookmarks : [];

    return list.filter(function (guide) {
      if (category !== 'all' && guide.category !== category) {
        return false;
      }
      if (onlyBookmarked && bookmarks.indexOf(guide.id) === -1) {
        return false;
      }
      if (!query) return true;
      var haystack = [
        guide.title,
        guide.lawRef,
        guide.summary,
        (guide.rights || []).join(' '),
        (guide.steps || []).join(' ')
      ]
        .join(' ')
        .toLowerCase();
      return haystack.indexOf(query) !== -1;
    });
  }

  function toggleListItem(list, itemId) {
    var arr = Array.isArray(list) ? list.slice() : [];
    var idx = arr.indexOf(itemId);
    if (idx === -1) {
      arr.push(itemId);
    } else {
      arr.splice(idx, 1);
    }
    return arr;
  }

  function computeChecklistProgress(allItems, checkedIds) {
    var total = Array.isArray(allItems) ? allItems.length : 0;
    if (total === 0) return { done: 0, total: 0, percent: 0 };
    var validSet = {};
    allItems.forEach(function (item) {
      validSet[item.id] = true;
    });
    var done = 0;
    (Array.isArray(checkedIds) ? checkedIds : []).forEach(function (id) {
      if (validSet[id]) done += 1;
    });
    return {
      done: done,
      total: total,
      percent: Math.round((done / total) * 100)
    };
  }

  function evaluateScamCheck(scenarios, answersMap) {
    var list = Array.isArray(scenarios) ? scenarios : [];
    var answers = answersMap || {};
    var flagged = [];
    list.forEach(function (sc) {
      if (answers[sc.id] === 'yes') {
        flagged.push(sc);
      }
    });
    return {
      flaggedCount: flagged.length,
      flaggedScenarios: flagged,
      verdict:
        flagged.length > 0
          ? 'STOP & VERIFY IMMEDIATELY'
          : 'No active warning signs selected'
    };
  }

  function validateTrustedContact(name, relation, phone) {
    var cleanName = String(name || '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
    var cleanRelation = String(relation || '').replace(/[\u0000-\u001F\u007F]/g, '').trim() || 'Family / Trusted';
    var cleanPhone = String(phone || '').replace(/[^\d+\-\s()]/g, '').trim();
    var digitsOnly = cleanPhone.replace(/\D/g, '');

    if (!cleanName) {
      return { ok: false, error: 'Please enter a contact name.' };
    }
    if (cleanName.length < 2) {
      return { ok: false, error: 'Please enter a contact name (at least 2 characters).' };
    }
    if (cleanName.length > 80) {
      return { ok: false, error: 'Contact name is too long (maximum 80 characters).' };
    }
    if (cleanRelation.length > 60) {
      return { ok: false, error: 'Role / relation is too long (maximum 60 characters).' };
    }
    if (!cleanPhone) {
      return { ok: false, error: 'Please enter a phone or helpline number.' };
    }
    if (digitsOnly.length < 3) {
      return { ok: false, error: 'Please enter a valid phone or helpline number (at least 3 digits).' };
    }
    if (digitsOnly.length > 15 || cleanPhone.length > 24) {
      return { ok: false, error: 'Phone number is too long (maximum 15 digits).' };
    }
    return {
      ok: true,
      contact: {
        id: 'tc_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        name: cleanName,
        relation: cleanRelation,
        phone: cleanPhone
      }
    };
  }

  function formatGuideForShare(guide) {
    if (!guide) return '';
    var lines = [
      'SilverSafe – Legal Awareness',
      guide.title,
      'Reference: ' + guide.lawRef,
      '',
      guide.summary,
      '',
      'Key Rights:'
    ];
    (guide.rights || []).forEach(function (r, idx) {
      lines.push((idx + 1) + '. ' + r);
    });
    lines.push('');
    lines.push('Steps to Take:');
    (guide.steps || []).forEach(function (s, idx) {
      lines.push((idx + 1) + '. ' + s);
    });
    lines.push('');
    lines.push('Note: General legal awareness only, not formal legal advice. Call 15100 for free legal aid or 1930 for cyber fraud.');
    return lines.join('\n');
  }

  function evaluateQuiz(questions, selectedMap) {
    var list = Array.isArray(questions) ? questions : [];
    var answers = selectedMap || {};
    var answered = 0;
    var correct = 0;
    list.forEach(function (q) {
      if (typeof answers[q.id] === 'number') {
        answered += 1;
        if (answers[q.id] === q.correctIndex) {
          correct += 1;
        }
      }
    });
    var total = list.length;
    return {
      answered: answered,
      correct: correct,
      total: total,
      percent: total > 0 ? Math.round((correct / total) * 100) : 0
    };
  }

  var exported = {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_STATE: DEFAULT_STATE,
    loadState: loadState,
    saveState: saveState,
    filterGuides: filterGuides,
    toggleListItem: toggleListItem,
    computeChecklistProgress: computeChecklistProgress,
    evaluateScamCheck: evaluateScamCheck,
    evaluateQuiz: evaluateQuiz,
    validateTrustedContact: validateTrustedContact,
    formatGuideForShare: formatGuideForShare
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    globalScope.SilverSafeState = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
