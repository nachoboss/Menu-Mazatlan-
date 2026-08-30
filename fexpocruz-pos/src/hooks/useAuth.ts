"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export type User = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "CASHIER";
};

export function useAuth(requiredRole?: "ADMIN" | "CASHIER") {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((data) => {
        if (!data.user) {
          router.push("/");
          return;
        }
        if (requiredRole === "ADMIN" && data.user.role !== "ADMIN") {
          router.push("/pos");
          return;
        }
        setUser(data.user);
      })
      .finally(() => setLoading(false));
  }, [router, requiredRole]);

  const logout = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    router.push("/");
  };

  return { user, loading, logout };
}
