const analyzeBtn = document.getElementById("analyzeBtn");
const contentInput = document.getElementById("contentInput");
const contentType = document.getElementById("contentType");
const historyEl = document.getElementById("history");
const skillBadge = document.getElementById("skillBadge");
const progressSummaryEl = document.getElementById("progressSummary");
const milestonesEl = document.getElementById("milestones");
const onboardBtn = document.getElementById("onboardBtn");
const selfRatedSkillEl = document.getElementById("selfRatedSkill");
const familiarityEl = document.getElementById("familiarity");
const learningGoalEl = document.getElementById("learningGoal");

const feedbackButtons = Array.from(document.querySelectorAll("[data-feedback]"));
let sessionId = localStorage.getItem("clarityai_session_id") || null;
let hasLatestResponse = false;

function renderList(title, items) {
  if (!Array.isArray(items) || items.length === 0) return "";
  return `
    <p><strong>${title}</strong></p>
    <ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>
  `;
}

function renderHistoryItem(requestText, data) {
  const analysis = data.analysis || {};
  const explanation = data.explanation || {};

  const wrapper = document.createElement("article");
  wrapper.className = "history-item";

  wrapper.innerHTML = `
    <h3>${analysis.detectedType === "error" ? "Error Analysis" : "Explanation"}</h3>
    <p><strong>Input:</strong> ${requestText.slice(0, 240)}</p>
    <p><strong>Summary:</strong> ${explanation.summary || "No summary available."}</p>
    ${renderList("Breakdown", explanation.breakdown)}
    ${renderList("Suggested Steps", explanation.solutionSteps)}
    ${renderList("Doc Sections", explanation.docSections)}
    ${renderList("API Endpoints", explanation.apiEndpoints)}
    ${renderList("Parameter Hints", explanation.parameterHints)}
    ${renderList("Prerequisites", explanation.prerequisites)}
    ${renderList("Config Key Insights", explanation.configKeyInsights)}
    ${renderList("Config Impact Summary", explanation.impactSummary)}
    ${renderList("Likely Required Keys", explanation.likelyRequiredKeys)}
    ${renderList("Language Idioms", explanation.languageTips)}
    ${renderList("Language Pitfalls", explanation.languagePitfalls)}
    ${renderList("Debugging Guidance", explanation.debuggingGuide)}
    ${explanation.likelyCause ? `<p><strong>Likely Cause:</strong> ${explanation.likelyCause}</p>` : ""}
    ${explanation.learningTip ? `<p><strong>Learning Tip:</strong> ${explanation.learningTip}</p>` : ""}
    <p><strong>Source:</strong> ${explanation.source || "unknown"}</p>
  `;

  historyEl.prepend(wrapper);
}

function setFeedbackEnabled(enabled) {
  feedbackButtons.forEach((button) => {
    button.disabled = !enabled;
  });
}

function renderProgress(progress) {
  if (!progress) {
    progressSummaryEl.textContent = "No progress yet.";
    milestonesEl.innerHTML = "";
    return;
  }

  progressSummaryEl.textContent = [
    `Mastery: ${progress.masteryScore || 0}/100`,
    `Interactions: ${progress.interactionsCount || 0}`,
    `Explains: ${progress.explainCount || 0}`,
    `Feedback: ${progress.feedbackCount || 0}`,
    `Streak: ${progress.streak || 0}`,
  ].join(" | ");

  const milestones = Array.isArray(progress.milestones) ? progress.milestones : [];
  milestonesEl.innerHTML = milestones
    .slice(-5)
    .reverse()
    .map((item) => `<div class="milestone-item">${item.title}</div>`)
    .join("");
}

async function refreshProgress() {
  if (!sessionId) return;

  try {
    const response = await fetch(`/api/session/${sessionId}/progress`);
    const data = await response.json();
    if (!response.ok) return;
    updateSession(data.session);
    renderProgress(data.progress);
  } catch {
    // ignore background refresh issues
  }
}

function updateSession(session) {
  if (!session) return;
  if (session.sessionId) {
    sessionId = session.sessionId;
    localStorage.setItem("clarityai_session_id", sessionId);
  }
  if (session.skillLevel) {
    skillBadge.textContent = `Skill Level: ${session.skillLevel}`;
  }
}

async function submitOnboarding() {
  onboardBtn.disabled = true;
  onboardBtn.textContent = "Saving...";

  try {
    const response = await fetch("/api/onboarding", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sessionId,
        selfRatedSkill: selfRatedSkillEl.value || null,
        familiarity: Number(familiarityEl.value || 5),
        goal: learningGoalEl.value || "",
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to save onboarding.");
    }

    updateSession(data.session);
    renderProgress(data.progress);
  } catch (error) {
    alert(error.message || "Unexpected error.");
  } finally {
    onboardBtn.disabled = false;
    onboardBtn.textContent = "Save Onboarding";
  }
}

async function explainContent() {
  const content = contentInput.value.trim();
  const type = contentType.value;

  if (!content) {
    alert("Please enter code or an error message.");
    return;
  }

  analyzeBtn.disabled = true;
  setFeedbackEnabled(false);
  analyzeBtn.textContent = "Analyzing...";

  try {
    const response = await fetch("/api/explain", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ content, contentType: type, sessionId }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to analyze content.");
    }

    updateSession(data.session);
    renderProgress(data.progress);
    renderHistoryItem(content, data);
    hasLatestResponse = true;
    setFeedbackEnabled(true);
    contentInput.value = "";
  } catch (error) {
    alert(error.message || "Unexpected error.");
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Explain";
  }
}

async function submitFeedback(feedbackType) {
  if (!sessionId || !hasLatestResponse) {
    alert("Submit content first to use feedback.");
    return;
  }

  setFeedbackEnabled(false);

  try {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sessionId, feedbackType }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to process feedback.");
    }

    updateSession(data.session);
    renderProgress(data.progress);
    renderHistoryItem(`Feedback: ${feedbackType}`, data);
  } catch (error) {
    alert(error.message || "Unexpected error.");
  } finally {
    setFeedbackEnabled(true);
  }
}

analyzeBtn.addEventListener("click", explainContent);
onboardBtn.addEventListener("click", submitOnboarding);
feedbackButtons.forEach((button) => {
  button.addEventListener("click", () => {
    submitFeedback(button.dataset.feedback);
  });
});

setFeedbackEnabled(false);
refreshProgress();
