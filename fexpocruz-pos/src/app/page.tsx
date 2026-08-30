"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { ChefHat, Lock, Mail, Sparkles } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Error al iniciar sesión");
        return;
      }

      if (data.user.role === "ADMIN") {
        router.push("/admin");
      } else {
        router.push("/pos");
      }
    } catch {
      setError("Error de conexión");
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (role: "admin" | "caja") => {
    if (role === "admin") {
      setEmail("admin@nachos.com");
      setPassword("admin123");
    } else {
      setEmail("caja@nachos.com");
      setPassword("caja123");
    }
  };

  return (
    <div className="gradient-mesh flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md animate-slide-up">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400 to-orange-600 shadow-2xl shadow-amber-500/30">
            <ChefHat className="h-10 w-10 text-zinc-900" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Nachos <span className="text-amber-400">POS</span>
          </h1>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-zinc-400">
            <Sparkles className="h-4 w-4 text-amber-400" />
            Fexpocruz 2026
          </p>
        </div>

        <div className="glass rounded-3xl p-8">
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900/80 py-3 pl-11 pr-4 text-white placeholder-zinc-500 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                  placeholder="tu@email.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900/80 py-3 pl-11 pr-4 text-white placeholder-zinc-500 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? "Ingresando..." : "Iniciar Sesión"}
            </Button>
          </form>

          <div className="mt-6 border-t border-zinc-800 pt-6">
            <p className="mb-3 text-center text-xs text-zinc-500">Acceso rápido demo</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => quickLogin("admin")}
                className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-xs text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-400"
              >
                👑 Admin
              </button>
              <button
                type="button"
                onClick={() => quickLogin("caja")}
                className="rounded-xl border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-xs text-zinc-300 transition hover:border-amber-500/50 hover:text-amber-400"
              >
                🧾 Cajero
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
