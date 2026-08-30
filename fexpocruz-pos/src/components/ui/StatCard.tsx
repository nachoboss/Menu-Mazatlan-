import { cn, formatCurrency } from "@/lib/utils";
import { TrendingUp, TrendingDown, ShoppingCart, Package, AlertTriangle, DollarSign } from "lucide-react";

type StatCardProps = {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: "revenue" | "orders" | "stock" | "alert" | "ticket";
  trend?: "up" | "down";
  className?: string;
};

const icons = {
  revenue: DollarSign,
  orders: ShoppingCart,
  stock: Package,
  alert: AlertTriangle,
  ticket: TrendingUp,
};

export function StatCard({ title, value, subtitle, icon, trend, className }: StatCardProps) {
  const Icon = icons[icon];
  const TrendIcon = trend === "up" ? TrendingUp : TrendingDown;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900/90 to-zinc-950/90 p-6",
        className
      )}
    >
      <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-amber-500/5 blur-2xl" />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-400">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</p>
          {subtitle && (
            <p className={cn("mt-1 flex items-center gap-1 text-sm", trend === "up" ? "text-emerald-400" : trend === "down" ? "text-red-400" : "text-zinc-500")}>
              {trend && <TrendIcon className="h-3.5 w-3.5" />}
              {subtitle}
            </p>
          )}
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

export function formatStatCurrency(amount: number) {
  return formatCurrency(amount);
}
