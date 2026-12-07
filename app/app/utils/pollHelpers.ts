export function parsePollData(text: string): { question: string; options: string[] } | null {
  if (!text || typeof text !== "string") return null;
  try {
    const parsed = JSON.parse(text);
    if (parsed?.type === "poll" && Array.isArray(parsed?.options)) {
      return { question: parsed.question, options: parsed.options };
    }
  } catch { }

  const optionMatch = text.match(/(?:^|\n)\s*Options:\s*\n([\s\S]+)$/i);
  if (optionMatch) {
    const question = text.slice(0, optionMatch.index).trim();
    const optionBlock = optionMatch[1];
    const options = optionBlock
      .split("\n")
      .map((line) => line.replace(/^\s*[\d.)\-\*\]]+/, "").trim())
      .filter((line) => line.length > 0);

    if (question && options.length > 0) {
      return { question, options };
    }
  }

  return null;
}

export function isConsultPoll(text: string): boolean {
  return parsePollData(text) !== null;
}
