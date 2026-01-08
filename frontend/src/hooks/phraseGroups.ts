import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type { PhraseGroupCreate, PhraseGroupUpdate } from "@/types/api";

export const usePhraseGroups = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.phraseGroups(projectId),
    queryFn: () => api.phraseGroups.list(projectId),
    enabled: !!projectId,
  });
};

export const useCreatePhraseGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PhraseGroupCreate) => api.phraseGroups.create(data),
    onSuccess: (resp) => {
      const newGroup = resp.data;
      if (newGroup.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.phraseGroups(newGroup.project_id),
        });
      }
    },
  });
};

export const useUpdatePhraseGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PhraseGroupUpdate) => api.phraseGroups.update(data),
    onSuccess: (resp) => {
      const updatedGroup = resp.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.phraseGroup(updatedGroup.id),
      });
      if (updatedGroup.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.phraseGroups(updatedGroup.project_id),
        });
      }
    },
  });
};

export const useUpdatePhraseGroupOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: PhraseGroupUpdate) =>
      api.phraseGroups.updateOrder(data),
    onSuccess: (resp) => {
      const updatedGroup = resp.data;
      if (updatedGroup.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.phraseGroups(updatedGroup.project_id),
        });
      }
    },
  });
};

export const useDeletePhraseGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ groupId }: { groupId: string; projectId: string }) =>
      api.phraseGroups.delete(groupId),
    onSuccess: (_resp, { projectId, groupId }) => {
      if (projectId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.phraseGroups(projectId),
        });
        queryClient.removeQueries({
          queryKey: queryKeys.phraseGroup(groupId),
        });
      }
    },
  });
};
