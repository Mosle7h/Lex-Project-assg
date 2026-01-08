import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type { PhraseProjectUpdate } from "@/types/api";
import { toast } from "sonner";

export const usePhraseProjects = () => {
  return useQuery({
    queryKey: queryKeys.phraseProjects,
    queryFn: () => api.phraseProjects.list(),
  });
};

export const usePhraseProject = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.phraseProject(projectId),
    queryFn: () => api.phraseProjects.get(projectId),
    enabled: !!projectId,
  });
};

export const useUpdatePhraseProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PhraseProjectUpdate) => api.phraseProjects.update(data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.phraseProjects });
      if (variables.id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.phraseProject(variables.id),
        });
      }
    },
  });
};

export const useDeletePhraseProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => api.phraseProjects.delete(projectId),
    onSuccess: (_, projectId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.phraseProjects });
      queryClient.removeQueries({
        queryKey: queryKeys.phraseProject(projectId),
      });
    },
  });
};

export const useExportPhraseProject = () => {
  return useMutation({
    mutationFn: ({ projectId }: { projectId: string }) =>
      api.phraseProjects.export(projectId),
    onMutate: () => {
      const toastId = toast.loading("Exporting phrase project...");
      return { toastId };
    },
    onSuccess: (_data, _vars, context) => {
      toast.success("Phrase project exported successfully", {
        id: context?.toastId,
      });
    },
    onError: (_err, _vars, context) => {
      toast.error("Failed to export phrase project", { id: context?.toastId });
    },
  });
};

export const useBulkUpdatePhrasesJson = () => {
  const queryClient = useQueryClient();
  return useMutation({
    onMutate: () => {
      const toastId = toast.loading("Updating phrase project...");
      return { toastId };
    },
    mutationFn: (data: { projectId: string; file: File }) =>
      api.phraseProjects.bulkUpdateJson(data.projectId, data.file),
    onSuccess: (_data, variables, context) => {
      // Invalidate phrase project
      queryClient.invalidateQueries({
        queryKey: queryKeys.phraseProject(variables.projectId),
      });

      // Invalidate phrases list (global list key)
      queryClient.invalidateQueries({
        queryKey: queryKeys.languagePhrases(variables.projectId),
      });

      // Remove phrase details caches to avoid stale data
      queryClient.removeQueries({
        queryKey: ["languagePhrase"],
      });

      toast.success("Phrase project updated successfully", {
        id: context?.toastId,
      });
    },
    onError: (error, _vars, context) => {
      toast.error(error?.message ?? "Failed to update phrase project", {
        id: context?.toastId,
      });
    },
  });
};
