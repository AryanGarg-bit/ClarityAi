function getFeedbackDirective(feedbackType) {
  switch (feedbackType) {
    case "confused":
      return {
        tone: "simplify",
        instruction: "Use simpler language, smaller steps, and define terms.",
      };
    case "more_detail":
      return {
        tone: "expand",
        instruction: "Add deeper technical detail and tradeoffs.",
      };
    case "analogy":
      return {
        tone: "analogy",
        instruction: "Include one practical real-world analogy.",
      };
    case "example":
      return {
        tone: "example",
        instruction: "Include one short concrete example.",
      };
    case "understood":
      return {
        tone: "advance",
        instruction: "Acknowledge understanding and provide a next-level tip.",
      };
    default:
      return {
        tone: "default",
        instruction: "Keep explanation clear and structured.",
      };
  }
}

module.exports = {
  getFeedbackDirective,
};
