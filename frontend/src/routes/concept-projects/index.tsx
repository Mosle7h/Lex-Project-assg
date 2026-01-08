import { ConceptProjectCard, ProjectListingLayout } from "@/components/ui";
import api from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/concept-projects/")({
  component: ConceptProjectsPage,
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData({
      queryKey: ["conceptProjects"],
      queryFn: () => api.conceptProjects.list(),
    }),
});

function ConceptProjectsPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const {
    data: projectsResult,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["conceptProjects"],
    queryFn: () => api.conceptProjects.list(),
  });

  const projects = projectsResult?.data || [];

  const filteredProjects = projects
    .filter((project) =>
      project.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <ProjectListingLayout
        title="Concept Projects"
        projectType="concept"
        isLoading={isLoading}
        error={error}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onRetry={() => refetch()}
        isRetrying={isRefetching}
        hasProjects={filteredProjects.length > 0}
      >
        {filteredProjects.map((project) => (
          <ConceptProjectCard
            key={project.id}
            id={project.id}
            name={project.name}
            system_prompt={project.system_prompt}
            created_at={project.created_at}
            updated_at={project.updated_at}
            showActions={true}
          />
        ))}
      </ProjectListingLayout>
    </>
  );
}
