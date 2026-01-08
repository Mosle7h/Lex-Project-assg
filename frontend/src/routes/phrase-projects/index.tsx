import { PhraseProjectCard, ProjectListingLayout } from "@/components/ui";
import api from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/phrase-projects/")({
  component: PhraseProjectsPage,
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData({
      queryKey: ["phraseProjects"],
      queryFn: () => api.phraseProjects.list(),
    }),
});

function PhraseProjectsPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const {
    data: projectsResult,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["phraseProjects"],
    queryFn: () => api.phraseProjects.list(),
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
        title="Phrase Projects"
        projectType="phrase"
        isLoading={isLoading}
        error={error}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onRetry={() => refetch()}
        isRetrying={isRefetching}
        hasProjects={filteredProjects.length > 0}
      >
        {filteredProjects.map((project) => (
          <PhraseProjectCard
            key={project.id}
            id={project.id}
            name={project.name}
            created_at={project.created_at}
            updated_at={project.updated_at}
            showActions={true}
          />
        ))}
      </ProjectListingLayout>
    </>
  );
}
