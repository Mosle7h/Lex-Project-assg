import { ProjectListingLayout, SentenceProjectCard } from "@/components/ui";
import api from "@/services/api";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/sentence-projects/")({
  component: SentenceProjectsPage,
  loader: ({ context: { queryClient } }) =>
    queryClient.ensureQueryData({
      queryKey: ["sentenceProjects"],
      queryFn: () => api.sentenceProjects.list(),
    }),
});

function SentenceProjectsPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["sentenceProjects"],
    queryFn: () => api.sentenceProjects.list(),
  });

  const projects = (data?.data || [])
    .filter((p) => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <ProjectListingLayout
      title="Sentence Projects"
      projectType="sentence"
      isLoading={isLoading}
      error={error}
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      onRetry={() => refetch()}
      isRetrying={isRefetching}
      hasProjects={projects.length > 0}
    >
      {projects.map((project) => (
        <SentenceProjectCard
          key={project.id}
          id={project.id}
          name={project.name}
          created_at={project.created_at}
          updated_at={project.updated_at}
          showActions={true}
        />
      ))}
    </ProjectListingLayout>
  );
}
