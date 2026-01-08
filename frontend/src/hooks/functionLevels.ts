import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type { LevelCreate, LevelUpdate } from "@/types/api";

export const useFunctionLevels = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.levels(projectId),
    queryFn: () => api.levels.list(projectId),
    enabled: !!projectId,
  });
};

export const useLevelFunctions = (levelId: string) => {
  return useQuery({
    queryKey: queryKeys.languageFunctions.list(levelId),
    queryFn: () => api.languageFunctions.list(levelId),
    enabled: !!levelId,
  });
};

export const useCreateFunctionLevel = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: LevelCreate) => {
      return api.levels.create(data);
    },
    onSuccess: (data) => {
      const newLevel = data.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.levels(newLevel.project_id),
      });
    },
  });
};

export const useUpdateFunctionLevel = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: LevelUpdate & { id: string }) => {
      return api.levels.update(data.id, data);
    },
    onSuccess: (data) => {
      const updatedLevel = data.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.levels(updatedLevel.project_id),
      });
    },
  });
};

export const useUpdateFunctionLevelOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: LevelUpdate & { id: string }) => {
      return api.levels.updateOrder(data.id, data);
    },
    onSuccess: (data) => {
      const updatedLevel = data.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.levels(updatedLevel.project_id),
      });
    },
  });
};

export const useDeleteFunctionLevel = (projectId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      return api.levels.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.levels(projectId),
      });
    },
  });
};
