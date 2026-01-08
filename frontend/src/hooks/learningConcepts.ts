import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type {
  LearningConceptContentUpdate,
  LearningConceptLinkedWordsUpdate,
  LearningConceptWithContentCreate,
} from "@/types/api";

export const useLearningConcepts = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.learningConcepts(projectId),
    queryFn: () => api.learningConcepts.list(projectId),
    enabled: !!projectId,
  });
};

export const useLearningConceptsByGroup = (groupId: string) => {
  return useQuery({
    queryKey: queryKeys.learningConceptsByGroup(groupId),
    queryFn: () => api.learningConcepts.listByGroup(groupId),
    enabled: !!groupId,
  });
};

export const useLearningConcept = (conceptId?: string) => {
  return useQuery({
    queryKey: conceptId ? queryKeys.learningConcept(conceptId) : [],
    queryFn: () => api.learningConcepts.get(conceptId!),
    enabled: !!conceptId,
  });
};

export const useLearningConceptVersions = (conceptId?: string) => {
  return useQuery({
    queryKey: conceptId ? queryKeys.conceptVersions(conceptId) : [],
    queryFn: () => api.conceptVersions.list(conceptId!),
    enabled: !!conceptId,
  });
};

export const useSaveLearningConcept = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      conceptId,
      data,
    }: {
      conceptId: string;
      data: LearningConceptContentUpdate;
    }) => {
      return api.learningConcepts.updateContent(conceptId, data);
    },
    onSuccess: (data, variables) => {
      // data is ApiResponse<LearningConceptRead>
      const updatedConcept = data.data;

      queryClient.invalidateQueries({
        queryKey: queryKeys.learningConcept(variables.conceptId),
      });

      // Invalidate concept versions to update the version history sidebar
      queryClient.invalidateQueries({
        queryKey: queryKeys.conceptVersions(variables.conceptId),
      });

      if (updatedConcept.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.learningConcepts(updatedConcept.project_id),
        });
      }
    },
  });
};

export const useCreateLearningConcept = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: LearningConceptWithContentCreate) => {
      return api.learningConcepts.create(data);
    },
    onSuccess: (data) => {
      // data is ApiResponse<LearningConceptRead>
      const newConcept = data.data;

      // Invalidate the concepts list for the project
      if (newConcept.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.learningConcepts(newConcept.project_id),
        });
      }
    },
  });
};

export const useUpdateConceptGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      conceptId,
      groupId,
    }: {
      conceptId: string;
      groupId: string | null;
    }) => {
      return api.learningConcepts.updateGroup(conceptId, { group_id: groupId });
    },
    onSuccess: (data, variables) => {
      // data is ApiResponse<LearningConceptRead>
      const updatedConcept = data.data;

      // Invalidate the concepts list for the project to refresh the UI
      if (updatedConcept.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.learningConcepts(updatedConcept.project_id),
        });
      }

      // Also invalidate the specific concept details if it's currently selected
      queryClient.invalidateQueries({
        queryKey: queryKeys.learningConcept(variables.conceptId),
      });
    },
  });
};

export const useUpdateConceptFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      conceptId,
      flagId,
    }: {
      conceptId: string;
      flagId: string | null;
    }) => {
      return api.learningConcepts.updateFlag(conceptId, { flag_id: flagId });
    },
    onSuccess: (data, variables) => {
      // data is ApiResponse<LearningConceptRead>
      const updatedConcept = data.data;

      // Invalidate the concepts list for the project to refresh the UI
      if (updatedConcept.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.learningConcepts(updatedConcept.project_id),
        });
      }

      // Invalidate the specific concept details if it's currently selected
      queryClient.invalidateQueries({
        queryKey: queryKeys.learningConcept(variables.conceptId),
      });
    },
  });
};

export const useUpdateConceptOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      conceptId,
      orderIndex,
      groupId,
    }: {
      conceptId: string;
      orderIndex: number;
      groupId?: string | null;
    }) => {
      return api.learningConcepts.updateOrder(conceptId, {
        order_index: orderIndex,
        group_id: groupId,
      });
    },
    onSuccess: (data, variables) => {
      const updatedConcept = data.data;

      queryClient.invalidateQueries({
        queryKey: queryKeys.learningConcept(variables.conceptId),
      });
      if (updatedConcept.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.learningConcepts(updatedConcept.project_id),
        });
      }
    },
  });
};

export const useUpdateLinkedWords = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      conceptId,
      data,
    }: {
      conceptId: string;
      data: LearningConceptLinkedWordsUpdate;
    }) => {
      return api.learningConcepts.updateLinkedWords(conceptId, data);
    },
    onSuccess: (data, variables) => {
      const updatedConcept = data.data;

      queryClient.invalidateQueries({
        queryKey: queryKeys.learningConcept(variables.conceptId),
      });
      if (updatedConcept.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.learningConcepts(updatedConcept.project_id),
        });
      }
    },
  });
};

export const useDeleteLearningConcept = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      conceptId,
    }: {
      conceptId: string;
      projectId: string;
    }) => {
      return api.learningConcepts.delete(conceptId);
    },
    onSuccess: (_, { conceptId, projectId }) => {
      // Invalidate the project-specific concept list
      queryClient.invalidateQueries({
        queryKey: queryKeys.learningConcepts(projectId),
      });
      // Remove the deleted concept from the cache
      queryClient.removeQueries({
        queryKey: queryKeys.learningConcept(conceptId),
      });
    },
  });
};

export const useGenerateLessonForConcept = () => {
  return useMutation({
    mutationFn: async (conceptId: string) => {
      return api.learningConcepts.generateLesson(conceptId);
    },
  });
};
