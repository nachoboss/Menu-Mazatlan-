"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import { StatCard, formatStatCurrency } from "@/components/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  LogOut,
  Monitor,
  RefreshCw,
  AlertTriangle,
  Wifi,
} from "lucide-react";

type DashboardData = {
  stats: {
    todayRevenue: number;
    todayOrderCount: number;
    avgTicket: number;
    totalProducts: number;
    totalStock: number;
    lowStockCount: number;
  };
  topProducts: Array<{ name: string; emoji: string; qty: number; revenue: number }>;
  salesByDay: Array<{ date: string; revenue: number; orders: number }>;
  paymentBreakdown: Record<string, number>;
  recentOrders: Array<{
    id: string;
    orderNumber: number;
    total: number;
    paymentMethod: string;
    createdAt: string;
    user: { name: string } | null;
    items: Array<{ quantity: number; product: { name: string; emoji: string } }>;
  }>;
  lowStockProducts: Array<{
    id: string;
    name: string;
    emoji: string;
    stock: number;
    minStock: number;
    category: { name: string };
  }>;
};

const PAYMENT_COLORS: Record<string, string> = {
  EFECTIVO: "#f59e0b",
  QR: "#3b82f6",
  TARJETA: "#8b5cf6",
};

const PAYMENT_LABELS: Record<string, string> = {
  EFECTIVO: "Efectivo",
  QR: "QR",
  TARJETA: "Tarjeta",
};

export default function AdminDashboard() {
  const { user, loading, logout } = useAuth("ADMIN");
  const [data, setData] = useState<DashboardData | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [live, setLive] = useState(true);

  const loadDashboard = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useRealtime((event) => {
    if (event.type === "sale" || event.type === "inventory") {
      loadDashboard();
      setLive(true);
      setTimeout(() => setLive(false), 2000);
    }
  });

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
      </div>
    );
  }

  const paymentData = Object.entries(data.paymentBreakdown).map(([name, value]) => ({
    name: PAYMENT_LABELS[name] ?? name,
    value,
    color: PAYMENT_COLORS[name] ?? "#71717a",
  }));

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Sidebar + Content Layout */}
      <div className="flex">
        {/* Sidebar */}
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
              { href: "/admin", icon: LayoutDashboard, label: "Dashboard", active: true },
              { href: "/admin/inventario", icon: Package, label: "Inventario" },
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

        {/* Main Content */}
        <main className="ml-64 flex-1 p-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Dashboard</h2>
              <p className="text-zinc-400">Fexpocruz 2026 — Resumen en tiempo real</p>
            </div>
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition",
                  live
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-zinc-800 text-zinc-500"
                )}
              >
                <Wifi className={cn("h-3.5 w-3.5", live && "animate-pulse")} />
                {live ? "En vivo" : "Conectado"}
              </div>
              <button
                onClick={loadDashboard}
                disabled={refreshing}
                className="flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2 text-sm text-zinc-300 transition hover:border-amber-500/50"
              >
                <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
                Actualizar
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Ventas Hoy"
              value={formatStatCurrency(data.stats.todayRevenue)}
              subtitle={`${data.stats.todayOrderCount} órdenes`}
              icon="revenue"
              trend="up"
            />
            <StatCard
              title="Ticket Promedio"
              value={formatStatCurrency(data.stats.avgTicket)}
              subtitle="Por orden"
              icon="ticket"
            />
            <StatCard
              title="Productos Activos"
              value={data.stats.totalProducts}
              subtitle={`${data.stats.totalStock} unidades en stock`}
              icon="stock"
            />
            <StatCard
              title="Stock Bajo"
              value={data.stats.lowStockCount}
              subtitle="Requieren reposición"
              icon="alert"
              trend={data.stats.lowStockCount > 0 ? "down" : undefined}
            />
          </div>

          {/* Charts Row */}
          <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2" glow>
              <CardHeader>
                <CardTitle>Ventas — Últimos 7 días</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data.salesByDay}>
                    <XAxis dataKey="date" stroke="#71717a" fontSize={12} />
                    <YAxis stroke="#71717a" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: "#18181b",
                        border: "1px solid #3f3f46",
                        borderRadius: "12px",
                      }}
                      formatter={(value) => [formatCurrency(Number(value)), "Ingresos"]}
                    />
                    <Bar dataKey="revenue" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card glow>
              <CardHeader>
                <CardTitle>Métodos de Pago</CardTitle>
              </CardHeader>
              <CardContent>
                {paymentData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={paymentData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={75}
                          dataKey="value"
                          stroke="none"
                        >
                          {paymentData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            background: "#18181b",
                            border: "1px solid #3f3f46",
                            borderRadius: "12px",
                          }}
                          formatter={(value) => formatCurrency(Number(value))}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="mt-2 space-y-2">
                      {paymentData.map((p) => (
                        <div key={p.name} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full" style={{ background: p.color }} />
                            <span className="text-zinc-400">{p.name}</span>
                          </div>
                          <span className="font-medium">{formatCurrency(p.value)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="py-12 text-center text-sm text-zinc-500">Sin ventas hoy</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Bottom Row */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Top Products */}
            <Card glow>
              <CardHeader>
                <CardTitle>Top Productos Hoy</CardTitle>
              </CardHeader>
              <CardContent>
                {data.topProducts.length > 0 ? (
                  <div className="space-y-3">
                    {data.topProducts.map((p, i) => (
                      <div key={p.name} className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-sm font-bold text-amber-400">
                          {i + 1}
                        </span>
                        <span className="text-xl">{p.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-sm font-medium">{p.name}</p>
                          <p className="text-xs text-zinc-500">{p.qty} vendidos</p>
                        </div>
                        <span className="text-sm font-semibold text-amber-400">
                          {formatCurrency(p.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-8 text-center text-sm text-zinc-500">Sin ventas hoy</p>
                )}
              </CardContent>
            </Card>

            {/* Recent Orders */}
            <Card glow>
              <CardHeader>
                <CardTitle>Últimas Ventas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.recentOrders.slice(0, 6).map((order) => (
                    <div
                      key={order.id}
                      className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">#{order.orderNumber}</p>
                        <p className="text-xs text-zinc-500">
                          {formatDate(order.createdAt)} · {order.user?.name ?? "—"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-amber-400">
                          {formatCurrency(order.total)}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Low Stock Alerts */}
            <Card glow>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-400" />
                  Alertas de Stock
                </CardTitle>
              </CardHeader>
              <CardContent>
                {data.lowStockProducts.length > 0 ? (
                  <div className="space-y-3">
                    {data.lowStockProducts.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-3"
                      >
                        <span className="text-2xl">{p.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-sm font-medium">{p.name}</p>
                          <p className="text-xs text-zinc-500">{p.category.name}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-red-400">{p.stock}</p>
                          <p className="text-xs text-zinc-500">mín: {p.minStock}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-8 text-center text-sm text-emerald-400">
                    ✅ Todo el stock está OK
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
