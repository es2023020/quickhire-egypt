/**
 * Server side of the one AI screening switch. Default off; set AI_SCREENING_ENABLED=true
 * in the deployment environment to turn scoring back on. The scoring code stays in place.
 */
export const AI_SCREENING_ENABLED = String(process.env.AI_SCREENING_ENABLED ?? "false").toLowerCase() === "true";
