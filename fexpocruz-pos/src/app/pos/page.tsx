"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRealtime } from "@/hooks/useRealtime";
import { Button } from "@/components/ui/Button";
import { formatCurrency, cn } from "@/lib/utils";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Banknote,
  QrCode,
  LogOut,
  CheckCircle2,
  LayoutDashboard,
  Search,
} from "lucide-react";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  emoji: string;
  stock: number;
  categoryId: string;
  category: { name: string; slug: string; color: string };
};

type Category = {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  color: string;
};

type CartItem = {
  product: Product;
  quantity: number;
};

export default function POSPage() {
  const { user, loading, logout } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("EFECTIVO");
  const [processing, setProcessing] = useState(false);
  const [successOrder, setSuccessOrder] = useState<number | null>(null);

  const loadProducts = useCallback(async () => {
    const res = await fetch("/api/products");
    const data = await res.json();
    setProducts(data.products ?? []);
    setCategories(data.categories ?? []);
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useRealtime((event) => {
    if (event.type === "inventory" || event.type === "sale") {
      loadProducts();
    }
  });

  const filteredProducts = products.filter((p) => {
    const matchCategory = activeCategory === "all" || p.category.slug === activeCategory;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch && p.stock > 0;
  });

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.product.id !== productId) return i;
          const newQty = i.quantity + delta;
          if (newQty <= 0) return null;
          if (newQty > i.product.stock) return i;
          return { ...i, quantity: newQty };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const total = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const checkout = async () => {
    if (!cart.length || processing) return;
    setProcessing(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
          paymentMethod,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error ?? "Error al procesar venta");
        return;
      }

      setSuccessOrder(data.order.orderNumber);
      setCart([]);
      loadProducts();
      setTimeout(() => setSuccessOrder(null), 3000);
    } catch {
      alert("Error de conexión");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-zinc-950">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/80 px-6 py-4 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-lg">
            🧀
          </div>
          <div>
            <h1 className="text-lg font-bold">Nachos POS</h1>
            <p className="text-xs text-zinc-400">Fexpocruz · {user?.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {user?.role === "ADMIN" && (
            <a
              href="/admin"
              className="flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2 text-sm text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-400"
            >
              <LayoutDashboard className="h-4 w-4" />
              Admin
            </a>
          )}
          <button
            onClick={logout}
            className="flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2 text-sm text-zinc-400 transition hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
            Salir
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Products Panel */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Search & Categories */}
          <div className="border-b border-zinc-800 p-4">
            <div className="relative mb-4">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Buscar producto..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-3 pl-11 pr-4 text-sm outline-none focus:border-amber-500"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setActiveCategory("all")}
                className={cn(
                  "shrink-0 rounded-xl px-4 py-2 text-sm font-medium transition",
                  activeCategory === "all"
                    ? "bg-amber-500 text-zinc-900"
                    : "bg-zinc-800 text-zinc-400 hover:text-white"
                )}
              >
                Todos
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.slug)}
                  className={cn(
                    "shrink-0 rounded-xl px-4 py-2 text-sm font-medium transition",
                    activeCategory === cat.slug
                      ? "bg-amber-500 text-zinc-900"
                      : "bg-zinc-800 text-zinc-400 hover:text-white"
                  )}
                >
                  {cat.icon} {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="group relative flex flex-col items-center rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 text-center transition hover:border-amber-500/50 hover:bg-zinc-800/80 active:scale-[0.97]"
                >
                  <span className="mb-2 text-4xl transition group-hover:scale-110">{product.emoji}</span>
                  <h3 className="text-sm font-semibold leading-tight">{product.name}</h3>
                  <p className="mt-1 text-lg font-bold text-amber-400">
                    {formatCurrency(product.price)}
                  </p>
                  <span className="mt-1 text-xs text-zinc-500">Stock: {product.stock}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Cart Panel */}
        <div className="flex w-[380px] flex-col border-l border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-2 border-b border-zinc-800 p-4">
            <ShoppingCart className="h-5 w-5 text-amber-400" />
            <h2 className="font-semibold">Carrito</h2>
            <span className="ml-auto rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-medium text-amber-400">
              {itemCount} items
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {cart.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-zinc-500">
                <ShoppingCart className="mb-3 h-12 w-12 opacity-30" />
                <p className="text-sm">Carrito vacío</p>
                <p className="text-xs">Toca un producto para agregar</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/80 p-3"
                  >
                    <span className="text-2xl">{item.product.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-medium">{item.product.name}</p>
                      <p className="text-xs text-amber-400">
                        {formatCurrency(item.product.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateQty(item.product.id, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item.product.id, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment & Checkout */}
          <div className="border-t border-zinc-800 p-4">
            <div className="mb-4">
              <p className="mb-2 text-xs font-medium text-zinc-400">Método de pago</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "EFECTIVO", icon: Banknote, label: "Efectivo" },
                  { id: "QR", icon: QrCode, label: "QR" },
                  { id: "TARJETA", icon: CreditCard, label: "Tarjeta" },
                ].map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    onClick={() => setPaymentMethod(id)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl border py-2.5 text-xs transition",
                      paymentMethod === id
                        ? "border-amber-500 bg-amber-500/10 text-amber-400"
                        : "border-zinc-700 text-zinc-400 hover:border-zinc-600"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4 flex items-center justify-between">
              <span className="text-zinc-400">Total</span>
              <span className="text-2xl font-bold text-amber-400">{formatCurrency(total)}</span>
            </div>

            <Button
              size="xl"
              variant="success"
              className="w-full"
              disabled={!cart.length || processing}
              onClick={checkout}
            >
              {processing ? "Procesando..." : `Cobrar ${formatCurrency(total)}`}
            </Button>
          </div>
        </div>
      </div>

      {/* Success Toast */}
      {successOrder && (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-6 py-4 shadow-2xl backdrop-blur-sm animate-slide-up">
          <CheckCircle2 className="h-6 w-6 text-emerald-400" />
          <div>
            <p className="font-semibold text-emerald-400">¡Venta completada!</p>
            <p className="text-sm text-zinc-300">Orden #{successOrder}</p>
          </div>
        </div>
      )}
    </div>
  );
}
