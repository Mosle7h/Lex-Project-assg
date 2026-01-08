import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type { ConceptFlagCreate, ConceptFlagUpdate } from "@/types/api";

export const useConceptFlags = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.conceptFlags(projectId),
    queryFn: () => api.conceptFlags.list(projectId),
    enabled: !!projectId,
  });
};

export const useCreateConceptFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ConceptFlagCreate) => {
      return api.conceptFlags.create(data);
    },
    onSuccess: (data) => {
      // data is ApiResponse<ConceptFlagRead>
      const newFlag = data.data;

      // Invalidate the concept flags list for the project
      if (newFlag.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.conceptFlags(newFlag.project_id),
        });
      }
    },
  });
};

export const useUpdateConceptFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: ConceptFlagUpdate) => {
      return api.conceptFlags.update(data);
    },
    onSuccess: (data) => {
      // data is ApiResponse<ConceptFlagRead>
      const updatedFlag = data.data;

      // Invalidate the concept flags list for the project
      if (updatedFlag.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.conceptFlags(updatedFlag.project_id),
        });
      }
    },
  });
};

export const useDeleteConceptFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ flagId }: { flagId: string; projectId: string }) => {
      return api.conceptFlags.delete(flagId);
    },
    onSuccess: (_, { projectId }) => {
      if (projectId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.conceptFlags(projectId),
        });
        // Also invalidate the concepts list for the project to refresh unflagged concepts
        queryClient.invalidateQueries({
          queryKey: queryKeys.learningConcepts(projectId),
        });
      }
    },
  });
};

