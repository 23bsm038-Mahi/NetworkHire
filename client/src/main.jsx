import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router-dom";
import { store } from "./redux/store";
import { router } from "./router";
import { SessionGate } from "./components/SessionGate";
import * as Sentry from "@sentry/react";
import "./styles.css";

if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    tracesSampleRate: import.meta.env.PROD ? 0.1 : 1
  });
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30000, retry: 1 } }
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <SessionGate>
        <QueryClientProvider client={queryClient}>
          <Sentry.ErrorBoundary fallback={<main className="p-8"><h1 className="text-2xl font-black">Workspace unavailable</h1><p className="mt-2 text-slate-500">The error was captured. Refresh and try again.</p></main>}>
            <RouterProvider router={router} />
          </Sentry.ErrorBoundary>
        </QueryClientProvider>
      </SessionGate>
    </Provider>
  </React.StrictMode>
);
