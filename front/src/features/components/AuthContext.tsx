"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { queryKeys } from "../utils/queryKeys";
import api from "../lib/api";
import { User } from "../types";
import { useUserStore } from "../store/userStore";

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const EXACT_PUBLIC_PATHS = new Set([
  "/login",
  "/signup",
  "/auth/callback",
  "/about",
  "/about-us",
  "/feed",
]);

function isPublicRoute(pathname: string): boolean {
  if (EXACT_PUBLIC_PATHS.has(pathname)) {
    return true;
  }

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return false;
  // console.log(segments);

  const [first] = segments;
  // console.log(first);

  if (first === "feed" || first === "about-us") {
    return true;
  }

  // Public user profile: /users/[idOrUsername]
  if (first === "users" && segments.length >= 2) {
    return true;
  }

  // Public post page (with or without SEO slug): /post/[id] or /post/[id]/[slug]
  if (first === "post" && segments.length >= 2) {
    return true;
  }

  return false;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const setUser = useUserStore((s) => s.setUser);
  const setLoading = useUserStore((s) => s.setLoading);

  const {
    data: user,
    isLoading,
    error,
  } = useQuery<User | null>({
    queryKey: queryKeys.user.current(),
    queryFn: async () => {
      try {
        const res = await api.get<User>("/users/me");
        return res.data ?? null;
      } catch {
        // Treat unauthenticated/failed session check cleanly as logged-out user
        return null;
      }
    },
    staleTime: 1000 * 60 * 10,
    retry: false,
  });

  const resolvedUser = user ?? null;

  // Keep Zustand store in sync with React Query auth state
  useEffect(() => {
    setLoading(isLoading);
    if (!isLoading) {
      setUser(resolvedUser);
    }
  }, [isLoading, resolvedUser, setUser, setLoading]);

  useEffect(() => {
    if (error) {
      setUser(null);
      setLoading(false);
    }
  }, [error, setUser, setLoading]);

  // Re-fetch current user when auth state changes
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleAuthChange = () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.current() });
    };

    window.addEventListener("token-changed", handleAuthChange);
    return () => window.removeEventListener("token-changed", handleAuthChange);
  }, [queryClient]);

  const publicPath = useMemo(() => isPublicRoute(pathname), [pathname]);

  // Redirect unauthenticated visitors only on non-public routes
  useEffect(() => {
    if (!isLoading && !resolvedUser && !publicPath) {
      router.replace("/login");
    }
  }, [isLoading, resolvedUser, publicPath, router]);

  // console.log(publicPath, "Asdasdawer");
  return (
    <AuthContext.Provider value={{ user: resolvedUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useCurrentUser() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useCurrentUser must be used inside <AuthProvider>");
  }
  return ctx;
}
