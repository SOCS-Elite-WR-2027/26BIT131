'use strict';

const assert = require('assert');
const Data = require('../www/data/legalData');
const State = require('../www/js/state');
const Accounts = require('../www/js/accounts');

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k)
  };
}

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

test('Dataset has all expected categories, guides, scam scenarios, checklist items, and helplines', () => {
  assert.ok(Data.CATEGORIES.length >= 6);
  assert.ok(Data.LEGAL_GUIDES.length >= 10);
  assert.ok(Data.SCAM_SCENARIOS.length >= 5);
  assert.ok(Data.DOCUMENT_CHECKLIST.length >= 8);
  assert.ok(Data.HELPLINES.length >= 5);
  Data.LEGAL_GUIDES.forEach((guide) => {
    assert.ok(guide.id && guide.title && guide.lawRef && guide.summary);
    assert.ok(Array.isArray(guide.rights) && guide.rights.length > 0);
    assert.ok(Array.isArray(guide.steps) && guide.steps.length > 0);
    assert.ok(Array.isArray(guide.documents) && guide.documents.length > 0);
  });
});

test('filterGuides filters by category, query text, and bookmarks', () => {
  const cyber = State.filterGuides(Data.LEGAL_GUIDES, { category: 'cyber' });
  assert.ok(cyber.length >= 2);
  assert.ok(cyber.every((g) => g.category === 'cyber'));

  const otpMatches = State.filterGuides(Data.LEGAL_GUIDES, { query: 'AnyDesk' });
  assert.strictEqual(otpMatches.length, 1);
  assert.strictEqual(otpMatches[0].id, 'cyber-kyc-otp');

  const bookmarked = State.filterGuides(Data.LEGAL_GUIDES, {
    onlyBookmarked: true,
    bookmarks: ['property-valid-will']
  });
  assert.strictEqual(bookmarked.length, 1);
  assert.strictEqual(bookmarked[0].id, 'property-valid-will');
});

test('toggleListItem adds and removes items cleanly without mutating original array', () => {
  const initial = ['a', 'b'];
  const added = State.toggleListItem(initial, 'c');
  assert.deepStrictEqual(initial, ['a', 'b']);
  assert.deepStrictEqual(added, ['a', 'b', 'c']);

  const removed = State.toggleListItem(added, 'b');
  assert.deepStrictEqual(removed, ['a', 'c']);
});

test('computeChecklistProgress calculates counts and percentages accurately', () => {
  const empty = State.computeChecklistProgress(Data.DOCUMENT_CHECKLIST, []);
  assert.strictEqual(empty.done, 0);
  assert.strictEqual(empty.percent, 0);

  const halfIds = Data.DOCUMENT_CHECKLIST.slice(0, 4).map((i) => i.id);
  const half = State.computeChecklistProgress(Data.DOCUMENT_CHECKLIST, [...halfIds, 'non-existent']);
  assert.strictEqual(half.done, 4);
  assert.strictEqual(half.total, Data.DOCUMENT_CHECKLIST.length);
  assert.strictEqual(half.percent, 50);
});

test('evaluateScamCheck flags high-risk answers', () => {
  const clean = State.evaluateScamCheck(Data.SCAM_SCENARIOS, { 'scam-police-video': 'no' });
  assert.strictEqual(clean.flaggedCount, 0);

  const danger = State.evaluateScamCheck(Data.SCAM_SCENARIOS, {
    'scam-police-video': 'yes',
    'scam-kyc-app': 'no'
  });
  assert.strictEqual(danger.flaggedCount, 1);
  assert.strictEqual(danger.verdict, 'STOP & VERIFY IMMEDIATELY');
});

test('validateTrustedContact validates inputs and returns sanitized contact', () => {
  const badName = State.validateTrustedContact('A', 'Son', '9876543210');
  assert.strictEqual(badName.ok, false);

  const badPhone = State.validateTrustedContact('Meera', 'Daughter', '12');
  assert.strictEqual(badPhone.ok, false);

  const valid = State.validateTrustedContact('Meera Nair', 'Daughter', '+91 98765-43210');
  assert.strictEqual(valid.ok, true);
  assert.strictEqual(valid.contact.name, 'Meera Nair');
  assert.strictEqual(valid.contact.relation, 'Daughter');
});

