/* ==========================================================
   assessment.js - storage, LMS adapter, option shuffle and scoring.
   Same engine as the sample EOS: Rank Points by thinking level
   (4 / 6 / 10, 120 in all), the same bands and the same
   ulipsu.eos-result.v1 payload. Sequence items score only when the
   whole order is right.
   ========================================================== */
const SafeStorage = (() => {
  const memoryStore = new Map();
  let storageAvailable = false;

  try {
    const testKey = "__ulipsu_l2_lc_y1_eos_probe__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    storageAvailable = true;
  } catch (e) {
    storageAvailable = false;
  }

  return {
    get(key) {
      try {
        if (storageAvailable) {
          const raw = window.localStorage.getItem(key);
          return raw !== null ? raw : (memoryStore.has(key) ? memoryStore.get(key) : null);
        }
      } catch (e) { /* Fallback to memory */ }
      return memoryStore.has(key) ? memoryStore.get(key) : null;
    },
    set(key, value) {
      memoryStore.set(key, value);
      try {
        if (storageAvailable) {
          window.localStorage.setItem(key, value);
        }
      } catch (e) { /* Fallback to memory */ }
    },
    remove(key) {
      memoryStore.delete(key);
      try {
        if (storageAvailable) {
          window.localStorage.removeItem(key);
        }
      } catch (e) { /* Ignore */ }
    }
  };
})();

    const LMSAdapter = (() => {
  const STORAGE_KEY = "ulipsu_eos_state_y1_" + window.CONTENT.eosId + "_" + window.CONTENT.version;
  let mode = "standalone";

  function detectMode() {
    try {
      if (window.API && typeof window.API.LMSInitialize === "function") return "scorm-1.2";
      if (window.parent && window.parent !== window && window.parent.API && typeof window.parent.API.LMSInitialize === "function") return "scorm-1.2";
      if (window.API_1484_11 && typeof window.API_1484_11.Initialize === "function") return "scorm-2004";
    } catch (e) { /* Cross-origin iframe fallback */ }
    return "standalone";
  }

  return {
    init() {
      mode = detectMode();

      /* Reset on Reopen in standalone preview mode:
         Clears previous attempt on page load to start fresh on Start screen
         with a new attemptId and deterministic option shuffle. */
      if (mode === "standalone") {
        SafeStorage.remove(STORAGE_KEY);
        try {
          window.sessionStorage.removeItem(STORAGE_KEY);
        } catch (e) { /* Ignore */ }
        return {
          mode,
          learnerId: "LEARNER_L2_DEMO",
          status: "new",
          savedState: null
        };
      }

      const raw = SafeStorage.get(STORAGE_KEY);
      let savedState = null;
      if (raw) {
        try {
          savedState = JSON.parse(raw);
        } catch (e) {
          savedState = null;
        }
      }
      return {
        mode,
        learnerId: (savedState && savedState.learnerId) || "LEARNER_L2_LMS",
        status: savedState ? (savedState.submitted ? "submitted" : "in-progress") : "new",
        savedState
      };
    },
    saveState(state) {
      try {
        SafeStorage.set(STORAGE_KEY, JSON.stringify(state));
      } catch (e) { /* Handled safely */ }
    },
    setProgress(pct) {
      return pct;
    },
    submit(resultPayload) {
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({ ok: true, mode, receivedAt: new Date().toISOString(), schema: resultPayload.schema });
        }, 140);
      });
    },
    clearDemoState() {
      SafeStorage.remove(STORAGE_KEY);
      try {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } catch (e) { /* Ignore */ }
    },
    getMode() {
      return mode;
    }
  };
})();
window.lmsAdapter = LMSAdapter;

    function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h >>> 0);
}

function createMulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateUuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildOptionOrderMap(learnerId, attemptId) {
  const orderMap = {};
  window.CONTENT.questions.forEach((q) => {
    const indices = q.options.map((_, idx) => idx);
    if (q.lockOptionOrder || q.type === "true-false") {
      orderMap[q.qid] = indices;
    } else {
      const rng = createMulberry32(hashSeed(learnerId + ":" + attemptId + ":" + window.CONTENT.eosId + ":" + q.qid));
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = indices[i];
        indices[i] = indices[j];
        indices[j] = tmp;
      }
      orderMap[q.qid] = indices;
    }
  });
  return orderMap;
}

