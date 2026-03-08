# ClarityAI (Phase 1 + Phase 2 Starter)

A working implementation of the ClarityAI Adaptive Learning Copilot described in `design.md` and `requirements.md`, including core MVP and initial Phase 2 adaptive features.

## What this build includes

- Basic code analysis and explanation
- Basic error message analysis
- Documentation and configuration input analysis
- Semantic extraction for docs/config: API endpoints, parameter hints, prerequisites, config key impacts
- Simple web interface for input and output
- Conversation history in the UI
- Session-aware skill level detection (`beginner`, `intermediate`, `advanced`)
- Onboarding-based skill assessment (self rating + familiarity + learning goal)
- Per-session progress tracking (mastery score, milestones, interaction counters)
- Real-time feedback processing (`confused`, `more_detail`, `analogy`, `example`, `understood`)
- Language-specific guidance (idioms, pitfalls, debugging tips) for JavaScript, Python, Java, Go, Rust, and C#
- Optional OpenAI-powered explanation (falls back to local explainer)

## Run locally

1. Install dependencies:
   npm install
2. (Optional) Enable OpenAI integration:
   - Copy `.env.example` to `.env`
   - Set `OPENAI_API_KEY`
3. Start the app:
   npm run dev
4. Open:
   http://localhost:3000

## API

### `POST /api/explain`

Request body:

```json
{
  "content": "...",
   "contentType": "auto",
   "sessionId": "optional-session-id",
   "feedbackType": "optional-feedback"
}
```

- `contentType`: `auto` | `code` | `error` | `documentation` | `config`
- `feedbackType`: `confused` | `more_detail` | `analogy` | `example` | `understood`

Response includes:

- `session`: session id + current skill level
- `analysis`: detected input details
- `explanation`: structured educational response

For documentation input, `analysis.semanticDetails` can include extracted sections, endpoint patterns, parameter hints, and prerequisites.
For configuration input, `analysis.semanticDetails` can include key entries, impact categories, and likely required keys.

### `POST /api/feedback`

Request body:

```json
{
   "sessionId": "required-session-id",
   "feedbackType": "confused"
}
```

Returns an adjusted explanation for the most recent input in that session.

### `POST /api/onboarding`

Request body:

```json
{
   "sessionId": "optional-session-id",
   "selfRatedSkill": "beginner",
   "familiarity": 4,
   "goal": "Learn debugging fundamentals"
}
```

Sets initial skill level and marks onboarding as complete for the session.

### `GET /api/session/:sessionId/progress`

Returns session skill, onboarding info, mastery score, milestones, and interaction statistics.
