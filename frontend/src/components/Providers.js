"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Toaster } from "react-hot-toast";

export default function Providers({ children }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 45 * 1000,
            gcTime: 5 * 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <NextThemesProvider attribute="class" defaultTheme="system" enableSystem>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 3800,
            style: {
              background: "rgb(var(--surface))",
              color: "rgb(var(--text))",
              border: "1px solid rgb(var(--border))",
              borderRadius: "0.75rem",
              fontSize: "0.875rem",
              boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.15)",
            },
          }}
        />
      </NextThemesProvider>
    </QueryClientProvider>
  );
}
