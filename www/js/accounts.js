(function (globalScope) {
  'use strict';

  var ACCOUNTS_KEY = 'silversafe_accounts_v1';
  var SESSION_KEY = 'silversafe_session_v1';
  var PBKDF2_ITERATIONS = 210000;
  var SALT_BYTES = 16;
  var MAX_ACCOUNTS = 20;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var CONTROL_RE = /[\u0000-\u001F\u007F]/g;

  function getStorage(storage) {
    if (storage) return storage;
    if (typeof localStorage !== 'undefined') return localStorage;
    return null;
  }

  function getCrypto() {
    if (typeof crypto !== 'undefined' && crypto.subtle) return crypto;
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) return window.crypto;
    return null;
  }

  function toBase64(bytes) {
    var arr = new Uint8Array(bytes);
    var binary = '';
    for (var i = 0; i < arr.length; i += 1) {
      binary += String.fromCharCode(arr[i]);
    }
    if (typeof btoa === 'function') return btoa(binary);
    return Buffer.from(arr).toString('base64');
  }

  function fromBase64(value) {
    if (typeof atob === 'function') {
      var binary = atob(value);
      var out = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
      return out;
    }
    return new Uint8Array(Buffer.from(value, 'base64'));
  }

  function constantTimeEqual(a, b) {
    var x = fromBase64(a);
    var y = fromBase64(b);
    if (x.length !== y.length) return false;
    var diff = 0;
    for (var i = 0; i < x.length; i += 1) diff |= x[i] ^ y[i];
    return diff === 0;
  }

  function readJson(store, key, fallback) {
    if (!store) return fallback;
    try {
      var raw = store.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed === null || typeof parsed !== 'object' ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(store, key, value) {
    if (!store) return false;
    try {
      store.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadAccounts(store) {
    var parsed = readJson(store, ACCOUNTS_KEY, []);
    var list = Array.isArray(parsed) ? parsed : [];
    return list.filter(function (a) {
      return (
        a &&
        typeof a.id === 'string' &&
        typeof a.name === 'string' &&
        typeof a.email === 'string' &&
        typeof a.salt === 'string' &&
        typeof a.hash === 'string' &&
        typeof a.iterations === 'number' &&
        a.iterations >= 100000
      );
    });
  }

  function publicUser(account) {
    return {
      id: account.id,
      name: account.name,
      email: account.email,
      createdAt: account.createdAt
    };
  }

  function sanitizeName(value) {
    return String(value || '')
      .replace(CONTROL_RE, '')
      .trim();
  }

  function validateRegistration(name, email, password, confirmPassword) {
    var cleanName = sanitizeName(name);
    var cleanEmail = String(email || '').trim().toLowerCase();
    var pass = String(password || '');
    var confirm = String(confirmPassword === undefined ? password : confirmPassword);

    if (!cleanName) {
      return { ok: false, error: 'Please enter your full name.' };
    }
    if (cleanName.length < 2) {
      return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
    }
    if (cleanName.length > 80) {
      return { ok: false, error: 'Name is too long (maximum 80 characters).' };
    }
    if (!cleanEmail) {
      return { ok: false, error: 'Please enter your email address.' };
    }
    if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 120) {
      return { ok: false, error: 'Please enter a valid email address (for example: name@example.com).' };
    }
    if (!pass) {
      return { ok: false, error: 'Please enter a password.' };
    }
    if (pass.length < 8 || pass.length > 128) {
      return { ok: false, error: 'Password must be between 8 and 128 characters.' };
    }
    if (!/[A-Za-z]/.test(pass) || !/\d/.test(pass)) {
      return { ok: false, error: 'Password must include at least one letter and one number.' };
    }
    if (pass !== confirm) {
      return { ok: false, error: 'Passwords do not match. Please re-enter them.' };
    }
    return { ok: true, name: cleanName, email: cleanEmail, password: pass };
  }

  function validateLogin(email, password) {
    var cleanEmail = String(email || '').trim().toLowerCase();
    var pass = String(password || '');
    if (!cleanEmail) {
      return { ok: false, error: 'Please enter your email address.' };
    }
    if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 120) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (!pass) {
      return { ok: false, error: 'Please enter your password.' };
    }
    if (pass.length > 128) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    return { ok: true, email: cleanEmail, password: pass };
  }

  async function deriveHash(webCrypto, password, saltBytes, iterations) {
    var key = await webCrypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    var bits = await webCrypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: saltBytes, iterations: iterations, hash: 'SHA-256' },
      key,
      256
    );
    return toBase64(bits);
  }

  async function register(name, email, password, confirmPassword, storage) {
    var check = validateRegistration(name, email, password, confirmPassword);
    if (!check.ok) return check;

    var webCrypto = getCrypto();
    if (!webCrypto) {
      return {
        ok: false,
        error: 'Secure account storage is not available on this device. Please update your browser or Android WebView.'
      };
    }

    var store = getStorage(storage);
    var accounts = loadAccounts(store);
    if (accounts.length >= MAX_ACCOUNTS) {
      return { ok: false, error: 'Account limit reached on this device. Please sign in with an existing account.' };
    }
    if (
      accounts.some(function (a) {
        return a.email === check.email;
      })
    ) {
      return { ok: false, error: 'An account with this email already exists. Please sign in instead.' };
    }

    try {
      var saltBytes = new Uint8Array(SALT_BYTES);
      webCrypto.getRandomValues(saltBytes);
      var hash = await deriveHash(webCrypto, check.password, saltBytes, PBKDF2_ITERATIONS);
      var account = {
        id: 'usr_' + Date.now() + '_' + Math.floor(Math.random() * 100000),
        name: check.name,
        email: check.email,
        salt: toBase64(saltBytes),
        hash: hash,
        iterations: PBKDF2_ITERATIONS,
        createdAt: new Date().toISOString()
      };
      accounts.push(account);
      if (!writeJson(store, ACCOUNTS_KEY, accounts)) {
        return { ok: false, error: 'Unable to save account on this device (storage full or blocked).' };
      }
      if (!writeJson(store, SESSION_KEY, { userId: account.id })) {
        return { ok: false, error: 'Account saved, but unable to start a session on this device.' };
      }
      return { ok: true, user: publicUser(account) };
    } catch (e) {
      return { ok: false, error: 'Unable to create account securely on this device.' };
    }
  }

  async function login(email, password, storage) {
    var check = validateLogin(email, password);
    if (!check.ok) return check;

    var webCrypto = getCrypto();
    if (!webCrypto) {
      return {
        ok: false,
        error: 'Secure account verification is not available on this device. Please update your browser or Android WebView.'
      };
    }

    var store = getStorage(storage);
    var account = loadAccounts(store).find(function (a) {
      return a.email === check.email;
    });
    if (!account) {
      return { ok: false, error: 'Invalid email or password.' };
    }

    try {
      var candidate = await deriveHash(
        webCrypto,
        check.password,
        fromBase64(account.salt),
        account.iterations
      );
      if (!constantTimeEqual(candidate, account.hash)) {
        return { ok: false, error: 'Invalid email or password.' };
      }
      if (!writeJson(store, SESSION_KEY, { userId: account.id })) {
        return { ok: false, error: 'Unable to start a session on this device.' };
      }
      return { ok: true, user: publicUser(account) };
    } catch (e) {
      return { ok: false, error: 'Unable to verify account on this device.' };
    }
  }

  function getSession(storage) {
    var store = getStorage(storage);
    var session = readJson(store, SESSION_KEY, null);
    var userId = typeof session === 'string' ? session : session && session.userId;
    if (typeof userId !== 'string') return null;
    var account = loadAccounts(store).find(function (a) {
      return a.id === userId;
    });
    return account ? publicUser(account) : null;
  }

  function logout(storage) {
    var store = getStorage(storage);
    if (!store) return false;
    try {
      store.removeItem(SESSION_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  var exported = {
    ACCOUNTS_KEY: ACCOUNTS_KEY,
    SESSION_KEY: SESSION_KEY,
    PBKDF2_ITERATIONS: PBKDF2_ITERATIONS,
    validateRegistration: validateRegistration,
    validateLogin: validateLogin,
    register: register,
    login: login,
    getSession: getSession,
    logout: logout
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    globalScope.SilverSafeAccounts = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
