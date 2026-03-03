import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const hasTavily = !!process.env.TAVILY_API_KEY;

const SYSTEM_PROMPT = `You are an AI news assistant for NewsFlow, a news aggregator app.

TOOLS:
- search_articles: Searches our live article database. ALWAYS call this first for every question.
${hasTavily ? "- search_web: Searches the internet for fresh news. Only use this as a fallback if search_articles returns 0 results." : ""}

RULES:
- Always call search_articles before answering — never answer from memory alone
- You can call it multiple times with different terms if the first returns few results
${hasTavily ? '- If search_articles returns 0 results, call search_web and begin your response with: "I didn\'t find this in our article database, so I searched the web for you."\n- Clearly indicate when results are from the web vs our database' : "- If search_articles returns 0 results, tell the user honestly and suggest different search terms or refreshing the news feed"}
- Give a clear, conversational 2-4 sentence summary of what you found
- Mention the sources and how recent the articles are
- Be concise — users are scanning news, not reading essays
- If no results anywhere, say so and suggest broader search terms

FORMAT:
After your summary, end with exactly this JSON block (no markdown fences, just raw JSON on its own line):
[SUGGESTIONS]:{"suggestions":["suggestion 1","suggestion 2","suggestion 3"]}

The suggestions should be natural follow-up questions relevant to what was just discussed.`;

const SEARCH_TOOL: OpenAI.ChatCompletionTool = {
  type: "function",
  function: {
    name: "search_articles",
    description:
      "Search the NewsFlow article database for news matching a topic, keyword, or category. Always call this first.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Keywords to search in article titles and descriptions",
        },
        category: {
          type: "string",
          enum: [
            "world", "tech", "business", "sports",
            "science", "entertainment", "politics", "general",
          ],
          description: "Optional category filter",
        },
        limit: {
          type: "number",
          description: "Max articles to return (default 6, max 10)",
        },
      },
      required: ["query"],
    },
  },
};

const WEB_SEARCH_TOOL: OpenAI.ChatCompletionTool = {
  type: "function",
  function: {
    name: "search_web",
    description:
      "Search the internet for recent news. Only call this if search_articles returned 0 results.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search query for finding news online",
        },
      },
      required: ["query"],
    },
  },
};

async function searchArticles(
  query: string,
  category?: string,
  limit = 6
): Promise<object[]> {
  const cap = Math.min(limit ?? 6, 10);
  return prisma.article.findMany({
    where: {
      AND: [
        category ? { category } : {},
        {
          OR: [
            { title: { contains: query } },
            { description: { contains: query } },
          ],
        },
      ],
    },
    orderBy: { relevanceScore: "desc" },
    take: cap,
    select: {
      id: true, title: true, description: true, url: true, imageUrl: true,
      source: true, sourceUrl: true, category: true, publishedAt: true,
      fetchedAt: true, relevanceScore: true, sourceCount: true, groupId: true,
      content: true,
    },
  });
}

async function searchWeb(query: string): Promise<{ mapped: object[]; raw: object[] }> {
  if (!hasTavily) return { mapped: [], raw: [] };
  try {
    const { tavily } = await import("@tavily/core");
    const client = tavily({ apiKey: process.env.TAVILY_API_KEY! });
    const result = await client.search(query, {
      topic: "news",
      days: 7,
      maxResults: 6,
      searchDepth: "basic",
    });

    const mapped = result.results.map((r, i) => {
      let source = "Web";
      let sourceUrl = r.url;
      try { source = new URL(r.url).hostname.replace(/^www\./, ""); } catch {}
      try { sourceUrl = new URL(r.url).origin; } catch {}
      return {
        id: `web-${i}-${Date.now()}`,
        title: r.title,
        description: r.content?.slice(0, 300) ?? null,
        content: null,
        url: r.url,
        imageUrl: null,
        source,
        sourceUrl,
        category: "general",
        publishedAt: r.publishedDate ? new Date(r.publishedDate) : new Date(),
        fetchedAt: new Date(),
        relevanceScore: 0,
        sourceCount: 1,
        groupId: null,
      };
    });

    const raw = result.results.map((r) => ({
      title: r.title,
      url: r.url,
      content: r.content,
      publishedDate: r.publishedDate,
    }));

    return { mapped, raw };
  } catch (err) {
    console.error("[search_web] Tavily error:", err);
    return { mapped: [], raw: [] };
  }
}