test('saveState and loadState persist preferences safely in storage', () => {
  const storage = createMemoryStorage();
  const state = State.loadState(storage);
  state.theme = 'dark';
  state.textScale = 'xlarge';
  state.bookmarks.push('property-valid-will');
  State.saveState(state, storage);

  const reloaded = State.loadState(storage);
  assert.strictEqual(reloaded.theme, 'dark');
  assert.strictEqual(reloaded.textScale, 'xlarge');
  assert.ok(reloaded.bookmarks.includes('property-valid-will'));
});

test('formatGuideForShare formats readable plain-text summary', () => {
  const text = State.formatGuideForShare(Data.LEGAL_GUIDES[0]);
  assert.ok(text.includes('SilverSafe'));
  assert.ok(text.includes(Data.LEGAL_GUIDES[0].title));
  assert.ok(text.includes('15100'));
});

test('RIGHTS_AND_RESPONSIBILITIES and QUIZ_QUESTIONS are populated and valid', () => {
  assert.ok(Data.RIGHTS_AND_RESPONSIBILITIES.rights.length >= 4);
  assert.ok(Data.RIGHTS_AND_RESPONSIBILITIES.responsibilities.length >= 4);
  assert.strictEqual(Data.QUIZ_QUESTIONS.length, 6);
  Data.QUIZ_QUESTIONS.forEach((q) => {
    assert.ok(q.id && q.topic && q.question && q.explanation);
    assert.ok(Array.isArray(q.options) && q.options.length >= 3);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
  });
});

test('evaluateQuiz scores answers and persists quizBestScore & hasSeenWelcome', () => {
  const answers = {};
  Data.QUIZ_QUESTIONS.forEach((q, idx) => {
    answers[q.id] = idx < 4 ? q.correctIndex : (q.correctIndex + 1) % q.options.length;
  });
  const score = State.evaluateQuiz(Data.QUIZ_QUESTIONS, answers);
  assert.strictEqual(score.answered, 6);
  assert.strictEqual(score.correct, 4);
  assert.strictEqual(score.total, 6);
  assert.strictEqual(score.percent, 67);

  const storage = createMemoryStorage();
  const st = State.loadState(storage);
  assert.strictEqual(st.hasSeenWelcome, false);
  st.hasSeenWelcome = true;
  st.quizBestScore = score.correct;
  State.saveState(st, storage);

  const reloaded = State.loadState(storage);
  assert.strictEqual(reloaded.hasSeenWelcome, true);
  assert.strictEqual(reloaded.quizBestScore, 4);
});

test('loadState sanitizes corrupted array entries and trusted contact records', () => {
  const storage = createMemoryStorage();
  storage.setItem(
    State.STORAGE_KEY,
    JSON.stringify({
      bookmarks: ['property-valid-will', 42, null, ''],
      checkedDocs: ['aadhaar', {}, 'pan-card'],
      scamAnswers: { 'scam-1': 'yes', 'scam-2': 'maybe', bad: 7 },
      trustedContacts: [
        { id: 'tc_1', name: 'Meera', relation: 'Daughter', phone: '+91 98765-43210' },
        { id: 2, name: 'Bad', relation: 'Son', phone: '123' },
        { id: 'tc_3', name: 'X', relation: 'Friend', phone: '9999999999' }
      ]
    })
  );
  const restored = State.loadState(storage);
  assert.deepStrictEqual(restored.bookmarks, ['property-valid-will']);
  assert.deepStrictEqual(restored.checkedDocs, ['aadhaar', 'pan-card']);
  assert.deepStrictEqual(restored.scamAnswers, { 'scam-1': 'yes' });
  assert.strictEqual(restored.trustedContacts.length, 1);
  assert.strictEqual(restored.trustedContacts[0].name, 'Meera');
});

