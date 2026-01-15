import { ProjectListingLayout } from "@/components/ui";
import { LexiconProjectCard } from "@/components/ui/LexiconProjectCard";
import { lexiconProjects } from "../../services/lexiconProjects";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/lexicon-projects/")({
  component: LexiconProjectsPage,
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData({
      queryKey: ["lexiconProjects"],
      queryFn: () => lexiconProjects.list(),
    }),
});

function LexiconProjectsPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const {
    data: projectsResult,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["lexiconProjects"],
    queryFn: () => lexiconProjects.list(),
  });

  // backend returns { data: [...] }
  const projects = (projectsResult as any)?.data || [];

  const filteredProjects = projects
    .filter((project: any) =>
      (project.name ?? "").toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a: any, b: any) => (a.name ?? "").localeCompare(b.name ?? ""));

  return (
    <ProjectListingLayout
      title="Lexicon Projects"
      projectType="lexicon"
      isLoading={isLoading}
      error={error}
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      onRetry={() => refetch()}
      isRetrying={isRefetching}
      hasProjects={filteredProjects.length > 0}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filteredProjects.map((project: any) => (
          <Link
            key={project.id}
            to="/lexicon-projects/$projectId"
            params={{ projectId: project.id }}
            className="block"
          >
            <LexiconProjectCard
              id={project.id}
              name={project.name}
              created_at={project.created_at}
              updated_at={project.updated_at}
            />
          </Link>
        ))}
      </div>
    </ProjectListingLayout>
  );
}
