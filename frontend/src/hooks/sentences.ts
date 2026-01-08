import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type {
  SentenceCreate,
  SentenceTitleUpdate,
  SentenceFlagUpdate,
  SentenceWordsUpdate,
  SentenceEnglishVariationsUpdate,
  SentenceArabicVariationsUpdate,
  SentenceDialogsUpdate,
  SentenceConceptAssociationCreate,
  SentenceConceptAssociationUpdate,
} from "@/types/api";
import type {
  GetSentenceResult,
  ListSentencesMinimalResult,
} from "@/types/api";
import type { SentenceSearchFilters } from "@/types/api";

// Lists
export const useSentences = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.sentences(projectId),
    queryFn: () => api.sentenceProjects.listSentences(projectId),
    enabled: !!projectId,
  });
};

export const useSentencesMinimal = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.sentencesMinimal(projectId),
    queryFn: () => api.sentences.listMinimal(projectId),
    enabled: !!projectId,
  });
};

// Details
export const useSentence = (sentenceId?: string) => {
  return useQuery({
    queryKey: sentenceId ? queryKeys.sentence(sentenceId) : [],
    queryFn: () => api.sentences.get(sentenceId!),
    enabled: !!sentenceId,
  });
};

// Mutations
export const useCreateSentence = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SentenceCreate) => api.sentences.create(data),
    onSuccess: (resp) => {
      const created = resp.data;
      if (created.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.sentencesMinimal(created.project_id),
        });
        // Invalidate unmatched lexemes since new sentences might have mismatches
        queryClient.invalidateQueries({
          queryKey: queryKeys.sentencesWithUnmatchedLexemes(created.project_id),
        });
      }
    },
  });
};

export const useUpdateSentenceTitle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SentenceTitleUpdate }) =>
      api.sentences.updateTitle(id, data),
    onMutate: async ({ id, data }) => {
      const detailKey = queryKeys.sentence(id);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: detailKey, exact: true }),
      ]);

      const previousDetail =
        queryClient.getQueryData<GetSentenceResult>(detailKey);

      // Optimistically update sentence detail cache
      if (previousDetail?.data) {
        queryClient.setQueryData<GetSentenceResult>(detailKey, {
          ...previousDetail,
          data: { ...previousDetail.data, title: data.title },
        });
      }

      // Optimistically update minimal list (if we can infer projectId)
      const projectId = previousDetail?.data?.project_id;
      const listKey = projectId
        ? queryKeys.sentencesMinimal(projectId)
        : undefined;
      const previousList = listKey
        ? queryClient.getQueryData<ListSentencesMinimalResult>(listKey)
        : undefined;

      if (listKey && previousList?.data) {
        queryClient.setQueryData<ListSentencesMinimalResult>(
          listKey,
          (prev) => {
            if (!prev?.data)
              return prev as ListSentencesMinimalResult | undefined;
            return {
              ...prev,
              data: prev.data.map((s) =>
                s.id === id ? { ...s, title: data.title } : s
              ),
            } as ListSentencesMinimalResult;
          }
        );
      }

      return { previousDetail, projectId, listKey, previousList };
    },
    onError: (_err, _vars, ctx) => {
      if (!ctx) return;
      const { previousDetail, listKey, previousList } = ctx as {
        previousDetail?: GetSentenceResult;
        projectId?: string;
        listKey?: unknown;
        previousList?: ListSentencesMinimalResult;
      };

      if (previousDetail?.data) {
        queryClient.setQueryData(
          queryKeys.sentence(previousDetail.data.id),
          previousDetail
        );
      }
      if (listKey && previousList) {
        queryClient.setQueryData(listKey as unknown[], previousList);
      }
    },
    onSuccess: (resp) => {
      const updated = resp.data;
      // Reconcile detail
      queryClient.setQueryData<GetSentenceResult>(
        queryKeys.sentence(updated.id),
        (old) =>
          old?.data
            ? {
                ...old,
                data: { ...old.data, title: updated.title },
              }
            : old
      );
      // Reconcile minimal list
      if (updated.project_id) {
        const listKey = queryKeys.sentencesMinimal(updated.project_id);
        queryClient.setQueryData<ListSentencesMinimalResult>(listKey, (prev) =>
          prev?.data
            ? {
                ...prev,
                data: prev.data.map((s) =>
                  s.id === updated.id ? { ...s, title: updated.title } : s
                ),
              }
            : prev
        );
      }
    },
  });
};

