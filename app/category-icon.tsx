import type { CSSProperties } from "react";
import {
  Wallet,
  ShoppingBasket,
  Utensils,
  CarFront,
  House,
  Repeat2,
  ShoppingBag,
  Film,
  Heart,
  ArrowDownLeft,
  ArrowLeftRight,
  type LucideIcon,
} from "lucide-react";
const categoryInfo: Record<string, { icon: LucideIcon; color: string; background: string }> = {
  Alimentation: { icon: ShoppingBasket, color: "#ffffff", background: "#2e9e62" },
  Restaurants: { icon: Utensils, color: "#ffffff", background: "#e0782f" },
  Transport: { icon: CarFront, color: "#ffffff", background: "#3a7be0" },
  Logement: { icon: House, color: "#ffffff", background: "#c9772a" },
  Abonnements: { icon: Repeat2, color: "#ffffff", background: "#8a4fd8" },
  Shopping: { icon: ShoppingBag, color: "#ffffff", background: "#d9467a" },
  Loisirs: { icon: Film, color: "#ffffff", background: "#1f9aa8" },
  Santé: { icon: Heart, color: "#ffffff", background: "#e0484a" },
  Salaire: { icon: ArrowDownLeft, color: "#ffffff", background: "#2e9e62" },
  Virement: { icon: ArrowLeftRight, color: "#ffffff", background: "#7a8290" },
};
export default function CategoryIcon({ category, size = 19 }: { category: string; size?: number }) {
  const meta = categoryInfo[category] ?? { icon: Wallet, color: "#ffffff", background: "#8a8178" },
    Icon = meta.icon;
  return (
    <span
      className="category-icon"
      style={{ "--category-color": meta.color, "--category-background": meta.background } as CSSProperties}
    >
      <Icon size={size} strokeWidth={2} />
    </span>
  );
}
