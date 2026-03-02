import Link from "next/link";
import { Newspaper, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
        <Newspaper size={36} className="text-muted-foreground" />
      </div>
      <div>
        <h1 className="text-4xl font-black">404</h1>
        <p className="text-xl font-semibold mt-2">Page not found</p>
        <p className="text-muted-foreground mt-2 max-w-sm">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
      </div>
      <Button asChild>
        <Link href="/">
          <Home size={16} className="mr-2" />
          Go Home
        </Link>
      </Button>
    </div>
  );
}
