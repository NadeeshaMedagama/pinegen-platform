/**
 * The one plain-text helper (spec: Answer.text · S25). It lives in lib/faq/buildFaqSchema.ts, next to the FAQ code
 * that used to carry private copies, and is re-exported here for the schema platform.
 * toPlainQuestionText is its FAQ-question variant: it keeps a number the writer typed at the start ("1. ").
 */
export { toPlainQuestionText, toPlainText } from "@/lib/faq/buildFaqSchema";
