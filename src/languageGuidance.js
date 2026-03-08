const LANGUAGE_GUIDES = {
  javascript: {
    idioms: [
      "Prefer `const` by default and use `let` only when reassignment is needed.",
      "Use array methods (`map`, `filter`, `reduce`) for declarative data transforms.",
      "Handle async flows with `async/await` and explicit error handling.",
    ],
    pitfalls: [
      "Implicit type coercion can produce surprising results.",
      "`this` binding differs between regular functions and arrow functions.",
    ],
    debugging: [
      "Log intermediate values before and after transformations.",
      "Check stack traces and source map line mappings in dev tools.",
    ],
  },
  python: {
    idioms: [
      "Use clear function names and small, focused functions.",
      "Prefer list/dict comprehensions for simple transformations.",
      "Use context managers (`with`) for files and resources.",
    ],
    pitfalls: [
      "Mutable default arguments can leak state across calls.",
      "Indentation errors can change control flow unexpectedly.",
    ],
    debugging: [
      "Reproduce with the smallest input that still fails.",
      "Inspect traceback from the first failing frame to isolate root cause.",
    ],
  },
  java: {
    idioms: [
      "Keep classes cohesive and methods single-responsibility.",
      "Use interfaces for abstraction boundaries.",
      "Prefer immutable objects where practical.",
    ],
    pitfalls: [
      "Null handling is a common source of runtime errors.",
      "Unchecked exceptions can hide contract issues.",
    ],
    debugging: [
      "Start from the first application frame in stack traces.",
      "Validate object lifecycle and dependency initialization order.",
    ],
  },
  go: {
    idioms: [
      "Return errors explicitly and handle them immediately.",
      "Keep package APIs small and focused.",
      "Use goroutines/channels only where concurrency adds clear value.",
    ],
    pitfalls: [
      "Ignoring returned errors leads to silent failures.",
      "Data races appear when shared state is not synchronized.",
    ],
    debugging: [
      "Check error return values at each boundary.",
      "Use focused logs around goroutine boundaries and channel ops.",
    ],
  },
  rust: {
    idioms: [
      "Model failures with `Result` and handle them explicitly.",
      "Use ownership/borrowing to make data flow clear and safe.",
      "Prefer iterators and pattern matching for expressive control flow.",
    ],
    pitfalls: [
      "Borrow checker errors often indicate unclear data ownership.",
      "Overusing `clone` can hide ownership design issues.",
    ],
    debugging: [
      "Read compiler diagnostics fully; they usually suggest valid fixes.",
      "Reduce complex lifetimes by introducing smaller scopes.",
    ],
  },
  csharp: {
    idioms: [
      "Use dependency injection for testable services.",
      "Prefer async APIs for I/O-bound work.",
      "Model nullable references explicitly.",
    ],
    pitfalls: [
      "Nullability mismatches cause avoidable runtime exceptions.",
      "Blocking async code can cause deadlocks.",
    ],
    debugging: [
      "Check exception inner details and call stack chain.",
      "Validate DI registrations and lifetime scopes.",
    ],
  },
};

function getLanguageGuidance(language = "unknown") {
  return LANGUAGE_GUIDES[language] || null;
}

module.exports = {
  getLanguageGuidance,
};