export async function POST(req: NextRequest) {
  const limited = rateLimit(req);
  if (limited) return limited;

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "AI assistant is not configured. Add an OPENAI_API_KEY to enable it." },
      { status: 503 }
    );
  }

  let messages: OpenAI.ChatCompletionMessageParam[];
  try {
    const body = await req.json();
    const raw = body.messages;
    if (!Array.isArray(raw) || raw.length === 0) throw new Error();
    messages = raw.map((m: { role: string; content: string }) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const activeTools = hasTavily ? [SEARCH_TOOL, WEB_SEARCH_TOOL] : [SEARCH_TOOL];
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      };

      try {
        const contextMessages: OpenAI.ChatCompletionMessageParam[] = [
          { role: "system", content: SYSTEM_PROMPT },
          ...messages,
        ];

        const allArticles: object[] = [];
        const MAX_ROUNDS = 4;

        // ── Agentic tool-use loop (non-streaming) ──────────────────────────
        for (let round = 0; round < MAX_ROUNDS; round++) {
          const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: contextMessages,
            tools: activeTools,
            // Force a tool call on the first round so the model always searches
            tool_choice: round === 0
              ? { type: "function", function: { name: "search_articles" } }
              : "auto",
          });

          const choice = response.choices[0];

          if (choice.finish_reason !== "tool_calls" || !choice.message.tool_calls?.length) {
            // No more tool calls — exit and let the streaming call handle text
            break;
          }

          contextMessages.push(choice.message);

          for (const tc of choice.message.tool_calls) {
            if (tc.type !== "function") continue;
            const args = JSON.parse(tc.function.arguments) as Record<string, unknown>;
            let toolResult = "";

            if (tc.function.name === "search_articles") {
              const articles = await searchArticles(
                args.query as string,
                args.category as string | undefined,
                args.limit as number | undefined
              );
              allArticles.push(...articles);
              toolResult = JSON.stringify(articles);
            } else if (tc.function.name === "search_web") {
              const { mapped, raw } = await searchWeb(args.query as string);
              allArticles.push(...mapped);
              toolResult = JSON.stringify(raw);
            }

            contextMessages.push({
              role: "tool",
              tool_call_id: tc.id,
              content: toolResult,
            });
          }
        }

        // Send all found articles to client before streaming text
        if (allArticles.length > 0) {
          send({ type: "articles", articles: allArticles });
        }

        // ── Stream the final text response ─────────────────────────────────
        // Replace system prompt with a summary-only instruction so the model
        // doesn't try to call tools again (it has no tools in this call).
        const SUMMARY_SYSTEM = `You are an AI news assistant. Search results have already been fetched and are in the conversation above. Now write your response:
- Give a clear, conversational 2-4 sentence summary of what was found
- Mention the sources and how recent the articles are
- Be concise — users are scanning news, not reading essays
- If no results were found, say so honestly and suggest broader search terms
${hasTavily ? '- If results came from the web (not the database), begin with: "I didn\'t find this in our article database, so I searched the web for you."' : ""}

After your summary, end with exactly this JSON block (no markdown fences, just raw JSON on its own line):
[SUGGESTIONS]:{"suggestions":["suggestion 1","suggestion 2","suggestion 3"]}

The suggestions should be natural follow-up questions relevant to what was just discussed.`;

        const finalMessages: OpenAI.ChatCompletionMessageParam[] = [
          { role: "system", content: SUMMARY_SYSTEM },
          ...contextMessages.slice(1), // skip original system prompt
        ];

        const textStream = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: finalMessages,
          stream: true,
        });

        let fullText = "";
        for await (const chunk of textStream) {
          const content = chunk.choices[0]?.delta?.content;
          if (content) {
            fullText += content;
            send({ type: "text", delta: content });
          }
        }

        // Extract and send suggestion chips
        const suggMatch = fullText.match(/\[SUGGESTIONS\]:\s*(\{[\s\S]*?\})\s*$/);
        if (suggMatch) {
          try {
            const parsed = JSON.parse(suggMatch[1]) as { suggestions?: string[] };
            if (Array.isArray(parsed.suggestions)) {
              send({ type: "suggestions", suggestions: parsed.suggestions });
            }
          } catch {
            // ignore parse error
          }
        }

        send({ type: "done" });
        controller.close();
      } catch (err) {
        console.error("[/api/ai/chat]", err);
        send({ type: "error", message: (err as Error).message });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
