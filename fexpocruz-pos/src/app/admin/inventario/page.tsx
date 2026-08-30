"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { formatCurrency, cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Monitor,
  LogOut,
  Plus,
  Minus,
  AlertTriangle,
  Search,
} from "lucide-react";

type InventoryItem = {
  id: string;
  name: string;
  emoji: string;
  price: number;
  stock: number;
  minStock: number;
  unit: string;
  active: boolean;
  category: { name: string; color: string };
};

export default function InventarioPage() {
  const { user, loading, logout } = useAuth("ADMIN");
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [adjusting, setAdjusting] = useState<string | null>(null);
  const [adjustQty, setAdjustQty] = useState(10);

  const loadInventory = useCallback(async () => {
    const res = await fetch("/api/inventory");
    if (res.ok) {
      const data = await res.json();
      setInventory(data.inventory ?? []);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  useRealtime((event) => {
    if (event.type === "inventory" || event.type === "sale") {
      loadInventory();
    }
  });

  const handleAdjust = async (productId: string, quantity: number) => {
    const res = await fetch("/api/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity, note: "Reposición manual" }),
    });
    if (res.ok) {
      setAdjusting(null);
      loadInventory();
    }
  };

  const filtered = inventory.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  const lowStockCount = inventory.filter((i) => i.stock <= i.minStock).length;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="flex">
        <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-zinc-800 bg-zinc-900/80 backdrop-blur-sm">
          <div className="border-b border-zinc-800 p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-lg">
                🧀
              </div>
              <div>
                <h1 className="font-bold">Nachos POS</h1>
                <p className="text-xs text-zinc-400">Admin Panel</p>
              </div>
            </div>
          </div>
          <nav className="flex-1 space-y-1 p-4">
            {[
              { href: "/admin", icon: LayoutDashboard, label: "Dashboard" },
              { href: "/admin/inventario", icon: Package, label: "Inventario", active: true },
              { href: "/admin/ventas", icon: ShoppingBag, label: "Ventas" },
              { href: "/pos", icon: Monitor, label: "Punto de Venta" },
            ].map(({ href, icon: Icon, label, active }) => (
              <a
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition",
                  active
                    ? "bg-amber-500/10 text-amber-400"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </a>
            ))}
          </nav>
          <div className="border-t border-zinc-800 p-4">
            <p className="mb-2 truncate text-sm text-zinc-400">{user?.name}</p>
            <button
              onClick={logout}
              className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-sm text-zinc-400 transition hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </button>
          </div>
        </aside>

        <main className="ml-64 flex-1 p-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Inventario</h2>
              <p className="text-zinc-400">
                {inventory.length} productos ·{" "}
                {lowStockCount > 0 ? (
                  <span className="text-red-400">{lowStockCount} con stock bajo</span>
                ) : (
                  <span className="text-emerald-400">Stock saludable</span>
                )}
              </p>
            </div>
          </div>

          <div className="relative mb-6 max-w-md">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Buscar producto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-3 pl-11 pr-4 text-sm outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => {
              const isLow = item.stock <= item.minStock;
              const stockPercent = Math.min(100, (item.stock / (item.minStock * 3)) * 100);

              return (
                <Card key={item.id} className={cn(isLow && "border-red-500/30")}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <span className="text-4xl">{item.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-semibold">{item.name}</h3>
                          {isLow && <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />}
                        </div>
                        <p className="text-xs text-zinc-500">{item.category.name}</p>
                        <p className="mt-1 text-sm text-amber-400">{formatCurrency(item.price)}</p>

                        <div className="mt-4">
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="text-zinc-400">Stock: {item.stock} {item.unit}</span>
                            <span className="text-zinc-500">Mín: {item.minStock}</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                isLow ? "bg-red-500" : stockPercent > 50 ? "bg-emerald-500" : "bg-amber-500"
                              )}
                              style={{ width: `${stockPercent}%` }}
                            />
                          </div>
                        </div>

                        {adjusting === item.id ? (
                          <div className="mt-4 flex items-center gap-2">
                            <button
                              onClick={() => setAdjustQty(Math.max(1, adjustQty - 5))}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800"
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <input
                              type="number"
                              value={adjustQty}
                              onChange={(e) => setAdjustQty(Number(e.target.value))}
                              className="w-16 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-center text-sm"
                            />
                            <button
                              onClick={() => setAdjustQty(adjustQty + 5)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                            <Button
                              size="sm"
                              onClick={() => handleAdjust(item.id, adjustQty)}
                            >
                              +{adjustQty}
                            </Button>
                            <button
                              onClick={() => setAdjusting(null)}
                              className="text-xs text-zinc-500 hover:text-white"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="mt-4 w-full"
                            onClick={() => {
                              setAdjusting(item.id);
                              setAdjustQty(10);
                            }}
                          >
                            <Plus className="h-4 w-4" />
                            Reponer Stock
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </main>
      </div>
    </div>
  );
}
