/**
 * Support Knowledge Base Service
 * Reads knowledge base Q&As uploaded via Excel from PostgreSQL (Supabase cms_pages)
 * and performs intelligent semantic/keyword matching to answer user questions.
 */

import { getSupabaseCmsClient, isSupabaseCmsConfigured } from "@/lib/supabase/cms-client";
import { serverLogger } from "@/lib/serverLogger";

export interface KnowledgeItem {
  category?: string;
  question: string;
  answer: string;
  keywords?: string;
  link?: string;
}

const KNOWLEDGE_PAGE_KEY = "support_knowledge_excel";

// In-memory cache for fast lookups
let cachedKnowledge: {
  rows: KnowledgeItem[];
  fetchedAt: number;
} | null = null;

const CACHE_TTL_MS = 60 * 1000; // 1 minute cache

/**
 * Fetch all knowledge rows from PostgreSQL (Supabase)
 */
export async function getKnowledgeBaseRows(): Promise<KnowledgeItem[]> {
  const now = Date.now();
  if (cachedKnowledge && now - cachedKnowledge.fetchedAt < CACHE_TTL_MS) {
    return cachedKnowledge.rows;
  }

  try {
    if (!isSupabaseCmsConfigured()) {
      return [];
    }

    const supabase = getSupabaseCmsClient();
    const { data, error } = await supabase
      .from("cms_pages")
      .select("payload")
      .eq("page_key", KNOWLEDGE_PAGE_KEY)
      .maybeSingle();

    if (error || !data || !data.payload) {
      return [];
    }

    const payload = data.payload as any;
    const rows: KnowledgeItem[] = Array.isArray(payload.rows) ? payload.rows : [];

    cachedKnowledge = {
      rows,
      fetchedAt: now,
    };

    return rows;
  } catch (err) {
    await serverLogger.error(
      "[KnowledgeBase] Error retrieving support knowledge from Supabase",
      err instanceof Error ? err : new Error(String(err)),
      { module: "support-knowledge" },
      undefined
    );
    return [];
  }
}

/**
 * Generate a conversational response using Google Gemma 4 31B (via OpenRouter)
 * synthesized with verified knowledge facts from our Supabase PostgreSQL database.
 */
async function synthesizeWithGemma(
  userMessage: string,
  matchedItem: KnowledgeItem,
): Promise<string | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  const model = process.env.OPENROUTER_MODEL || "google/gemma-4-31b-it";

  const systemPrompt = `You are the PineGen AI Customer Support Assistant.
Your task is to answer customer questions accurately, politely, and conversationally.
CRITICAL INSTRUCTION: Base your answer strictly on the following verified facts from our knowledge base. Do not invent pricing, rules, or features. Include the official link if relevant.

[Verified Knowledge Base Fact]
Topic: ${matchedItem.category || "General"}
Question: ${matchedItem.question}
Verified Answer: ${matchedItem.answer}
${matchedItem.link ? `Official Link: ${matchedItem.link}` : ""}

Guidelines:
1. Speak in a helpful, friendly, and professional tone.
2. Directly address what the user asked.
3. If an official link is provided, provide it clearly.`;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://www.pinegen.ai",
        "X-Title": "PineGen AI Customer Support",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        temperature: 0.3,
        max_tokens: 600,
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const gemmaReply = data?.choices?.[0]?.message?.content?.trim();
    return gemmaReply || null;
  } catch (err) {
    return null;
  }
}

/**
 * Match a user question against the uploaded Excel knowledge base in Supabase PostgreSQL
 * and synthesize the response with Google Gemma 4 31B.
 */
export async function findKnowledgeAnswer(userMessage: string): Promise<string | null> {
  if (!userMessage || typeof userMessage !== "string") {
    return null;
  }

  const cleanQuery = userMessage.toLowerCase().trim();
  if (cleanQuery.length < 3) {
    return null;
  }

  const rows = await getKnowledgeBaseRows();
  if (!rows || rows.length === 0) {
    return null;
  }

  // Tokenize user message into words (removing common punctuation)
  const queryTokens = cleanQuery
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["the", "and", "for", "with", "how", "can", "what", "are", "you"].includes(w));

  let bestMatch: KnowledgeItem | null = null;
  let highestScore = 0;

  for (const item of rows) {
    const qLower = (item.question || "").toLowerCase();
    const kwLower = (item.keywords || "").toLowerCase();
    const aLower = (item.answer || "").toLowerCase();

    // 1. Direct substring match in question (highest priority)
    if (qLower.includes(cleanQuery) || cleanQuery.includes(qLower)) {
      bestMatch = item;
      highestScore = 100;
      break;
    }

    let score = 0;

    // Check keyword list
    if (kwLower) {
      const keywords = kwLower.split(/[,;]+/).map((k) => k.trim().toLowerCase());
      for (const kw of keywords) {
        if (!kw) continue;
        if (cleanQuery.includes(kw)) {
          score += 15;
        }
      }
    }

    // Check token overlaps
    for (const token of queryTokens) {
      if (qLower.includes(token)) {
        score += 8;
      }
      if (kwLower.includes(token)) {
        score += 6;
      }
      if (aLower.includes(token)) {
        score += 2;
      }
    }

    if (score > highestScore) {
      highestScore = score;
      bestMatch = item;
    }
  }

  // We require a minimum confidence threshold to consider it a real answer match
  if (bestMatch && highestScore >= 12) {
    // 1. Try to synthesize a rich conversational answer using Google Gemma 4 31B
    const gemmaAnswer = await synthesizeWithGemma(userMessage, bestMatch);
    if (gemmaAnswer) {
      return gemmaAnswer;
    }

    // 2. Fallback to direct verified database answer
    let answerText = bestMatch.answer.trim();
    if (bestMatch.link && !answerText.includes(bestMatch.link)) {
      answerText += `\n\nFor more details, visit: ${bestMatch.link}`;
    }
    return answerText;
  }

  return null;
}