export const useUpdateSentenceFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SentenceFlagUpdate }) =>
      api.sentences.updateFlag(id, data),
    onMutate: async ({ id, data }) => {
      const detailKey = queryKeys.sentence(id);
      // Cancel only relevant queries
      await Promise.all([
        queryClient.cancelQueries({ queryKey: detailKey, exact: true }),
      ]);

      const previousDetail =
        queryClient.getQueryData<GetSentenceResult>(detailKey);

      // Optimistically update sentence detail cache
      if (previousDetail?.data) {
        queryClient.setQueryData<GetSentenceResult>(detailKey, {
          ...previousDetail,
          data: { ...previousDetail.data, flag_id: data.flag_id ?? null },
        });
      }

      // Optimistically update list cache (if we can infer projectId)
      const projectId = previousDetail?.data?.project_id;
      const listKey = projectId
        ? queryKeys.sentencesMinimal(projectId)
        : undefined;
      const previousList = listKey
        ? queryClient.getQueryData<ListSentencesMinimalResult>(listKey)
        : undefined;

      if (listKey && previousList?.data) {
        queryClient.setQueryData<ListSentencesMinimalResult>(
          listKey,
          (prev) => {
            if (!prev?.data)
              return prev as ListSentencesMinimalResult | undefined;
            return {
              ...prev,
              data: prev.data.map((s) =>
                s.id === id ? { ...s, flag_id: data.flag_id ?? null } : s
              ),
            } as ListSentencesMinimalResult;
          }
        );
      }

      return { previousDetail, projectId, listKey, previousList };
    },
    onError: (_err, _vars, ctx) => {
      if (!ctx) return;
      const { previousDetail, listKey, previousList } = ctx as {
        previousDetail?: GetSentenceResult;
        projectId?: string;
        listKey?: unknown;
        previousList?: ListSentencesMinimalResult;
      };

      if (previousDetail?.data) {
        queryClient.setQueryData(
          queryKeys.sentence(previousDetail.data.id),
          previousDetail
        );
      }
      if (listKey && previousList) {
        queryClient.setQueryData(listKey as unknown[], previousList);
      }
    },
    onSuccess: (resp) => {
      const updated = resp.data;
      // Reconcile detail
      queryClient.setQueryData<GetSentenceResult>(
        queryKeys.sentence(updated.id),
        (old) =>
          old?.data
            ? {
                ...old,
                data: { ...old.data, flag_id: updated.flag_id ?? null },
              }
            : old
      );
      // Reconcile list
      if (updated.project_id) {
        const listKey = queryKeys.sentencesMinimal(updated.project_id);
        queryClient.setQueryData<ListSentencesMinimalResult>(listKey, (prev) =>
          prev?.data
            ? {
                ...prev,
                data: prev.data.map((s) =>
                  s.id === updated.id
                    ? { ...s, flag_id: updated.flag_id ?? null }
                    : s
                ),
              }
            : prev
        );
      }
    },
  });
};

export const useUpdateSentenceWords = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SentenceWordsUpdate }) =>
      api.sentences.updateWords(id, data),
    onSuccess: (resp) => {
      const updated = resp.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentence(updated.id),
      });
      if (updated.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.sentencesMinimal(updated.project_id),
        });
        // Invalidate unmatched lexemes since word changes directly affect mismatches
        queryClient.invalidateQueries({
          queryKey: queryKeys.sentencesWithUnmatchedLexemes(updated.project_id),
        });
      }
    },
  });
};

