import {
  CatchBoundary,
  createRootRouteWithContext,
  ErrorComponent,
  Outlet,
  redirect,
} from "@tanstack/react-router";
// import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

// import Header from "@/components/Header";

// import TanstackQueryLayout from "@/integrations/tanstack-query/layout";
import { LoadingScreen } from "@/components/Library/LoadingScreen";
import { LoginForm } from "@/components/login-form";
import { isAuthenticatedQuery } from "@/hooks/auth";
import { AuthenticationError } from "@/services/api_client";
import type { QueryClient } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";

interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
  errorComponent: ({ error }) => {
    // If authentication failed anywhere during render/loader, route to login
    if (error instanceof AuthenticationError) {
      if (typeof window !== "undefined") {
        window.location.replace("/");
      }
      return null;
    }
    return (
      <div className="min-h-screen bg-red-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-700 mb-4">
            Something went wrong
          </h1>
          <ErrorComponent error={error} />
        </div>
      </div>
    );
  },
  notFoundComponent: () => (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Page Not Found
        </h1>
        <p className="text-gray-600 mb-4">
          The page you're looking for doesn't exist.
        </p>
        <a href="/" className="text-blue-600 hover:text-blue-700 font-medium">
          Go back home
        </a>
      </div>
    </div>
  ),
  beforeLoad: async ({ context, location }) => {
    if (location.pathname !== "/") {
      try {
        const isAuthenticated = await context.queryClient.ensureQueryData(
          isAuthenticatedQuery()
        );
        if (!isAuthenticated) {
          throw redirect({ to: "/" });
        }
      } catch (error) {
        if (error instanceof AuthenticationError) {
          // Authentication failed - redirect to login
          throw redirect({ to: "/", replace: true });
        }
      }
    }
  },
});

function RootComponent() {
  const { data: isAuthenticated, isPending: isPendingAuth } = useQuery(
    isAuthenticatedQuery()
  );
  if (isPendingAuth) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-sm">
          <LoginForm />
        </div>
      </div>
    );
  }
  return (
    <CatchBoundary
      getResetKey={() => "reset"}
      onCatch={(error) => {
        console.error("Router boundary caught error:", error);
        if (error instanceof AuthenticationError) {
          if (typeof window !== "undefined") {
            window.location.replace("/");
          }
        }
      }}
      errorComponent={({ error, reset }) =>
        error instanceof AuthenticationError ? (
          (typeof window !== "undefined" && window.location.replace("/"), null)
        ) : (
          <div className="min-h-screen bg-red-50 flex items-center justify-center">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-red-700 mb-4">
                Application Error
              </h1>
              <p className="text-red-600 mb-4">
                {error.message || "An unexpected error occurred"}
              </p>
              <button
                onClick={reset}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md"
              >
                Try Again
              </button>
            </div>
          </div>
        )
      }
    >
      <Outlet />
      {/* {import.meta.env.DEV && <TanStackRouterDevtools />} */}
    </CatchBoundary>
  );
}
