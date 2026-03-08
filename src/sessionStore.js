const crypto = require("crypto");

const sessions = new Map();

function createSession() {
  const sessionId = crypto.randomUUID();
  const session = {
    sessionId,
    skillLevel: null,
    onboarding: {
      completed: false,
      goal: null,
      familiarity: null,
      selfRatedSkill: null,
    },
    progress: {
      onboardingCompleted: false,
      interactionsCount: 0,
      explainCount: 0,
      feedbackCount: 0,
      codeCount: 0,
      errorCount: 0,
      documentationCount: 0,
      configCount: 0,
      understoodCount: 0,
      confusionCount: 0,
      streak: 0,
      masteryScore: 0,
      milestones: [],
    },
    history: [],
    lastInput: null,
    lastAnalysis: null,
    lastExplanation: null,
    lastFeedback: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  sessions.set(sessionId, session);
  return session;
}

function getSession(sessionId) {
  if (!sessionId) return null;
  return sessions.get(sessionId) || null;
}

function getOrCreateSession(sessionId) {
  const existing = getSession(sessionId);
  if (existing) return existing;
  return createSession();
}

function updateSession(sessionId, patch) {
  const current = getSession(sessionId);
  if (!current) return null;

  const updated = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };

  sessions.set(sessionId, updated);
  return updated;
}

function pushHistory(sessionId, item, max = 12) {
  const current = getSession(sessionId);
  if (!current) return null;

  const updatedHistory = [item, ...current.history].slice(0, max);
  return updateSession(sessionId, { history: updatedHistory });
}

module.exports = {
  createSession,
  getSession,
  getOrCreateSession,
  updateSession,
  pushHistory,
};
