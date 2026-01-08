import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/services/api_client";
import api from "@/services/api";
import type {
  LanguagePhraseCreate,
  LanguagePhraseContentUpdate,
  LanguagePhraseGroupUpdate,
  LanguagePhraseFlagUpdate,
  LanguagePhraseUpdateWithOrderIndex,
  LanguagePhraseLinkedWordsUpdate,
} from "@/types/api";

// Lists
export const useLanguagePhrases = (projectId: string) => {
  return useQuery({
    queryKey: queryKeys.languagePhrases(projectId),
    queryFn: () => api.phraseProjects.listPhrases(projectId),
    enabled: !!projectId,
  });
};

export const useLanguagePhrasesByGroup = (groupId: string) => {
  return useQuery({
    queryKey: queryKeys.languagePhrasesByGroup(groupId),
    queryFn: () => api.phraseGroups.listPhrases(groupId),
    enabled: !!groupId,
  });
};

// Details
export const useLanguagePhrase = (phraseId?: string) => {
  return useQuery({
    queryKey: phraseId ? queryKeys.languagePhrase(phraseId) : [],
    queryFn: () => api.languagePhrases.get(phraseId!),
    enabled: !!phraseId,
  });
};

// Mutations
export const useCreateLanguagePhrase = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: LanguagePhraseCreate) =>
      api.languagePhrases.create(data),
    onSuccess: (resp) => {
      const newPhrase = resp.data;
      if (newPhrase.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrases(newPhrase.project_id),
        });
      }
      if (newPhrase.group_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrasesByGroup(newPhrase.group_id),
        });
      }
    },
  });
};

export const useUpdateLanguagePhraseContent = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      phraseId,
      data,
    }: {
      phraseId: string;
      data: LanguagePhraseContentUpdate;
    }) => api.languagePhrases.updateContent(phraseId, data),
    onSuccess: (resp, vars) => {
      const updated = resp.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.languagePhrase(vars.phraseId),
      });
      if (updated.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrases(updated.project_id),
        });
      }
      if (updated.group_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrasesByGroup(updated.group_id),
        });
      }
    },
  });
};

export const useUpdateLanguagePhraseGroup = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      phraseId,
      data,
    }: {
      phraseId: string;
      data: LanguagePhraseGroupUpdate;
    }) => api.languagePhrases.updateGroup(phraseId, data),
    onSuccess: (resp) => {
      const updated = resp.data;
      // Invalidate detail
      queryClient.invalidateQueries({
        queryKey: queryKeys.languagePhrase(updated.id),
      });
      // Invalidate project and group lists
      if (updated.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrases(updated.project_id),
        });
      }
      if (updated.group_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrasesByGroup(updated.group_id),
        });
      }
    },
  });
};

export const useUpdateLanguagePhraseFlag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      phraseId,
      data,
    }: {
      phraseId: string;
      data: LanguagePhraseFlagUpdate;
    }) => api.languagePhrases.updateFlag(phraseId, data),
    onSuccess: (resp) => {
      const updated = resp.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.languagePhrase(updated.id),
      });
      if (updated.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrases(updated.project_id),
        });
      }
      if (updated.group_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrasesByGroup(updated.group_id),
        });
      }
    },
  });
};

export const useUpdateLanguagePhraseOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      phraseId,
      data,
    }: {
      phraseId: string;
      data: LanguagePhraseUpdateWithOrderIndex;
    }) => api.languagePhrases.updateOrder(phraseId, data),
    onSuccess: (resp) => {
      const updated = resp.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.languagePhrase(updated.id),
      });
      if (updated.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrases(updated.project_id),
        });
      }
      if (updated.group_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrasesByGroup(updated.group_id),
        });
      }
    },
  });
};

export const useUpdateLanguagePhraseLinkedWords = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      phraseId,
      data,
    }: {
      phraseId: string;
      data: LanguagePhraseLinkedWordsUpdate;
    }) => api.languagePhrases.updateLinkedWords(phraseId, data),
    onSuccess: (resp, vars) => {
      const updated = resp.data;
      queryClient.invalidateQueries({
        queryKey: queryKeys.languagePhrase(vars.phraseId),
      });
      if (updated.project_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrases(updated.project_id),
        });
      }
      if (updated.group_id) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.languagePhrasesByGroup(updated.group_id),
        });
      }
    },
  });
};

export const useDeleteLanguagePhrase = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ phraseId }: { phraseId: string; projectId: string }) =>
      api.languagePhrases.delete(phraseId),
    onSuccess: (_resp, { projectId, phraseId }) => {
      // Invalidate project phrases list
      queryClient.invalidateQueries({
        queryKey: queryKeys.languagePhrases(projectId),
      });
      // Remove phrase detail cache
      queryClient.removeQueries({
        queryKey: queryKeys.languagePhrase(phraseId),
      });
    },
  });
};
