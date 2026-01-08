import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { layoutPatterns, designTokens } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { useLogoutMutation } from "@/hooks/auth";

export const Route = createFileRoute("/")({
  component: IndexPage,
});

const LogoutButton = () => {
  const { mutate: logout } = useLogoutMutation();
  return (
    <div className="absolute top-4 right-4">
      <Button variant="outline" onClick={() => logout()}>
        Logout
      </Button>
    </div>
  );
};

function IndexPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <LogoutButton />
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1
            className={cn("mb-2", "text-3xl font-bold text-gray-900")}
            style={designTokens.typography.display1}
          >
            Aralects Annotation Platform
          </h1>
          <p className="text-gray-600" style={designTokens.typography.body}>
            Choose a project type to get started
          </p>
        </div>

        <div className={layoutPatterns.stack.md}>
          <Link to="/docs/import">
            <Button
              variant="ghost"
              size="lg"
              className="w-full text-blue-600 hover:text-blue-800 hover:bg-blue-50"
            >
              📚 Import Documentation
            </Button>
          </Link>

          <Link to="/concept-projects">
            <Button
              // asChild
              variant="default"
              size="lg"
              className="w-full"
            >
              View Concept Projects
            </Button>
          </Link>

          <Link to="/phrase-projects">
            <Button
              // asChild
              variant="default"
              size="lg"
              className="w-full"
            >
              View Phrase Projects
            </Button>
          </Link>
          <Link to="/function-projects">
            <Button
              // asChild
              variant="outline"
              size="lg"
              className="w-full"
            >
              View Function Projects
            </Button>
          </Link>
          <Link to="/sentence-projects">
            <Button
              // asChild
              variant="outline"
              size="lg"
              className="w-full"
            >
              View Sentence Projects
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
