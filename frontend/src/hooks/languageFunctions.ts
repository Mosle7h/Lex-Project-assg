import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { queryKeys } from "@/services/api";
import type {
  LanguageFunctionWithContentCreate,
  LanguageFunctionContentUpdate,
  LanguageFunctionUpdateWithOrderIndex,
  ConceptFunctionAssociationUpdateOrderIndex,
  ConceptFunctionAssociationUpdateRepetitions,
} from "@/types/api";

// ========== Query Hooks ==========

export const useLanguageFunctions = (levelId: string) => {
  return useQuery({
    queryKey: queryKeys.languageFunctions.list(levelId),
    queryFn: () => api.languageFunctions.list(levelId),
    enabled: !!levelId,
  });
};

export const useLanguageFunction = (functionId: string) => {
  return useQuery({
    queryKey: queryKeys.languageFunctions.detail(functionId),
    queryFn: () => api.languageFunctions.get(functionId),
    enabled: !!functionId,
  });
};

export const useLanguageFunctionVersions = (functionId?: string) => {
  return useQuery({
    queryKey: functionId ? queryKeys.functionVersions(functionId) : [],
    queryFn: () => api.functionVersions.list(functionId!),
    enabled: !!functionId,
  });
};

export const useRelatedConcepts = (functionId: string) => {
  return useQuery({
    queryKey: queryKeys.languageFunctions.concepts(functionId),
    queryFn: () => api.languageFunctions.getRelatedConcepts(functionId),
    enabled: !!functionId,
  });
};

// ========== Mutation Hooks ==========

export const useCreateLanguageFunction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LanguageFunctionWithContentCreate) =>
      api.languageFunctions.create(data),
    onSuccess: (_data, variables) => {
      // Invalidate the level's function list
      if (variables.level_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languageFunctions.list(variables.level_id),
        });
      }
    },
  });
};

export const useUpdateLanguageFunctionContent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      functionId,
      data,
    }: {
      functionId: string;
      data: LanguageFunctionContentUpdate;
    }) => api.languageFunctions.updateContent(functionId, data),
    onSuccess: (_data, variables) => {
      // Invalidate the specific function
      queryClient.invalidateQueries({
        queryKey: queryKeys.languageFunctions.detail(variables.functionId),
      });
    },
  });
};

export const useUpdateLanguageFunctionOrderIndex = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      functionId,
      data,
    }: {
      functionId: string;
      data: LanguageFunctionUpdateWithOrderIndex;
    }) => api.languageFunctions.updateOrder(functionId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.languageFunctions.lists(),
      });
    },
  });
};
export const useDeleteLanguageFunction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (functionId: string) =>
      api.languageFunctions.delete(functionId),
    onSuccess: () => {
      // Invalidate all function lists
      queryClient.invalidateQueries({
        queryKey: queryKeys.languageFunctions.lists(),
      });
    },
  });
};

// ========== Function Version Mutations ==========
export const useSaveLanguageFunction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      functionId,
      data,
    }: {
      functionId: string;
      data: LanguageFunctionContentUpdate;
    }) => {
      return api.languageFunctions.updateContent(functionId, data);
    },
    onSuccess: (data, variables) => {
      // data is ApiResponse<LearningConceptRead>
      const updatedFunction = data.data;

      queryClient.invalidateQueries({
        queryKey: queryKeys.languageFunctions.detail(variables.functionId),
      });

      // Invalidate concept versions to update the version history sidebar
      queryClient.invalidateQueries({
        queryKey: queryKeys.functionVersions(variables.functionId),
      });

      if (updatedFunction.level_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languageFunctions.list(updatedFunction.level_id),
        });
      }
    },
  });
};

// ========== Concept Relationship Mutations ==========

export const useAddConceptToFunction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      functionId,
      conceptId,
    }: {
      functionId: string;
      conceptId: string;
      functionProjectId: string;
    }) => api.languageFunctions.addConceptToFunction(functionId, conceptId),
    onSuccess: (_data, variables) => {
      // Invalidate the function's related concepts
      queryClient.invalidateQueries({
        queryKey: queryKeys.languageFunctions.concepts(variables.functionId),
      });
      // Invalidate project-level associated IDs
      queryClient.invalidateQueries({
        queryKey: queryKeys.functionProjectAssociatedConceptIds(
          variables.functionProjectId
        ),
      });
    },
  });
};

export const useUpdateAssociatedConceptOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      functionId,
      conceptId,
      data,
    }: {
      functionId: string;
      conceptId: string;
      data: ConceptFunctionAssociationUpdateOrderIndex;
    }) => api.languageFunctions.updateConceptOrder(functionId, conceptId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.languageFunctions.concepts(variables.functionId),
      });
    },
  });
};

export const useUpdateAssociatedConceptRepetitions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      functionId,
      conceptId,
      data,
    }: {
      functionId: string;
      conceptId: string;
      data: ConceptFunctionAssociationUpdateRepetitions;
    }) =>
      api.languageFunctions.updateConceptRepetitions(
        functionId,
        conceptId,
        data
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.languageFunctions.concepts(variables.functionId),
      });
    },
  });
};

export const useRemoveConceptFromFunction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      functionId,
      conceptId,
    }: {
      functionId: string;
      conceptId: string;
      functionProjectId: string;
    }) =>
      api.languageFunctions.removeConceptFromFunction(functionId, conceptId),
    onSuccess: (_data, variables) => {
      // Invalidate the function's related concepts
      queryClient.invalidateQueries({
        queryKey: queryKeys.languageFunctions.concepts(variables.functionId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.functionProjectAssociatedConceptIds(
          variables.functionProjectId
        ),
      });
    },
  });
};
