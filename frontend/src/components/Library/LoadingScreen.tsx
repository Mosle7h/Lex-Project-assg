import { Spinner } from "@/components/Library/Spinner";
import { Alert, AlertTitle } from "@/components/ui/alert";
import type { FC } from "react";

export const LoadingScreen: FC = () => (
  <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
    <div className="w-full max-w-sm">
      <Alert variant="default" className="border-none">
        <AlertTitle className="flex gap-4 items-center justify-center text-lg">
          <Spinner />
          Loading...
        </AlertTitle>
      </Alert>
    </div>
  </div>
);
