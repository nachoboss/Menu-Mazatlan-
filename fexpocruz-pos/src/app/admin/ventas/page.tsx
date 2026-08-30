"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import { Card, CardContent } from "@/components/ui/Card";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Monitor,
  LogOut,
  Search,
  Receipt,
} from "lucide-react";

type Order = {
  id: string;
  orderNumber: number;
  total: number;
  subtotal: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  user: { name: string } | null;
  items: Array<{
    quantity: number;
    unitPrice: number;
    subtotal: number;
    product: { name: string; emoji: string };
  }>;
};

const PAYMENT_LABELS: Record<string, string> = {
  EFECTIVO: "Efectivo",
  QR: "QR",
  TARJETA: "Tarjeta",
};

export default function VentasPage() {
  const { user, loading, logout } = useAuth("ADMIN");
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");

  const loadOrders = useCallback(async () => {
    const res = await fetch("/api/orders");
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders ?? []);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useRealtime((event) => {
    if (event.type === "sale") {
      loadOrders();
    }
  });

  const filtered = orders.filter(
    (o) =>
      String(o.orderNumber).includes(search) ||
      o.user?.name.toLowerCase().includes(search.toLowerCase())
  );

  const totalRevenue = filtered.reduce((sum, o) => sum + o.total, 0);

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
              { href: "/admin/inventario", icon: Package, label: "Inventario" },
              { href: "/admin/ventas", icon: ShoppingBag, label: "Ventas", active: true },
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
              <h2 className="text-2xl font-bold">Historial de Ventas</h2>
              <p className="text-zinc-400">
                {filtered.length} órdenes · Total: {formatCurrency(totalRevenue)}
              </p>
            </div>
          </div>

          <div className="relative mb-6 max-w-md">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Buscar por # orden o cajero..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-3 pl-11 pr-4 text-sm outline-none focus:border-amber-500"
            />
          </div>

          <div className="space-y-4">
            {filtered.map((order) => (
              <Card key={order.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10">
                        <Receipt className="h-6 w-6 text-amber-400" />
                      </div>
                      <div>
                        <h3 className="font-semibold">Orden #{order.orderNumber}</h3>
                        <p className="text-sm text-zinc-400">
                          {formatDate(order.createdAt)} · {order.user?.name ?? "—"} ·{" "}
                          {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-amber-400">
                        {formatCurrency(order.total)}
                      </p>
                      <span className="inline-block rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                        {order.status}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-zinc-800 pt-4">
                    <div className="space-y-2">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <span>{item.product.emoji}</span>
                            <span>
                              {item.quantity}x {item.product.name}
                            </span>
                          </div>
                          <span className="text-zinc-400">{formatCurrency(item.subtotal)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
