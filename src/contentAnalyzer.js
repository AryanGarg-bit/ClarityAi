const ERROR_HINTS = [
  "error",
  "exception",
  "traceback",
  "failed",
  "undefined",
  "cannot",
  "not found",
  "syntaxerror",
  "typeerror",
  "referenceerror",
  "nullpointer",
];

function detectLanguage(input) {
  if (/\busing\s+System\b|\bnamespace\s+\w+/m.test(input)) return "csharp";
  if (/\bpackage\s+main\b|\bfunc\s+\w+\(/m.test(input)) return "go";
  if (/\bdef\b|:\s*$|import\s+\w+/m.test(input)) return "python";
  if (/\bfunction\b|const\s+\w+\s*=|=>|console\.log/m.test(input)) return "javascript";
  if (/\bpublic\s+class\b|System\.out\.println|\bvoid\s+main\b/m.test(input)) return "java";
  if (/\bfn\s+\w+\(|let\s+mut\s+/m.test(input)) return "rust";
  if (/\bSELECT\b|\bFROM\b|\bWHERE\b/i.test(input)) return "sql";
  if (/^\s*<\/?\w+/m.test(input)) return "markup";
  return "unknown";
}

function looksLikeError(input) {
  const lower = input.toLowerCase();
  return ERROR_HINTS.some((hint) => lower.includes(hint));
}

function getTopLines(input, max = 20) {
  return input.split(/\r?\n/).slice(0, max);
}

function analyzeCode(input) {
  const lines = getTopLines(input, 200);
  const language = detectLanguage(input);
  const hasFunctions = /\b(function|def|fn)\b/.test(input);
  const hasLoops = /\b(for|while|foreach)\b/.test(input);
  const hasConditionals = /\b(if|else|switch|match)\b/.test(input);

  return {
    detectedType: "code",
    language,
    stats: {
      lineCount: lines.length,
      hasFunctions,
      hasLoops,
      hasConditionals,
    },
    keyComponents: [
      hasFunctions ? "functions/methods" : null,
      hasLoops ? "loops/iteration" : null,
      hasConditionals ? "conditionals/branching" : null,
    ].filter(Boolean),
  };
}

function extractDocSections(lines) {
  return lines
    .filter((line) => /^#{1,6}\s+/.test(line.trim()))
    .map((line) => line.replace(/^#{1,6}\s+/, "").trim())
    .slice(0, 12);
}

function extractHttpEndpoints(lines) {
  const endpoints = [];
  const methodRegex = /\b(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\s+(\/[^\s]*)/i;

  for (const line of lines) {
    const match = line.match(methodRegex);
    if (!match) continue;

    endpoints.push({
      method: match[1].toUpperCase(),
      path: match[2],
    });
  }

  return endpoints.slice(0, 10);
}

function extractParameterHints(lines) {
  const result = [];
  const paramRegex = /\b(parameter|param|query|body|header|token|id|limit|offset|page|sort|filter)\b[^\n]*/gi;

  for (const line of lines) {
    if (line.length > 180) continue;
    const matches = line.match(paramRegex);
    if (!matches) continue;

    result.push(line.trim());
  }

  return result.slice(0, 8);
}

function extractPrerequisites(lines) {
  const prereqRegex = /\b(prerequisite|required|requires|dependency|before you start|install)\b/i;
  return lines
    .filter((line) => prereqRegex.test(line))
    .map((line) => line.replace(/^[-*]\s*/, "").trim())
    .slice(0, 8);
}

function classifySettingImpact(key) {
  const normalized = key.toLowerCase();

  if (/(api|token|secret|key|password|credential|auth)/.test(normalized)) return "security";
  if (/(timeout|retry|cache|pool|parallel|concurrency|worker|rate)/.test(normalized)) return "performance";
  if (/(host|port|url|endpoint|service|db|database)/.test(normalized)) return "connectivity";
  if (/(env|mode|debug|log|trace)/.test(normalized)) return "operational";
  if (/(feature|flag|enable|disable)/.test(normalized)) return "feature-control";

  return "general";
}

function extractConfigEntries(lines) {
  const entries = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^#/.test(line)) continue;

    const envMatch = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (envMatch) {
      const key = envMatch[1];
      entries.push({
        key,
        valuePreview: envMatch[2].slice(0, 60),
        impact: classifySettingImpact(key),
      });
      continue;
    }

    const jsonMatch = line.match(/^"?([a-zA-Z0-9_.-]+)"?\s*:\s*(.+?)(,)?$/);
    if (jsonMatch) {
      const key = jsonMatch[1];
      entries.push({
        key,
        valuePreview: jsonMatch[2].slice(0, 60),
        impact: classifySettingImpact(key),
      });
    }
  }

  return entries.slice(0, 24);
}

function summarizeImpactGroups(entries) {
  const counts = {
    security: 0,
    performance: 0,
    connectivity: 0,
    operational: 0,
    "feature-control": 0,
    general: 0,
  };

  for (const entry of entries) {
    counts[entry.impact] = (counts[entry.impact] || 0) + 1;
  }

  return counts;
}

function analyzeTechnicalDoc(input) {
  const lines = getTopLines(input, 240);
  const headingCount = lines.filter((line) => /^#{1,6}\s+/.test(line.trim())).length;
  const bulletCount = lines.filter((line) => /^[-*]\s+/.test(line.trim())).length;
  const codeFenceCount = (input.match(/```/g) || []).length;
  const apiTermCount = (input.match(/\b(endpoint|method|parameter|response|request|status code|auth)\b/gi) || []).length;
  const prereqMentions = (input.match(/\b(prerequisite|required|before you start|dependency)\b/gi) || []).length;
  const sections = extractDocSections(lines);
  const endpoints = extractHttpEndpoints(lines);
  const parameterHints = extractParameterHints(lines);
  const prerequisites = extractPrerequisites(lines);

  return {
    detectedType: "documentation",
    concepts: {
      headingCount,
      bulletCount,
      hasCodeSamples: codeFenceCount > 0,
      apiFocused: apiTermCount >= 2,
      prerequisiteMentions: prereqMentions,
    },
    semanticDetails: {
      sections,
      apiEndpoints: endpoints,
      parameterHints,
      prerequisites,
    },
    organizationHint: "Organize explanation by concept sections and prerequisites.",
  };
}

function analyzeConfig(input) {
  const lines = getTopLines(input, 240);
  const keyValueLines = lines.filter((line) => /=|:/.test(line) && !/^\s*#/.test(line)).length;
  const envStyle = lines.some((line) => /^[A-Z_]+=.*/.test(line.trim()));
  const jsonLike = /^\s*\{[\s\S]*\}\s*$/m.test(input);
  const entries = extractConfigEntries(lines);
  const impactSummary = summarizeImpactGroups(entries);
  const requiredLikely = entries.filter((entry) => /key|token|secret|url|host|port|db/i.test(entry.key)).map((entry) => entry.key);

  return {
    detectedType: "config",
    configStyle: envStyle ? "env" : jsonLike ? "json" : "general",
    stats: {
      lineCount: lines.length,
      keyValueLines,
    },
    keyComponents: [
      envStyle ? "environment variables" : null,
      jsonLike ? "structured settings" : null,
      keyValueLines > 0 ? "configuration keys" : null,
    ].filter(Boolean),
    semanticDetails: {
      entries,
      impactSummary,
      likelyRequiredKeys: requiredLikely.slice(0, 10),
    },
  };
}

function looksLikeDocumentation(input) {
  return /\b(overview|installation|usage|api|endpoint|request|response|prerequisite)\b/i.test(input);
}

function looksLikeConfig(input) {
  return /^[A-Z_]+=.+/m.test(input) || /"\w+"\s*:\s*/.test(input) || /^\s*\{[\s\S]*\}\s*$/m.test(input);
}

function analyzeError(input) {
  const lines = getTopLines(input, 50);
  const firstLine = lines.find((line) => line.trim()) || "";

  let errorType = "General Error";
  if (/typeerror/i.test(input)) errorType = "TypeError";
  else if (/referenceerror/i.test(input)) errorType = "ReferenceError";
  else if (/syntaxerror/i.test(input)) errorType = "SyntaxError";
  else if (/module not found|cannot find module/i.test(input)) errorType = "Module Resolution Error";
  else if (/timeout/i.test(input)) errorType = "Timeout Error";

  return {
    detectedType: "error",
    errorType,
    headline: firstLine,
    probableCause: "Cause inferred from message patterns. Full stack trace may improve accuracy.",
  };
}

function analyzeInput(content, requestedType = "auto") {
  const input = content.trim();
  const inferredType = looksLikeError(input)
    ? "error"
    : looksLikeDocumentation(input)
      ? "documentation"
      : looksLikeConfig(input)
        ? "config"
        : "code";
  const finalType = requestedType === "auto" ? inferredType : requestedType;

  if (finalType === "error") {
    return analyzeError(input);
  }

  if (finalType === "documentation") {
    return analyzeTechnicalDoc(input);
  }

  if (finalType === "config") {
    return analyzeConfig(input);
  }

  return analyzeCode(input);
}

module.exports = {
  analyzeInput,
};
