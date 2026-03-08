const express = require("express");
const helmet = require("helmet");
const dotenv = require("dotenv");

const { analyzeInput } = require("./src/contentAnalyzer");
const { generateExplanation } = require("./src/explanationEngine");
const { getOrCreateSession, getSession, updateSession, pushHistory } = require("./src/sessionStore");
const { assessInitialSkill, assessOnboardingSkill, adjustSkillByFeedback, getSkillProfile } = require("./src/skillDetector");
const { getFeedbackDirective } = require("./src/feedbackProcessor");
const { createInitialProgress, updateProgress } = require("./src/progressTracker");

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(helmet());
app.use(express.json({ limit: "200kb" }));
app.use(express.static("public"));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/onboarding", (req, res) => {
  try {
    const { sessionId, selfRatedSkill, familiarity, goal } = req.body || {};
    const session = getOrCreateSession(sessionId);
    const assessedSkill = assessOnboardingSkill({ selfRatedSkill, familiarity, goal });

    const progress = {
      ...createInitialProgress(),
      ...(session.progress || {}),
      onboardingCompleted: true,
    };

    const updated = updateSession(session.sessionId, {
      skillLevel: assessedSkill,
      onboarding: {
        completed: true,
        goal: goal || null,
        familiarity: typeof familiarity === "number" ? familiarity : Number(familiarity || 0),
        selfRatedSkill: selfRatedSkill || null,
      },
      progress,
    });

    const progressed = updateProgress(updated.progress, { kind: "onboarding" });
    const finalSession = updateSession(session.sessionId, { progress: progressed });

    return res.json({
      session: {
        sessionId: finalSession.sessionId,
        skillLevel: finalSession.skillLevel,
      },
      progress: finalSession.progress,
      onboarding: finalSession.onboarding,
    });
  } catch (error) {
    return res.status(500).json({
      error: "Failed to complete onboarding.",
      details: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

app.get("/api/session/:sessionId/progress", (req, res) => {
  const { sessionId } = req.params;
  const session = getSession(sessionId);

  if (!session) {
    return res.status(404).json({ error: "Session not found." });
  }

  return res.json({
    session: {
      sessionId: session.sessionId,
      skillLevel: session.skillLevel || "intermediate",
    },
    progress: session.progress || createInitialProgress(),
    onboarding: session.onboarding,
  });
});

app.post("/api/explain", async (req, res) => {
  try {
    const { content, contentType, sessionId, feedbackType } = req.body || {};

    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({ error: "Please provide non-empty content." });
    }

    const type = ["code", "error", "documentation", "config", "auto"].includes(contentType)
      ? contentType
      : "auto";

    const session = getOrCreateSession(sessionId);
    const inferredSkill = session.skillLevel || assessInitialSkill(content);
    const feedbackDirective = getFeedbackDirective(feedbackType);
    const analysis = analyzeInput(content, type);
    const explanation = await generateExplanation(analysis, {
      skillProfile: getSkillProfile(inferredSkill),
      feedbackDirective,
      recentContext: session.history.slice(0, 3),
    });

    const nextProgress = updateProgress(session.progress, {
      kind: "explain",
      detectedType: analysis.detectedType,
    });

    updateSession(session.sessionId, {
      skillLevel: inferredSkill,
      lastInput: content,
      lastAnalysis: analysis,
      lastExplanation: explanation,
      lastFeedback: feedbackType || null,
      progress: nextProgress,
    });

    const finalSession = pushHistory(session.sessionId, {
      content,
      contentType: type,
      analysis,
      explanation,
      feedbackType: feedbackType || null,
      createdAt: new Date().toISOString(),
    });

    return res.json({
      session: {
        sessionId: session.sessionId,
        skillLevel: inferredSkill,
      },
      progress: finalSession.progress,
      analysis,
      explanation,
    });
  } catch (error) {
    return res.status(500).json({
      error: "Failed to generate explanation. Please try again.",
      details: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

app.post("/api/feedback", async (req, res) => {
  try {
    const { sessionId, feedbackType } = req.body || {};
    const allowedFeedback = ["confused", "more_detail", "analogy", "example", "understood"];

    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({ error: "sessionId is required." });
    }

    if (!allowedFeedback.includes(feedbackType)) {
      return res.status(400).json({ error: "Invalid feedbackType." });
    }

    const session = getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: "Session not found." });
    }

    if (!session.lastAnalysis || !session.lastInput) {
      return res.status(400).json({ error: "No previous explanation found for this session." });
    }

    const updatedSkill = adjustSkillByFeedback(session.skillLevel, feedbackType);
    const feedbackDirective = getFeedbackDirective(feedbackType);

    const explanation = await generateExplanation(session.lastAnalysis, {
      skillProfile: getSkillProfile(updatedSkill),
      feedbackDirective,
      recentContext: session.history.slice(0, 3),
    });

    const nextProgress = updateProgress(session.progress, {
      kind: "feedback",
      feedbackType,
    });

    updateSession(sessionId, {
      skillLevel: updatedSkill,
      lastExplanation: explanation,
      lastFeedback: feedbackType,
      progress: nextProgress,
    });

    const finalSession = pushHistory(sessionId, {
      content: session.lastInput,
      contentType: "feedback",
      analysis: session.lastAnalysis,
      explanation,
      feedbackType,
      createdAt: new Date().toISOString(),
    });

    return res.json({
      session: {
        sessionId,
        skillLevel: updatedSkill,
      },
      progress: finalSession.progress,
      analysis: session.lastAnalysis,
      explanation,
      feedbackType,
    });
  } catch (error) {
    return res.status(500).json({
      error: "Failed to process feedback.",
      details: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

app.listen(port, () => {
  console.log(`ClarityAI MVP running at http://localhost:${port}`);
});
