const SKILL_ORDER = ["beginner", "intermediate", "advanced"];

const ADVANCED_HINTS = [
  "recursion",
  "closure",
  "asynchronous",
  "concurrency",
  "generics",
  "polymorphism",
  "big-o",
  "complexity",
  "memoization",
  "dependency injection",
  "distributed",
  "multithreading",
];

const BEGINNER_HINTS = [
  "what is",
  "i am new",
  "beginner",
  "dont understand",
  "simple",
  "explain like",
  "basic",
];

function clampSkill(level) {
  if (!SKILL_ORDER.includes(level)) return "intermediate";
  return level;
}

function assessInitialSkill(input) {
  const text = (input || "").toLowerCase();
  const beginnerHits = BEGINNER_HINTS.filter((hint) => text.includes(hint)).length;
  const advancedHits = ADVANCED_HINTS.filter((hint) => text.includes(hint)).length;

  if (advancedHits >= 2) return "advanced";
  if (beginnerHits >= 1) return "beginner";

  if (/\b(class|interface|async|await|lambda|decorator|generic)\b/i.test(input || "")) {
    return "intermediate";
  }

  return "intermediate";
}

function assessOnboardingSkill(payload = {}) {
  const selfRatedSkill = (payload.selfRatedSkill || "").toLowerCase();
  const familiarity = Number(payload.familiarity || 0);
  const goal = String(payload.goal || "").toLowerCase();

  if (["beginner", "intermediate", "advanced"].includes(selfRatedSkill)) {
    return selfRatedSkill;
  }

  if (familiarity >= 8) return "advanced";
  if (familiarity <= 3) return "beginner";

  if (/interview|architecture|performance|scalability/.test(goal)) {
    return "advanced";
  }

  if (/learn|start|basics|foundation/.test(goal)) {
    return "beginner";
  }

  return "intermediate";
}

function adjustSkillByFeedback(currentSkill, feedbackType) {
  const safeSkill = clampSkill(currentSkill);
  const currentIndex = SKILL_ORDER.indexOf(safeSkill);

  if (feedbackType === "confused" && currentIndex > 0) {
    return SKILL_ORDER[currentIndex - 1];
  }

  if ((feedbackType === "understood" || feedbackType === "more_detail") && currentIndex < SKILL_ORDER.length - 1) {
    return SKILL_ORDER[currentIndex + 1];
  }

  return safeSkill;
}

function getSkillProfile(skillLevel) {
  const level = clampSkill(skillLevel);

  if (level === "beginner") {
    return {
      level,
      explanationStyle: "simple",
      detailDepth: "step-by-step",
      vocabulary: "plain-language",
    };
  }

  if (level === "advanced") {
    return {
      level,
      explanationStyle: "concise-technical",
      detailDepth: "deep",
      vocabulary: "technical",
    };
  }

  return {
    level,
    explanationStyle: "balanced",
    detailDepth: "moderate",
    vocabulary: "mixed",
  };
}

module.exports = {
  assessInitialSkill,
  assessOnboardingSkill,
  adjustSkillByFeedback,
  getSkillProfile,
};
