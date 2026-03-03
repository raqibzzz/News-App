"use client";

import { useEffect, useRef, useState, KeyboardEvent } from "react";
import { Bot, Send, Trash2, X } from "lucide-react";
import { useAi } from "./AiProvider";
import { ArticleCard } from "@/components/news/ArticleCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const WELCOME =
  "Hi! I'm your AI news assistant. Ask me anything — like \"What's happening in tech?\" or \"Show me the latest business news\" and I'll search our article database for you.";

const EXAMPLE_PROMPTS = [
  "What's the top tech news today?",
  "Any major world news recently?",
  "Latest business headlines",
];

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-3 py-2">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-2 h-2 rounded-full bg-muted-foreground/50 animate-bounce"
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
  articles?: import("@/types/article").Article[];
  suggestions?: string[];
  streaming?: boolean;
  onSuggestionClick?: (s: string) => void;
  isLast: boolean;
}) {
  const isUser = role === "user";

  return (
    <div className={cn("flex flex-col gap-2", isUser ? "items-end" : "items-start")}>
      {/* Avatar + bubble */}
      <div className={cn("flex items-start gap-2 max-w-[92%]", isUser && "flex-row-reverse")}>
        {!isUser && (
          <div className="shrink-0 w-7 h-7 rounded-full bg-primary flex items-center justify-center mt-0.5">
            <Bot size={14} className="text-primary-foreground" />
          </div>
        )}
        <div
          className={cn(
            "rounded-2xl px-3 py-2 text-sm leading-relaxed",
            isUser
              ? "bg-primary text-primary-foreground rounded-tr-sm"
              : "bg-muted text-foreground rounded-tl-sm"
          )}
        >
          {content ? (
            // Render bold markdown (**text**) and line breaks
            <span
              dangerouslySetInnerHTML={{
                __html: content
                  .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
                  .replace(/\n/g, "<br/>"),
              }}
            />
          ) : streaming ? (
            <TypingIndicator />
          ) : null}
          {streaming && content && (
            <span className="inline-block w-0.5 h-3.5 bg-current ml-0.5 animate-pulse align-middle" />
          )}
        </div>
      </div>

      {/* Article cards */}
      {articles && articles.length > 0 && (
        <div className="w-full flex flex-col gap-2 mt-1">
          {articles.slice(0, 5).map((a) => (
            <ArticleCard key={a.id} article={a} compact />
          ))}
        </div>
      )}

      {/* Suggestion chips */}
      {isLast && !streaming && suggestions && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-1 w-full">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => onSuggestionClick?.(s)}
              className="text-xs px-2.5 py-1 rounded-full border border-border hover:bg-accent hover:text-accent-foreground transition-colors text-left"
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function AiChatPanel() {
  const { isOpen, setIsOpen, messages, sendMessage, isLoading, clearMessages } =
    useAi();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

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
    setInput("");
    sendMessage(s);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-24 right-4 z-50 w-[min(420px,calc(100vw-2rem))] h-[min(620px,calc(100dvh-8rem))] flex flex-col rounded-2xl border border-border bg-background shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center">
            <Bot size={14} className="text-primary-foreground" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-none">AI News Assistant</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Powered by Claude</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              onClick={clearMessages}
              aria-label="Clear chat"
            >
              <Trash2 size={14} />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={() => setIsOpen(false)}
            aria-label="Close"
          >
            <X size={16} />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-3 py-3">
        <div className="flex flex-col gap-4">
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
        </div>
        <div ref={bottomRef} />
      </ScrollArea>

      {/* Input */}
      <div className="shrink-0 px-3 py-3 border-t border-border bg-background">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about any news topic…"
            disabled={isLoading}
            className="flex-1 text-sm h-9 rounded-xl"
          />
          <Button
            size="icon"
            className="h-9 w-9 shrink-0 rounded-xl"
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            aria-label="Send"
          >
            <Send size={15} />
          </Button>
        </div>
      </div>
    </div>
  );
}
