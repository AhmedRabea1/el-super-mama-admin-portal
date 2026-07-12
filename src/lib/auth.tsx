import React, { createContext, useContext, useEffect, useState } from "react";
import { useAdminGetMe, getAdminGetMeQueryKey } from "@/api-client";
import { useLocation } from "wouter";

interface AuthContextType {
  token: string | null;
  setToken: (token: string | null) => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | null>(localStorage.getItem("admin_token"));
  const [, setLocation] = useLocation();

  const setToken = (newToken: string | null) => {
    if (newToken) {
      localStorage.setItem("admin_token", newToken);
    } else {
      localStorage.removeItem("admin_token");
    }
    setTokenState(newToken);
  };

  const logout = () => {
    setToken(null);
    setLocation("/login");
  };

  // Patch window.fetch to inject Authorization header
  useEffect(() => {
    const originalFetch = window.fetch;
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const currentToken = localStorage.getItem("admin_token");
      if (currentToken) {
        const headers = new Headers(init?.headers);
        headers.set("Authorization", `Bearer ${currentToken}`);
        init = { ...init, headers };
      }
      const response = await originalFetch(input, init);
      if (response.status === 401) {
        setTokenState(null);
        localStorage.removeItem("admin_token");
        // Don't use setLocation here directly to avoid hook issues, 
        // rely on the component using the hook to redirect or do a soft reload
        window.location.href = "/admin/login";
      }
      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  const { data: user, isLoading, isError } = useAdminGetMe({
    query: {
      queryKey: getAdminGetMeQueryKey(),
      enabled: !!token,
      retry: false
    }
  });

  useEffect(() => {
    if (isError) {
      logout();
    }
  }, [isError]);

  return (
    <AuthContext.Provider
      value={{
        token,
        setToken,
        isAuthenticated: !!user,
        isLoading,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
