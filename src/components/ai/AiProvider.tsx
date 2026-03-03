"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { Article } from "@/types/article";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  articles?: Article[];
  suggestions?: string[];
  streaming?: boolean;
}

interface AiContextValue {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  messages: ChatMessage[];
  sendMessage: (text: string) => void;
  isLoading: boolean;
  clearMessages: () => void;
}

const AiContext = createContext<AiContextValue | null>(null);

export function useAi() {
  const ctx = useContext(AiContext);
  if (!ctx) throw new Error("useAi must be used inside AiProvider");
  return ctx;
}

export function AiProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;

      const userMsg: ChatMessage = { role: "user", content: text };
      const newMessages = [...messages, userMsg];
      setMessages(newMessages);
      setIsLoading(true);

      // Add a streaming placeholder for the assistant
      const placeholderIdx = newMessages.length;
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "", streaming: true },
      ]);

      try {
        // Build Anthropic-compatible message history (text only, no articles/suggestions)
        const apiMessages = newMessages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: apiMessages }),
        });

        if (!res.ok || !res.body) {
          const body = await res.json().catch(() => ({})) as { error?: string };
          throw new Error(body.error ?? `Request failed (${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let streamedText = "";
        let streamedArticles: Article[] = [];
        let streamedSuggestions: string[] = [];

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const event = JSON.parse(line.slice(6)) as {
                type: string;
                delta?: string;
                articles?: Article[];
                suggestions?: string[];
                message?: string;
              };

              if (event.type === "text" && event.delta) {
                streamedText += event.delta;
                // Strip the [SUGGESTIONS] block from displayed text
                const displayText = streamedText
                  .replace(/\[SUGGESTIONS\]:\s*\{[\s\S]*?\}\s*$/, "")
                  .trimEnd();
                setMessages((prev) => {
                  const updated = [...prev];
                  updated[placeholderIdx] = {
                    role: "assistant",
                    content: displayText,
                    articles: streamedArticles,
                    streaming: true,
                  };
                  return updated;
                });
              } else if (event.type === "articles" && event.articles) {
                streamedArticles = event.articles;
              } else if (event.type === "suggestions" && event.suggestions) {
                streamedSuggestions = event.suggestions;
              } else if (event.type === "error") {
                streamedText = event.message ?? "Something went wrong.";
              } else if (event.type === "done") {
                const displayText = streamedText
                  .replace(/\[SUGGESTIONS\]:\s*\{[\s\S]*?\}\s*$/, "")
                  .trimEnd();
                setMessages((prev) => {
                  const updated = [...prev];
                  updated[placeholderIdx] = {
                    role: "assistant",
                    content: displayText,
                    articles: streamedArticles.length > 0 ? streamedArticles : undefined,
                    suggestions: streamedSuggestions.length > 0 ? streamedSuggestions : undefined,
                    streaming: false,
                  };
                  return updated;
                });
              }
            } catch {
              // skip malformed SSE lines
            }
          }
        }
      } catch (err) {
        console.error("[AiProvider] sendMessage error:", err);
        setMessages((prev) => {
          const updated = [...prev];
          updated[placeholderIdx] = {
            role: "assistant",
            content: (err as Error).message || "Sorry, something went wrong. Please try again.",
            streaming: false,
          };
          return updated;
        });
      } finally {
        setIsLoading(false);
      }
    },
    [messages, isLoading]
  );

  const clearMessages = useCallback(() => setMessages([]), []);

  return (
    <AiContext.Provider
      value={{ isOpen, setIsOpen, messages, sendMessage, isLoading, clearMessages }}
    >
      {children}
    </AiContext.Provider>
  );
}
