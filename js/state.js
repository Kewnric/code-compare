/* ============================================================
   STATE.JS — Global State, Data Persistence, Local Storage
   ============================================================ */

const generateId = () => Math.random().toString(36).substr(2, 9);

// --- Global State ---
let state = {
  view: 'browse',
  categories: ['Basics', 'Algorithms', 'Data Structures'],
  snippetCategories: ['Basics/Loops', 'Basics/Functions', 'Advanced/Web'], // Path-based nested categories
  categoryRequirements: {}, // NEW: Custom Admin Locks { 'Algorithms': { reqCat: 'Basics', count: 2 } }
  snippetProgress: {}, // NEW: Status tracking { 'snippetId': 'completed' | 'ongoing' | 'wrong' }
  badges: [],
  snippets: [],
  challenges: [], // ... keep your existing default challenges here
  history: [],
  activeAttempts: {},
  activeChallenge: null,
  activeVariant: null,
  userCode: '',
  sessionData: null,
  timeLimit: 0,
  lastDiffs: []
};

// Admin Flow State
let adminState = null;
let pendingChallengeId = null;
let activeTimerInterval = null;

// --- Data Migration ---
function migrateLegacyData(challenges) {
  return challenges.map(c => {
    if (!c.tags) c.tags = [];
    if (!c.variants) {
      return {
        id: c.id,
        title: c.title,
        category: c.category,
        tags: c.tags,
        coverDescription: c.description || '',
        variants: [{
          id: generateId(),
          name: 'Version 1',
          description: c.description || '',
          code: c.code || '',
          samples: []
        }]
      };
    }
    return c;
  });
}

// --- Data Persistence ---
function loadData() {
  const saved = localStorage.getItem('codePlatformData');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      state.categories = parsed.categories || state.categories;
      state.snippetCategories = parsed.snippetCategories || state.snippetCategories;
      state.categoryRequirements = parsed.categoryRequirements || {}; // NEW
      state.snippetProgress = parsed.snippetProgress || {}; // NEW
      state.badges = parsed.badges || [];
      state.snippets = parsed.snippets || [];
      state.challenges = migrateLegacyData(parsed.challenges || state.challenges);
      state.history = parsed.history || [];
      state.activeAttempts = parsed.activeAttempts || {};
    } catch (e) {
      console.error("Failed to parse local storage", e);
    }
  } else {
    state.challenges = migrateLegacyData(state.challenges);
  }
}

let saveTimeout;

function saveData() {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    const dataToSave = {
      categories: state.categories,
      snippetCategories: state.snippetCategories,
      categoryRequirements: state.categoryRequirements, // NEW
      snippetProgress: state.snippetProgress, // NEW
      badges: state.badges,
      snippets: state.snippets,
      challenges: state.challenges,
      history: state.history,
      activeAttempts: state.activeAttempts
    };
    try {
      localStorage.setItem('codePlatformData', JSON.stringify(dataToSave));
    } catch (e) {
      console.error("Storage Error:", e);
      if (typeof showMessage === 'function') {
        showMessage("Storage Limit Reached", "Could not save data. Local storage has a 5MB limit.", true);
      } else {
        alert("Could not save data: Local storage 5MB limit exceeded.");
      }
    }
  }, 500);
}

// --- Session Storage Helpers (for cross-page data) ---
function setSessionParam(key, value) {
  sessionStorage.setItem('cm_' + key, JSON.stringify(value));
}

function getSessionParam(key) {
  const val = sessionStorage.getItem('cm_' + key);
  if (val) {
    try { return JSON.parse(val); } catch (e) { return null; }
  }
  return null;
}

function clearSessionParam(key) {
  sessionStorage.removeItem('cm_' + key);
}