export const useUpdateSentenceEnglishVariations = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: SentenceEnglishVariationsUpdate;
    }) => api.sentences.updateEnglishVariations(id, data),
    onSuccess: (resp) => {
      const updated = resp.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentence(updated.id),
      });
    },
  });
};

export const useUpdateSentenceArabicVariations = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: SentenceArabicVariationsUpdate;
    }) => api.sentences.updateArabicVariations(id, data),
    onSuccess: (resp) => {
      const updated = resp.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentence(updated.id),
      });
      if (updated.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.sentencesWithUnmatchedLexemes(updated.project_id),
        });
      }
    },
  });
};

export const useUpdateSentenceDialogs = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SentenceDialogsUpdate }) =>
      api.sentences.updateDialogs(id, data),
    onSuccess: (resp) => {
      const updated = resp.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentence(updated.id),
      });
    },
  });
};

export const useAddSentenceConceptAssociation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SentenceConceptAssociationCreate) =>
      api.sentences.addConceptAssociation(data),
    onSuccess: (_resp, vars) => {
      // Invalidate sentence detail if you're caching it
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentence(vars.sentence_id),
      });
    },
  });
};

export const useUpdateSentenceConceptAssociationFrequency = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SentenceConceptAssociationUpdate) =>
      api.sentences.updateConceptAssociationFrequency(data),
    onSuccess: (_resp, vars) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentence(vars.sentence_id),
      });
    },
  });
};

export const useDeleteSentence = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ sentenceId }: { sentenceId: string; projectId: string }) =>
      api.sentences.delete(sentenceId),
    onSuccess: (_resp, { projectId, sentenceId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentencesMinimal(projectId),
      });
      queryClient.removeQueries({ queryKey: queryKeys.sentence(sentenceId) });
      // Invalidate unmatched lexemes since removing sentences affects the mismatch list
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentencesWithUnmatchedLexemes(projectId),
      });
    },
  });
};

export const useSentenceSearch = (projectId: string) => {
  return useMutation({
    mutationFn: (
      params: SentenceSearchFilters & {
        offset?: number;
        limit?: number | null;
      } = {}
    ) => api.sentences.search(projectId, params),
  });
};

export const useSentencesByWordform = () => {
  return useMutation({
    mutationFn: ({
      projectId,
      wordform,
    }: {
      projectId: string;
      wordform: string;
    }) => api.sentences.listByWordform(projectId, wordform),
  });
};

export const useSentencesBySubgloss = () => {
  return useMutation({
    mutationFn: ({
      projectId,
      subgloss,
    }: {
      projectId: string;
      subgloss: string;
    }) => api.sentences.listBySubgloss(projectId, subgloss),
  });
};

export const useSentencesWithUnmatchedLexemes = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.sentencesWithUnmatchedLexemes(projectId),
    queryFn: () => api.sentences.listWithUnmatchedLexemes(projectId),
    enabled: !!projectId,
  });
};

export const useBulkReplaceWordforms = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      sentenceIds,
      oldWordform,
      newWordform,
    }: {
      projectId: string;
      sentenceIds: string[];
      oldWordform: string;
      newWordform: string;
    }) =>
      api.sentences.bulkReplaceWordforms(
        projectId,
        sentenceIds,
        oldWordform,
        newWordform
      ),
    onSuccess: (_, { projectId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentencesMinimal(projectId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentencesWithUnmatchedLexemes(projectId),
      });
      queryClient.invalidateQueries({ queryKey: ["sentence"] });
    },
  });
};

export const useBulkReplaceSubglosses = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      sentenceIds,
      oldSubgloss,
      newSubgloss,
    }: {
      projectId: string;
      sentenceIds: string[];
      oldSubgloss: string;
      newSubgloss: string;
    }) =>
      api.sentences.bulkReplaceSubglosses(
        projectId,
        sentenceIds,
        oldSubgloss,
        newSubgloss
      ),
    onSuccess: (_, { projectId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentencesMinimal(projectId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.sentencesWithUnmatchedLexemes(projectId),
      });
      queryClient.invalidateQueries({ queryKey: ["sentence"] });
    },
  });
};
