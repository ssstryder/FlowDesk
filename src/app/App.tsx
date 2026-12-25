import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RouterProvider } from "react-router/dom";
import { ConfirmHost } from "@/components/dialogs/ConfirmHost";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import { ErrorState, LoadingState } from "@/components/feedback/states";
import { Toaster } from "@/components/feedback/Toaster";
import { useBootstrap } from "@/hooks/queries";
import { useAppearance } from "@/hooks/useAppearance";
import type { AppRouter } from "./router";

const createClient = () =>
  // Everything is local and pushed through events, so there is no polling, retry or focus refetch.
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, staleTime: 5_000, networkMode: "always" },
      mutations: { networkMode: "always" },
    },
  });

export function App({ router }: { router: AppRouter }) {
  const [client] = useState(createClient);
  return (
    <QueryClientProvider client={client}>
      <ErrorBoundary>
        <Root router={router} />
      </ErrorBoundary>
    </QueryClientProvider>
  );
}

function Root({ router }: { router: AppRouter }) {
  const { t } = useTranslation();
  const boot = useBootstrap();
  const motion = useAppearance(boot.data);
  if (!boot.data) {
    return (
      <div data-tauri-drag-region className="app-content flex h-full flex-col items-center justify-center">
        {boot.error ? (
          <>
            <h1 className="text-xl font-semibold">{t("app.startFailed")}</h1>
            <ErrorState error={boot.error} onRetry={() => void boot.refetch()} />
          </>
        ) : (
          <LoadingState />
        )}
      </div>
    );
  }
  return (
    <MotionConfig reducedMotion={motion ? "never" : "always"}>
      <RouterProvider router={router} />
      <ConfirmHost />
      <Toaster />
    </MotionConfig>
  );
}
