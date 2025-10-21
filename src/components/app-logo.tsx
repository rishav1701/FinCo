import { cn } from "@/lib/utils";

export function AppLogo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 text-lg font-bold", className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-primary"
      >
        <circle 
            cx="12" 
            cy="12" 
            r="10" 
            stroke="currentColor" 
            strokeWidth="2"
        />
        <path 
            d="M10 8H14M10 12H13M10 16H12" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round"
        />
      </svg>
      <span className="font-headline">finCo</span>
    </div>
  );
}
