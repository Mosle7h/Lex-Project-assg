import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type { SentenceProjectUpdate } from "@/types/api";
import { toast } from "sonner";

export const useSentenceProjects = () => {
  return useQuery({
    queryKey: queryKeys.sentenceProjects,
    queryFn: () => api.sentenceProjects.list(),
  });
};

export const useSentenceProject = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.sentenceProject(projectId),
    queryFn: () => api.sentenceProjects.get(projectId),
    enabled: !!projectId,
  });
};

export const useUpdateSentenceProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SentenceProjectUpdate) =>
      api.sentenceProjects.update(data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sentenceProjects });
      if (variables.id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.sentenceProject(variables.id),
        });
      }
    },
  });
};

export const useDeleteSentenceProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => api.sentenceProjects.delete(projectId),
    onSuccess: (_, projectId) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sentenceProjects });
      queryClient.removeQueries({
        queryKey: queryKeys.sentenceProject(projectId),
      });
    },
  });
};

export const useSentenceProjectFlags = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.sentenceFlags(projectId),
    queryFn: () => api.sentenceProjects.listFlags(projectId),
    enabled: !!projectId,
  });
};

export const useSentenceProjectSentences = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.sentences(projectId),
    queryFn: () => api.sentenceProjects.listSentences(projectId),
    enabled: !!projectId,
  });
};

export const useImportSentences = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { projectId: string; file: File }) =>
      api.sentenceProjects.import(data.projectId, data.file),
    onSuccess: (_data, variables, context) => {
      // Invalidate project-level data
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentenceProject(variables.projectId),
      });
      // Invalidate sentences list for this project
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentencesMinimal(variables.projectId),
      });
      // Optionally refresh projects list
      queryClient.invalidateQueries({ queryKey: queryKeys.sentenceProjects });
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentencesWithUnmatchedLexemes(variables.projectId),
      });
      toast.success("Sentences imported successfully", {
        id: context?.toastId,
      });
    },
    onError: (error: unknown, _variables, context) => {
      const message =
        error && typeof error === "object" && "message" in error
          ? String((error as { message?: string }).message)
          : "Failed to import sentences";
      toast.error(message, {
        id: context?.toastId,
      });
    },
    onMutate: () => {
      const toastId = toast.loading("Importing sentences...");
      return { toastId };
    },
  });
};

export const useExportSentenceProject = () => {
  return useMutation({
    mutationFn: (projectId: string) => api.sentenceProjects.export(projectId),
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
