import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import api from "@/services/api";
import { ProjectListingLayout, FunctionProjectCard } from "@/components/ui";

export const Route = createFileRoute("/function-projects/")({
  component: FunctionProjectsPage,
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData({
      queryKey: ["functionProjects"],
      queryFn: () => api.functionProjects.list(),
    }),
});

function FunctionProjectsPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const {
    data: projectsResult,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["functionProjects"],
    queryFn: () => api.functionProjects.list(),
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
        title="Function Projects"
        projectType="function"
        isLoading={isLoading}
        error={error}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onRetry={() => refetch()}
        isRetrying={isRefetching}
        hasProjects={filteredProjects.length > 0}
      >
        {filteredProjects.map((project) => (
          <FunctionProjectCard
            key={project.id}
            id={project.id}
            name={project.name}
            created_at={project.created_at}
            updated_at={project.updated_at}
            concept_project_id={project.concept_project_id || undefined}
            showActions={true}
          />
        ))}
      </ProjectListingLayout>
    </>
  );
}
