import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type {
  ConceptGroupCreate,
  ConceptGroupUpdate,
  ConceptGroupUpdateOrderIndex,
} from "@/types/api";

export const useConceptGroups = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.conceptGroups(projectId),
    queryFn: () => api.conceptGroups.list(projectId),
    enabled: !!projectId,
  });
};

export const useCreateConceptGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ConceptGroupCreate) => api.conceptGroups.create(data),
    onSuccess: (data) => {
      const newGroup = data.data;
      if (newGroup.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.conceptGroups(newGroup.project_id),
        });
      }
    },
  });
};

export const useUpdateConceptGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ConceptGroupUpdate) => api.conceptGroups.update(data),
    onSuccess: (data) => {
      const updatedGroup = data.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.conceptGroup(updatedGroup.id),
      });
      if (updatedGroup.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.conceptGroups(updatedGroup.project_id),
        });
      }
    },
  });
};

export const useUpdateConceptGroupOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: ConceptGroupUpdateOrderIndex;
    }) => {
      return api.conceptGroups.updateOrder(id, data);
    },
    onSuccess: (data) => {
      const updatedGroup = data.data;
      if (updatedGroup.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.conceptGroups(updatedGroup.project_id),
        });
      }
    },
  });
};

export const useDeleteConceptGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      groupId,
      projectId,
    }: {
      groupId: string;
      projectId: string;
    }) => {
      await api.conceptGroups.delete(groupId);
      return { groupId, projectId };
    },
    onSuccess: ({ groupId, projectId }) => {
      // Invalidate the groups list for the project
      queryClient.invalidateQueries({
        queryKey: queryKeys.conceptGroups(projectId),
      });
      // Optionally remove the specific group from the cache
      queryClient.removeQueries({
        queryKey: queryKeys.conceptGroup(groupId),
      });
    },
  });
};
