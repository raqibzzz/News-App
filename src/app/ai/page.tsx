"use client";

import { useEffect, useRef, useState, KeyboardEvent } from "react";
import { Bot, Send, Trash2, Sparkles } from "lucide-react";
import { useAi } from "@/components/ai/AiProvider";
import { ArticleCard } from "@/components/news/ArticleCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Article } from "@/types/article";

const WELCOME =
  "Hi! I'm your AI news assistant powered by GPT-4o-mini. Ask me about any topic — like \"What's happening in tech?\" or \"Show me the latest world news\" — and I'll search our database and summarize what I find.";

const EXAMPLE_PROMPTS = [
  "What's the top tech news today?",
  "Any major world news recently?",
  "Latest business headlines",
  "Recent science discoveries",
];

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-1 py-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-2.5 h-2.5 rounded-full bg-muted-foreground/40 animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </div>
  );
}

function MessageBubble({
  role,
  content,
  articles,
  suggestions,
  streaming,
  onSuggestionClick,
  isLast,
}: {
  role: "user" | "assistant";
  content: string;
  articles?: Article[];
  suggestions?: string[];
  streaming?: boolean;
  onSuggestionClick?: (s: string) => void;
  isLast: boolean;
}) {
  const isUser = role === "user";

  return (
    <div className={cn("flex flex-col gap-3", isUser ? "items-end" : "items-start")}>
      {/* Avatar + bubble */}
      <div className={cn("flex items-start gap-3 w-full", isUser && "flex-row-reverse")}>
        {!isUser && (
          <div className="shrink-0 w-9 h-9 rounded-full bg-primary flex items-center justify-center mt-0.5">
            <Bot size={18} className="text-primary-foreground" />
          </div>
        )}
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm leading-relaxed",
            isUser
              ? "bg-primary text-primary-foreground rounded-tr-sm max-w-[75%]"
              : "bg-muted text-foreground rounded-tl-sm flex-1"
          )}
        >
          {content ? (
            <span
              dangerouslySetInnerHTML={{
                __html: content
                  .replace(/\[SUGGESTIONS\]:[\s\S]*$/, "")
                  .trim()
                  .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                  .replace(/\n/g, "<br/>"),
              }}
            />
          ) : streaming ? (
            <TypingIndicator />
          ) : null}
          {streaming && content && (
            <span className="inline-block w-0.5 h-[1em] bg-current ml-0.5 animate-pulse align-middle" />
          )}
        </div>
      </div>

      {/* Article cards grid */}
      {articles && articles.length > 0 && (
        <div className={cn("w-full", !isUser && "pl-12")}>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {articles.slice(0, 6).map((a) => (
              <ArticleCard key={a.id} article={a} compact />
            ))}
          </div>
        </div>
      )}

      {/* Suggestion chips */}
      {isLast && !streaming && suggestions && suggestions.length > 0 && (
        <div className={cn("flex flex-wrap gap-2 w-full", !isUser && "pl-12")}>
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => onSuggestionClick?.(s)}
              className="text-sm px-3.5 py-1.5 rounded-full border border-border bg-background hover:bg-accent hover:text-accent-foreground transition-colors text-left"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AiPage() {
  const { messages, sendMessage, isLoading, clearMessages } = useAi();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSend = () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    sendMessage(text);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestion = (s: string) => {
    if (isLoading) return;
    sendMessage(s);
  };

  return (
    /* fixed so it always fills viewport below the sticky navbar, unaffected by body scroll */
    <div className="fixed inset-x-0 bottom-0 top-[57px] z-10 flex flex-col bg-background">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-4 md:px-6 py-4 border-b border-border shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
            <Bot size={20} className="text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none">AI News Assistant</h1>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
              <Sparkles size={10} />
              Powered by GPT-4o-mini · {600}+ articles indexed
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearMessages}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <Trash2 size={14} />
            Clear chat
          </Button>
        )}
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto min-h-0 px-4 md:px-6">
        <div className="flex flex-col gap-6 py-6 max-w-4xl mx-auto">
          {/* Welcome message */}
          <MessageBubble
            role="assistant"
            content={WELCOME}
            isLast={messages.length === 0}
            onSuggestionClick={handleSuggestion}
            suggestions={messages.length === 0 ? EXAMPLE_PROMPTS : undefined}
          />

          {/* Conversation */}
          {messages.map((msg, i) => (
            <MessageBubble
              key={i}
              role={msg.role}
              content={msg.content}
              articles={msg.articles}
              suggestions={msg.suggestions}
              streaming={msg.streaming}
              isLast={i === messages.length - 1}
              onSuggestionClick={handleSuggestion}
            />
          ))}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Input bar ── */}
      <div className="shrink-0 px-4 md:px-6 py-4 border-t border-border bg-background">
        <div className="max-w-4xl mx-auto flex gap-3">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about any news topic…"
            disabled={isLoading}
            className="flex-1 h-11 text-base rounded-xl bg-muted/50"
          />
          <Button
            size="icon"
            className="h-11 w-11 shrink-0 rounded-xl"
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            aria-label="Send"
          >
            <Send size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}
