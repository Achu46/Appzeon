"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { clearAuth, getDashboardRoute, getStoredUser, getToken, setStoredUser } from "@/lib/auth";
import { PageShellSkeleton } from "./ui";

export default function ProtectedRoute({ allowedRoles, children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  const allowedRolesKey = allowedRoles ? allowedRoles.join(",") : "";

  useEffect(() => {
    let active = true;
    const rolesList = allowedRolesKey ? allowedRolesKey.split(",") : null;

    const token = getToken();
    if (!token) {
      clearAuth();
      router.replace("/login");
      return;
    }

    const cached = getStoredUser();
    if (cached) {
      if (rolesList && !rolesList.includes(cached.role)) {
        router.replace(getDashboardRoute(cached.role));
        return;
      }
      setUser(cached);
      setChecking(false);
    }

    async function verifyInBackground() {
      try {
        const res = await api.get("/api/auth/me");
        const freshUser = res.data;
        setStoredUser(freshUser);
        if (rolesList && !rolesList.includes(freshUser.role)) {
          router.replace(getDashboardRoute(freshUser.role));
          return;
        }
        if (active) {
          setUser((prev) =>
            prev &&
            prev.id === freshUser.id &&
            prev.name === freshUser.name &&
            prev.role === freshUser.role &&
            prev.is_active === freshUser.is_active
              ? prev
              : freshUser
          );
          setChecking(false);
        }
      } catch {
        clearAuth();
        router.replace("/login");
      }
    }

    verifyInBackground();
    return () => {
      active = false;
    };
  }, [allowedRolesKey, router]);

  if (checking || !user) {
    return <PageShellSkeleton />;
  }

  return typeof children === "function" ? children(user) : children;
}