test('validateTrustedContact rejects missing/invalid fields with clear messages', () => {
  assert.strictEqual(State.validateTrustedContact('', 'Son', '9876543210').ok, false);
  assert.strictEqual(State.validateTrustedContact('Meera', 'Daughter', '').ok, false);
  const badChars = State.validateTrustedContact('Meera', 'Daughter', 'abc-!@#');
  assert.strictEqual(badChars.ok, false);
  const ok = State.validateTrustedContact('  Meera Nair  ', '  Daughter  ', '(+91) 98765-43210');
  assert.strictEqual(ok.ok, true);
  assert.strictEqual(ok.contact.name, 'Meera Nair');
  assert.strictEqual(ok.contact.phone, '(+91) 98765-43210');
});

test('registration hashes passwords with per-user salt and never stores plaintext', async () => {
  const storage = createMemoryStorage();
  const result = await Accounts.register('Meera Nair', 'Meera@Example.com', 'Silver@123', 'Silver@123', storage);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(result.user.email, 'meera@example.com');
  const raw = storage.getItem(Accounts.ACCOUNTS_KEY);
  assert.ok(raw);
  assert.strictEqual(raw.includes('Silver@123'), false);
  const saved = JSON.parse(raw);
  assert.strictEqual(saved.length, 1);
  assert.ok(saved[0].salt && saved[0].hash);
  assert.strictEqual(saved[0].iterations, Accounts.PBKDF2_ITERATIONS);
  assert.ok(Accounts.getSession(storage));
});

test('registration validates inputs and rejects duplicate emails', async () => {
  const storage = createMemoryStorage();
  assert.strictEqual((await Accounts.register('A', 'a@b.com', 'Passw0rd', 'Passw0rd', storage)).ok, false);
  assert.strictEqual((await Accounts.register('Meera', 'bad-email', 'Passw0rd', 'Passw0rd', storage)).ok, false);
  assert.strictEqual((await Accounts.register('Meera', 'm@b.com', 'short', 'short', storage)).ok, false);
  assert.strictEqual((await Accounts.register('Meera', 'm@b.com', 'lettersonly', 'lettersonly', storage)).ok, false);
  assert.strictEqual((await Accounts.register('Meera', 'm@b.com', 'Passw0rd', 'Different1', storage)).ok, false);
  assert.strictEqual((await Accounts.register('Meera', 'm@b.com', 'Passw0rd', 'Passw0rd', storage)).ok, true);
  const dup = await Accounts.register('Meera Two', 'M@B.COM', 'Passw0rd2', 'Passw0rd2', storage);
  assert.strictEqual(dup.ok, false);
  assert.ok(dup.error.includes('already exists'));
});

test('login verifies hashed password, rejects wrong password, and session logout clears state', async () => {
  const storage = createMemoryStorage();
  await Accounts.register('Meera Nair', 'meera@example.com', 'Silver@123', 'Silver@123', storage);
  Accounts.logout(storage);
  assert.strictEqual(Accounts.getSession(storage), null);

  const bad = await Accounts.login('meera@example.com', 'Wrong@123', storage);
  assert.strictEqual(bad.ok, false);
  assert.strictEqual(Accounts.getSession(storage), null);

  const missing = await Accounts.login('nobody@example.com', 'Silver@123', storage);
  assert.strictEqual(missing.ok, false);

  const ok = await Accounts.login('MEERA@example.com', 'Silver@123', storage);
  assert.strictEqual(ok.ok, true);
  assert.strictEqual(ok.user.name, 'Meera Nair');
  assert.strictEqual(Accounts.getSession(storage).email, 'meera@example.com');
  assert.strictEqual(Accounts.logout(storage), true);
  assert.strictEqual(Accounts.getSession(storage), null);
});

(async () => {
  let passed = 0;
  for (const item of tests) {
    await item.fn();
    passed += 1;
    console.log('PASS:', item.name);
  }
  console.log(`\nAll ${passed} SilverSafe tests passed.`);
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
