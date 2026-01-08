import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type { SentenceFlagCreate, SentenceFlagNameUpdate } from "@/types/api";

export const useSentenceFlags = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.sentenceFlags(projectId),
    queryFn: () => api.sentenceFlags.list(projectId),
    enabled: !!projectId,
  });
};

export const useCreateSentenceFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: SentenceFlagCreate) =>
      api.sentenceFlags.create(data),
    onSuccess: (resp) => {
      const newFlag = resp.data;
      if (newFlag.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.sentenceFlags(newFlag.project_id),
        });
      }
    },
  });
};

export const useUpdateSentenceFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: SentenceFlagNameUpdate) =>
      api.sentenceFlags.update(data),
    onSuccess: (resp) => {
      const updated = resp.data;
      if (updated.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.sentenceFlags(updated.project_id),
        });
      }
    },
  });
};

export const useDeleteSentenceFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ flagId }: { flagId: string; projectId: string }) =>
      api.sentenceFlags.delete(flagId),
    onSuccess: (_, { projectId }) => {
      if (projectId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.sentenceFlags(projectId),
        });
        queryClient.invalidateQueries({
          queryKey: queryKeys.sentences(projectId),
        });
      }
    },
  });
};
