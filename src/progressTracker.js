function createInitialProgress() {
  return {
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
  };
}

function addMilestoneIfMissing(progress, id, title) {
  const exists = progress.milestones.some((item) => item.id === id);
  if (exists) return;

  progress.milestones.push({
    id,
    title,
    achievedAt: new Date().toISOString(),
  });
}

function recalculateMastery(progress) {
  const raw =
    (progress.onboardingCompleted ? 10 : 0) +
    progress.understoodCount * 12 +
    progress.streak * 5 +
    progress.explainCount * 2 -
    progress.confusionCount * 8;

  return Math.max(0, Math.min(100, raw));
}

function updateProgress(progressInput, event) {
  const progress = {
    ...createInitialProgress(),
    ...(progressInput || {}),
    milestones: Array.isArray(progressInput?.milestones) ? [...progressInput.milestones] : [],
  };

  progress.interactionsCount += 1;

  if (event.kind === "explain") {
    progress.explainCount += 1;

    if (event.detectedType === "code") progress.codeCount += 1;
    if (event.detectedType === "error") progress.errorCount += 1;
    if (event.detectedType === "documentation") progress.documentationCount += 1;
    if (event.detectedType === "config") progress.configCount += 1;
  }

  if (event.kind === "feedback") {
    progress.feedbackCount += 1;

    if (event.feedbackType === "understood") {
      progress.understoodCount += 1;
      progress.streak += 1;
    }

    if (event.feedbackType === "confused") {
      progress.confusionCount += 1;
      progress.streak = 0;
    }
  }

  progress.masteryScore = recalculateMastery(progress);

  if (progress.onboardingCompleted) {
    addMilestoneIfMissing(progress, "onboarding", "Completed onboarding");
  }

  if (progress.explainCount >= 5) {
    addMilestoneIfMissing(progress, "five-explanations", "Completed 5 explanations");
  }

  if (progress.understoodCount >= 3) {
    addMilestoneIfMissing(progress, "understanding-streak", "Marked understanding 3+ times");
  }

  return progress;
}

module.exports = {
  createInitialProgress,
  updateProgress,
};
