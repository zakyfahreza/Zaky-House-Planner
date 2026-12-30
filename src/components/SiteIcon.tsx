import {
  CalendarCheck2,
  Home,
  Sparkles,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import type { SiteIconId } from "@/lib/theme";

interface SiteIconProps {
  iconId: SiteIconId;
  className?: string;
}

export function SiteIcon({ iconId, className = "h-5 w-5" }: SiteIconProps) {
  switch (iconId) {
    case "home-warm":
      return <Home className={className} />;
    case "calendar-home":
      return <CalendarCheck2 className={className} />;
    case "wallet-home":
      return <Wallet className={className} />;
    case "utensils-home":
      return <UtensilsCrossed className={className} />;
    case "sparkles-home":
      return <Sparkles className={className} />;
    case "house-planner":
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
          <path
            d="M3.5 10.5L12 3.5L20.5 10.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M5.5 9.5V19C5.5 19.8284 6.17157 20.5 7 20.5H17C17.8284 20.5 18.5 19.8284 18.5 19V9.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="8.5"
            y="11.5"
            width="7"
            height="5.5"
            rx="1.5"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      );
  }
}
