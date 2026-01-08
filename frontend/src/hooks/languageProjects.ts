import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type { FunctionLevelProjectUpdate } from "@/types/api";
import { toast } from "sonner";

export const useFunctionProjects = () => {
  return useQuery({
    queryKey: queryKeys.functionProjects,
    queryFn: () => api.functionProjects.list(),
  });
};

export const useFunctionProject = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.functionProject(projectId),
    queryFn: () => api.functionProjects.get(projectId),
    enabled: !!projectId,
  });
};

export const useListAssociatedLearningConceptIds = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.functionProjectAssociatedConceptIds(projectId),
    queryFn: () =>
      api.functionProjects.listAssociatedLearningConceptIds(projectId),
    enabled: !!projectId,
  });
};

export const useUpdateFunctionProject = (projectId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: FunctionLevelProjectUpdate) => {
      return api.functionProjects.update(projectId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.functionProjects });

      queryClient.invalidateQueries({
        queryKey: queryKeys.functionProject(projectId),
      });

      queryClient.invalidateQueries({
        queryKey: queryKeys.languageFunctions.all(),
      });
    },
  });
};

export const useDeleteFunctionProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => api.functionProjects.delete(projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.functionProjects });
    },
  });
};

export const useExportLanguageProject = () => {
  return useMutation({
    mutationFn: (projectId: string) => api.functionProjects.export(projectId),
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
