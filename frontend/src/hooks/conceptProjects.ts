import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type { ConceptProjectUpdate } from "@/types/api";
import { toast } from "sonner";

export const useConceptProjects = () => {
  return useQuery({
    queryKey: queryKeys.conceptProjects,
    queryFn: () => api.conceptProjects.list(),
  });
};

export const useConceptProject = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.conceptProject(projectId),
    queryFn: () => api.conceptProjects.get(projectId),
    enabled: !!projectId,
  });
};

export const useUpdateConceptProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ConceptProjectUpdate) => {
      return api.conceptProjects.update(data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.conceptProjects });
      if (variables.id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.conceptProject(variables.id),
        });
        // invalidate function projects as they might be linked to this concept project
        queryClient.invalidateQueries({ queryKey: queryKeys.functionProjects });
      }
    },
  });
};

export const useDeleteConceptProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => api.conceptProjects.delete(projectId),
    onSuccess: (_, projectId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.conceptProjects });
      // Remove the deleted concept project from cache
      queryClient.removeQueries({
        queryKey: queryKeys.conceptProject(projectId),
      });
      // invalidate function projects as they might be linked to this concept project
      queryClient.invalidateQueries({ queryKey: queryKeys.functionProjects });
    },
  });
};

export const useExportConceptProject = () => {
  return useMutation({
    mutationFn: ({
      projectId,
      withFormatting = true,
    }: {
      projectId: string;
      withFormatting: boolean;
    }) => api.conceptProjects.export(projectId, withFormatting),
    onMutate: () => {
      const toastId = toast.loading("Exporting project...");
      return { toastId };
    },
    onSuccess: (_data, _vars, context) => {
      toast.success("Project exported successfully", { id: context?.toastId });
    },
    onError: (_err, _vars, context) => {
      toast.error("Failed to export project", { id: context?.toastId });
    },
  });
};

export const useBulkUpdateJson = () => {
  const queryClient = useQueryClient();
  return useMutation({
    onMutate: () => {
      const toastId = toast.loading("Updating concept project...");
      return { toastId };
    },
    mutationFn: (data: { projectId: string; file: File }) =>
      api.conceptProjects.bulkUpdateJson(data.projectId, data.file),
    onSuccess: (_, variables, context) => {
      // invalidate concept project
      queryClient.invalidateQueries({
        queryKey: queryKeys.conceptProject(variables.projectId),
      });

      // invalidate learning concepts
      queryClient.invalidateQueries({
        queryKey: queryKeys.learningConcepts(variables.projectId),
      });

      // remove learning concepts to avoid stale data and re-fetch them
      queryClient.removeQueries({
        queryKey: ["learningConcept"],
      });

      // remove learning concepts versions to avoid stale data and re-fetch them
      queryClient.removeQueries({
        queryKey: ["conceptVersions"],
      });

      // invalidate function projects as they might be linked to this concept project
      queryClient.invalidateQueries({ queryKey: queryKeys.functionProjects });

      toast.success("Project updated successfully", { id: context?.toastId });
    },
    onError: (error, _vars, context) => {
      toast.error(error.message, { id: context?.toastId });
    },
  });
};
