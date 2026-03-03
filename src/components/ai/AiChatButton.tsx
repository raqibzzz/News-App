"use client";

import { Bot } from "lucide-react";
import { useAi } from "./AiProvider";
import { cn } from "@/lib/utils";

export function AiChatButton() {
  const { isOpen, setIsOpen } = useAi();

  return (
    <button
      onClick={() => setIsOpen(!isOpen)}
      aria-label={isOpen ? "Close AI assistant" : "Open AI assistant"}
      className={cn(
        "fixed bottom-6 right-6 z-50 flex items-center justify-center",
        "w-14 h-14 rounded-full shadow-lg transition-all duration-200",
        "bg-primary text-primary-foreground hover:scale-110 active:scale-95",
        isOpen && "rotate-12"
      )}
    >
      <Bot size={24} />
      {/* Pulsing dot when closed */}
      {!isOpen && (
        <span className="absolute top-0 right-0 w-3 h-3 rounded-full bg-green-400 border-2 border-background animate-pulse" />
      )}
    </button>
  );
}
