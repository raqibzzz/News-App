import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNow } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function timeAgo(date: Date | string): string {
  try {
    const d = typeof date === "string" ? new Date(date) : date;
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return "unknown time";
  }
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "…";
}

export function getDomainFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return url;
  }
}

export function categoryColor(category: string): string {
  const colors: Record<string, string> = {
    world: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    tech: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    business: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    sports: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
    science: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-300",
    entertainment: "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300",
    politics: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    general: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
  };
  return colors[category] ?? colors.general;
}
