const OPENAI_ENDPOINT = "https://api.openai.com/v1/chat/completions";
const { getLanguageGuidance } = require("./languageGuidance");

function applyFeedbackAdjustments(base, feedbackDirective) {
  if (!feedbackDirective || feedbackDirective.tone === "default") return base;

  const next = { ...base };

  if (feedbackDirective.tone === "analogy") {
    next.breakdown = [
      ...(next.breakdown || []),
      "Analogy: think of this like following a recipe where each step depends on the output of the previous one.",
    ];
  }

  if (feedbackDirective.tone === "example") {
    next.breakdown = [
      ...(next.breakdown || []),
      "Example: if input is small and valid, trace each branch to confirm the expected output before scaling up.",
    ];
  }

  if (feedbackDirective.tone === "simplify") {
    next.breakdown = [
      "Start with what goes in (input),",
      "then see what rules change it (logic),",
      "and finally what comes out (result).",
    ];
    next.solutionSteps = [
      "Find the first line where behavior seems wrong.",
      "Test one small change.",
      "Run again and compare output.",
    ];
  }

  if (feedbackDirective.tone === "expand") {
    next.breakdown = [
      ...(next.breakdown || []),
      "Tradeoff: clearer structure often improves maintainability but may increase verbosity.",
      "Validation strategy: confirm nominal path, edge cases, and error paths independently.",
    ];
  }

  if (feedbackDirective.tone === "advance") {
    next.learningTip = `${next.learningTip || "Good progress."} Next step: compare at least two implementations and evaluate complexity/readability tradeoffs.`;
  }

  return next;
}

