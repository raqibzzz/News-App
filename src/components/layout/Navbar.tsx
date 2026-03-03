"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, Bookmark, Newspaper, Moon, Sun, Menu, X, RefreshCw, Bot } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { CATEGORIES } from "@/types/article";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [fetching, startFetch] = useTransition();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    setMobileOpen(false);
  };

  const handleFetch = () => {
    startFetch(async () => {
      await fetch("/api/fetch", { method: "POST" });
      router.refresh();
    });
  };

  const navLinks = (
    <nav className="flex flex-col md:flex-row items-start md:items-center gap-1">
      {CATEGORIES.map((cat) => (
        <Link
          key={cat.value}
          href={cat.value === "general" ? "/" : `/category/${cat.value}`}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
            "hover:bg-accent hover:text-accent-foreground",
            (cat.value === "general" && pathname === "/") ||
              pathname === `/category/${cat.value}`
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground"
          )}
          onClick={() => setMobileOpen(false)}
        >
          <span className="text-base">{cat.icon}</span>
          {cat.label}
        </Link>
      ))}
    </nav>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        {/* Top bar */}
        <div className="flex h-14 items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0 font-bold text-lg">
            <Newspaper size={22} className="text-primary" />
            <span>NewsFlow</span>
          </Link>

          {/* Search - desktop */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md">
            <div className="relative w-full">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search news…"
                className="pl-9 h-9 bg-muted/50 border-transparent focus:border-input"
              />
            </div>
          </form>

          {/* Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleFetch}
              disabled={fetching}
              title="Refresh news"
              className="h-8 w-8"
            >
              <RefreshCw size={15} className={cn(fetching && "animate-spin")} />
            </Button>
            <Link href="/bookmarks">
              <Button variant="ghost" size="icon" className="h-8 w-8" title="Bookmarks">
                <Bookmark size={15} />
              </Button>
            </Link>
            <Link href="/ai">
              <Button
                variant={pathname === "/ai" ? "secondary" : "ghost"}
                size="icon"
                className="h-8 w-8"
                title="AI Assistant"
              >
                <Bot size={15} />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title="Toggle theme"
            >
              <Sun size={15} className="rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon size={15} className="absolute rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>
            {/* Mobile menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 md:hidden">
                  <Menu size={15} />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 pt-10">
                <form onSubmit={handleSearch} className="mb-4">
                  <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search news…"
                      className="pl-9"
                    />
                  </div>
                </form>
                {navLinks}
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Category nav - desktop */}
        <div className="hidden md:block border-t border-border/40 overflow-x-auto">
          <div className="flex py-1">{navLinks}</div>
        </div>
      </div>
    </header>
  );
}
