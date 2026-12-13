/**
 * The single switch for AI voice screening.
 *
 * Off by default: a candidate's recording is stored privately and played to the
 * employer who received the application. Nothing is sent to a model provider while
 * this is false. Flip it to true (VITE_AI_SCREENING=true at build time) to bring the
 * consent line, the scoring call and the score surfaces back; the code behind it is
 * kept, not rebuilt.
 */
export const AI_SCREENING_ENABLED =
  String(import.meta.env.VITE_AI_SCREENING ?? "false").toLowerCase() === "true";
