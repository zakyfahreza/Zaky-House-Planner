import {
  Bike,
  Bolt,
  Carrot,
  Home,
  Landmark,
  Receipt,
  UtensilsCrossed,
  Wallet,
  Wifi,
} from "lucide-react";

interface CategoryIconProps {
  icon: string;
  className?: string;
}

export function CategoryIcon({ icon, className = "h-4 w-4" }: CategoryIconProps) {
  switch (icon) {
    case "home":
      return <Home className={className} />;
    case "credit-card":
      return <Landmark className={className} />;
    case "zap":
      return <Bolt className={className} />;
    case "wifi":
      return <Wifi className={className} />;
    case "shopping-basket":
      return <Carrot className={className} />;
    case "utensils":
      return <UtensilsCrossed className={className} />;
    case "fuel":
      return <Bike className={className} />;
    case "wrench":
      return <Receipt className={className} />;
    default:
      return <Wallet className={className} />;
  }
}

export function getCategorySoftTone(icon: string): {
  bg: string;
  fg: string;
} {
  switch (icon) {
    case "home":
      return { bg: "#E3EDF4", fg: "#2F4156" };
    case "credit-card":
      return { bg: "#F9ECE4", fg: "#A4532E" };
    case "zap":
      return { bg: "#FBF3DE", fg: "#A36B14" };
    case "wifi":
      return { bg: "#E6EEF9", fg: "#2E5B9A" };
    case "shopping-basket":
      return { bg: "#E5F2EA", fg: "#266846" };
    case "utensils":
      return { bg: "#E4F3F2", fg: "#1F6E6A" };
    case "fuel":
      return { bg: "#ECEAF8", fg: "#53469B" };
    case "wrench":
      return { bg: "#F3EBF8", fg: "#753E96" };
    default:
      return { bg: "#E8EEF2", fg: "#2F4156" };
  }
}
