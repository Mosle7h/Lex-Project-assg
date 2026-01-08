import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type { PhraseFlagCreate, PhraseFlagUpdate } from "@/types/api";

export const usePhraseFlags = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.phraseFlags(projectId),
    queryFn: () => api.phraseFlags.list(projectId),
    enabled: !!projectId,
  });
};

export const useCreatePhraseFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: PhraseFlagCreate) => api.phraseFlags.create(data),
    onSuccess: (data) => {
      const newFlag = data.data; // ApiResponse<PhraseFlagRead>
      if (newFlag.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.phraseFlags(newFlag.project_id),
        });
      }
    },
  });
};

export const useUpdatePhraseFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: PhraseFlagUpdate) => api.phraseFlags.update(data),
    onSuccess: (data) => {
      const updatedFlag = data.data; // ApiResponse<PhraseFlagRead>
      if (updatedFlag.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.phraseFlags(updatedFlag.project_id),
        });
      }
    },
  });
};

export const useDeletePhraseFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ flagId }: { flagId: string; projectId: string }) =>
      api.phraseFlags.delete(flagId),
    onSuccess: (_, { projectId }) => {
      if (projectId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.phraseFlags(projectId),
        });
        // Invalidate phrases for that project if needed
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrases(projectId),
        });
      }
    },
  });
};