function localFallbackExplanation(analysis, options = {}) {
  const skillProfile = options.skillProfile || { level: "intermediate" };
  const feedbackDirective = options.feedbackDirective;

  if (analysis.detectedType === "documentation") {
    const details = analysis.semanticDetails || {};
    const endpointList = (details.apiEndpoints || []).map((item) => `${item.method} ${item.path}`);
    const sectionList = details.sections || [];
    const prerequisites = details.prerequisites || [];
    const parameterHints = details.parameterHints || [];

    const docBase = {
      summary: "This documentation appears to contain key concepts, structure, and practical usage guidance.",
      breakdown: [
        "Identify the main concept in each section heading.",
        "Extract prerequisites before diving into implementation.",
        "Map usage examples to the concept they demonstrate.",
      ],
      solutionSteps: [
        "Read overview and prerequisites first.",
        "Follow one example end-to-end.",
        "Apply the same flow to your own use case.",
      ],
      docSections: sectionList,
      apiEndpoints: endpointList,
      parameterHints,
      prerequisites,
      learningTip: "Document understanding by rewriting each section in one sentence.",
      source: "local-fallback",
    };

    if (endpointList.length > 0) {
      docBase.breakdown = [
        ...docBase.breakdown,
        `Detected ${endpointList.length} endpoint pattern(s); review request/response contracts for each.`,
      ];
    }

    if (prerequisites.length > 0) {
      docBase.solutionSteps = [
        `Validate prerequisites first: ${prerequisites.slice(0, 2).join(" | ")}`,
        ...docBase.solutionSteps,
      ];
    }

    return applyFeedbackAdjustments(docBase, feedbackDirective);
  }

  if (analysis.detectedType === "config") {
    const details = analysis.semanticDetails || {};
    const impactSummary = details.impactSummary || {};
    const impactItems = Object.entries(impactSummary)
      .filter(([, count]) => count > 0)
      .map(([impact, count]) => `${impact}: ${count}`);

    const keyInsights = (details.entries || []).slice(0, 8).map((entry) => `${entry.key} (${entry.impact})`);

    const configBase = {
      summary: "This looks like configuration content that controls runtime behavior through key settings.",
      breakdown: [
        "Each key changes one behavior (environment, limits, credentials, feature flags).",
        "Configuration should be validated and documented per environment.",
        "Small key changes can have large runtime impact.",
      ],
      solutionSteps: [
        "Group settings by purpose.",
        "Check defaults and required values.",
        "Test each change in isolation.",
      ],
      configKeyInsights: keyInsights,
      impactSummary: impactItems,
      likelyRequiredKeys: details.likelyRequiredKeys || [],
      learningTip: "Treat config as code: version, review, and test it.",
      source: "local-fallback",
    };

    if (impactItems.length > 0) {
      configBase.breakdown = [
        ...configBase.breakdown,
        `Impact distribution detected: ${impactItems.join(", ")}.`,
      ];
    }

    if ((details.likelyRequiredKeys || []).length > 0) {
      configBase.solutionSteps = [
        `Confirm required keys are present: ${(details.likelyRequiredKeys || []).slice(0, 4).join(", ")}`,
        ...configBase.solutionSteps,
      ];
    }

    return applyFeedbackAdjustments(configBase, feedbackDirective);
  }

  if (analysis.detectedType === "error") {
    const errorBase = {
      summary: `${analysis.errorType}: ${analysis.headline || "Error detected"}`,
      breakdown: [
        "The message indicates where execution failed.",
        "Error type suggests the category of failure (syntax, type, missing module, etc.).",
        "Additional stack details usually pinpoint file and line number.",
      ],
      likelyCause: analysis.probableCause,
      solutionSteps: [
        "Read the exact file/line in the traceback or message.",
        "Check variable names, imports, and data types around that location.",
        "Apply one fix and rerun to confirm before changing other parts.",
      ],
      learningTip: "Treat each error as signal: identify what assumption in your code was incorrect.",
      source: "local-fallback",
    };

    if (skillProfile.level === "beginner") {
      errorBase.breakdown = [
        "Your program stopped at a specific point.",
        "The error type tells what kind of mistake happened.",
        "Fix one issue, then run again.",
      ];
    }

    if (skillProfile.level === "advanced") {
      errorBase.breakdown = [
        "Failure mode identified from error taxonomy and message pattern.",
        "Use trace origin and nearest data transformation to isolate root cause.",
        "Validate fix across nominal and edge-case inputs.",
      ];
    }

    return applyFeedbackAdjustments(errorBase, feedbackDirective);
  }

  const language = analysis.language || "unknown";
  const pieces = analysis.keyComponents?.length
    ? analysis.keyComponents.join(", ")
    : "basic statements";
  const languageGuide = getLanguageGuidance(language);

  const codeBase = {
    summary: `This ${language} snippet appears to organize logic using ${pieces}.`,
    breakdown: [
      "Input is analyzed for structure: functions, loops, and conditionals.",
      "Core flow typically follows setup → processing → output.",
      "Each block contributes a distinct responsibility in the program.",
    ],
    keyComponents: analysis.keyComponents || [],
    solutionSteps: [
      "Read from top to bottom and identify data inputs first.",
      "Trace how values are transformed through each function/condition.",
      "Validate edge cases by mentally testing with small sample inputs.",
    ],
    learningTip: "Ask: what data enters, what changes, and what leaves the code path?",
    languageTips: languageGuide?.idioms || [],
    languagePitfalls: languageGuide?.pitfalls || [],
    debuggingGuide: languageGuide?.debugging || [],
    source: "local-fallback",
  };

  if (skillProfile.level === "beginner") {
    codeBase.breakdown = [
      "Start by finding the input data.",
      "Then see how the code changes that data.",
      "Finally check what output is produced.",
    ];
    codeBase.languageTips = (languageGuide?.idioms || []).slice(0, 2);
    codeBase.languagePitfalls = (languageGuide?.pitfalls || []).slice(0, 1);
  }

  if (skillProfile.level === "advanced") {
    codeBase.breakdown = [
      "Control-flow and data-flow indicate the dominant execution path.",
      "Component boundaries suggest cohesion and coupling tradeoffs.",
      "Evaluate algorithmic complexity and failure modes for robustness.",
    ];
    codeBase.solutionSteps = [
      ...codeBase.solutionSteps,
      "Compare this implementation with one idiomatic alternative for the same language.",
    ];
  }

  return applyFeedbackAdjustments(codeBase, feedbackDirective);
}

async function openAiExplanation(analysis, options = {}) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const systemPrompt = [
    "You are ClarityAI, an educational coding copilot.",
    "Explain content clearly and safely.",
    "Focus on understanding, not just answers.",
    "Adapt complexity to provided skill profile.",
    "Apply feedback directive when present.",
    "Return strict JSON with keys: summary, breakdown, likelyCause, solutionSteps, learningTip.",
  ].join(" ");

  const userPrompt = `Analyze this structured input and explain it for learning:\n${JSON.stringify({
    analysis,
    skillProfile: options.skillProfile || { level: "intermediate" },
    feedbackDirective: options.feedbackDirective || null,
    recentContext: options.recentContext || [],
  })}`;

  const response = await fetch(OPENAI_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) return null;

  try {
    const parsed = JSON.parse(content);
    return { ...parsed, source: "openai" };
  } catch {
    return null;
  }
}

async function generateExplanation(analysis, options = {}) {
  const aiOutput = await openAiExplanation(analysis, options);
  if (aiOutput) {
    return aiOutput;
  }

  return localFallbackExplanation(analysis, options);
}

module.exports = {
  generateExplanation,
};