function evaluateAssessment(state) {
  const weights = window.CONTENT.scoringConfig.weightsByThinkingLevel;
  let totalCorrect = 0;
  let totalRankPoints = 0;

  const byThinking = {
    "Recall/Understand": { label: "Recall & Understand", correct: 0, total: 0, rankPoints: 0, maxRankPoints: 0 },
    "Application": { label: "Application", correct: 0, total: 0, rankPoints: 0, maxRankPoints: 0 },
    "HOTS": { label: "Higher-Order Thinking (HOTS)", correct: 0, total: 0, rankPoints: 0, maxRankPoints: 0 }
  };

  const byIlmMap = {};
  window.CONTENT.ilms.forEach((ilm) => {
    byIlmMap[ilm.code] = {
      code: ilm.code,
      name: ilm.name,
      correct: 0,
      total: 0,
      rankPoints: 0,
      maxRankPoints: 0
    };
  });

  const byLoMap = {};
  const items = [];

  window.CONTENT.questions.forEach((q) => {
    const weight = weights[q.thinkingLevel] || 0;
    const ans = state.answers[q.qid] || [];
    let isCorrect = false;

    if (q.type === "mcq-single" || q.type === "true-false") {
      isCorrect = ans.length === 1 && ans[0] === q.correct[0];
    } else if (q.type === "mcq-multiple") {
      const sortedAns = [...ans].sort((a, b) => a - b);
      const sortedKey = [...q.correct].sort((a, b) => a - b);
      isCorrect = sortedAns.length === sortedKey.length && sortedAns.every((v, i) => v === sortedKey[i]);
    } else if (q.type === "sequence") {
      isCorrect = ans.length === q.correct.length && ans.every((v, i) => v === q.correct[i]);
    }

    const earned = isCorrect ? weight : 0;
    if (isCorrect) totalCorrect += 1;
    totalRankPoints += earned;

    const tBucket = byThinking[q.thinkingLevel];
    if (tBucket) {
      tBucket.total += 1;
      tBucket.maxRankPoints += weight;
      if (isCorrect) {
        tBucket.correct += 1;
        tBucket.rankPoints += earned;
      }
    }

    const ilmBucket = byIlmMap[q.ilmCode];
    if (ilmBucket) {
      ilmBucket.total += 1;
      ilmBucket.maxRankPoints += weight;
      if (isCorrect) {
        ilmBucket.correct += 1;
        ilmBucket.rankPoints += earned;
      }
    }

    if (!byLoMap[q.lo]) {
      byLoMap[q.lo] = { lo: q.lo, correct: 0, total: 0 };
    }
    byLoMap[q.lo].total += 1;
    if (isCorrect) byLoMap[q.lo].correct += 1;

    /* Unshuffled original option letter response (A, B, C, D) stored in LMS payload only (EOS-1206) */
    const letterResponse = (q.type === "mcq-single" || q.type === "true-false")
      ? (ans.length ? String.fromCharCode(65 + ans[0]) : null)
      : ans.map((origIdx) => String.fromCharCode(65 + origIdx));

    items.push({
      qid: q.qid,
      lo: q.lo,
      ilmCode: q.ilmCode,
      bloom: q.bloom,
      thinkingLevel: q.thinkingLevel,
      difficulty: q.difficulty,
      type: q.type,
      response: letterResponse,
      correct: isCorrect,
      rankPoints: earned
    });
  });

  const percent = Math.round((totalRankPoints / window.CONTENT.scoringConfig.maxRankPoints) * 1000) / 10;
  const bandObj = window.CONTENT.scoringConfig.bands.find((b) => percent >= b.minPercent)
    || window.CONTENT.scoringConfig.bands[window.CONTENT.scoringConfig.bands.length - 1];

  const submittedAt = state.submittedAt || new Date().toISOString();
  const durationSec = Math.max(1, Math.round((new Date(submittedAt).getTime() - new Date(state.startedAt).getTime()) / 1000));

  const payload = {
    schema: "ulipsu.eos-result.v1",
    eosId: window.CONTENT.eosId,
    packageId: window.CONTENT.packageId,
    level: window.CONTENT.level,
    theme: window.CONTENT.theme,
    version: window.CONTENT.version,
    attemptId: state.attemptId,
    startedAt: state.startedAt,
    submittedAt,
    durationSec,
    score: {
      correct: totalCorrect,
      total: window.CONTENT.questions.length,
      rankPoints: totalRankPoints,
      maxRankPoints: window.CONTENT.scoringConfig.maxRankPoints,
      percent
    },
    completion: "completed",
    items,
    byLo: Object.values(byLoMap),
    byBloom: Object.keys(byThinking).map((k) => ({
      thinkingLevel: k,
      correct: byThinking[k].correct,
      total: byThinking[k].total,
      rankPoints: byThinking[k].rankPoints,
      maxRankPoints: byThinking[k].maxRankPoints
    }))
  };

  return {
    totalCorrect,
    totalQuestions: window.CONTENT.questions.length,
    totalRankPoints,
    maxRankPoints: window.CONTENT.scoringConfig.maxRankPoints,
    percent,
    durationSec,
    bandObj,
    byThinking,
    byIlm: Object.values(byIlmMap),
    payload
  };
}
