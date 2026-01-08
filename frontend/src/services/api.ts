import { apiClient, queryKeys } from "./api_client";
import type {
  // Concept Projects
  ListConceptProjectsResult,
  GetConceptProjectResult,
  CreateConceptProjectResult,
  UpdateConceptProjectResult,
  ConceptProjectCreate,
  ConceptProjectUpdate,

  // Function Projects
  ListFunctionProjectsResult,
  GetFunctionProjectResult,
  CreateFunctionProjectResult,
  UpdateFunctionProjectResult,
  FunctionLevelProjectCreate,
  FunctionLevelProjectUpdate,

  // Concept Groups
  ListConceptGroupsResult,
  GetConceptGroupResult,
  CreateConceptGroupResult,
  UpdateConceptGroupResult,
  ConceptGroupCreate,
  ConceptGroupUpdate,

  // Learning Concepts
  ListLearningConceptsResult,
  GetLearningConceptResult,
  CreateLearningConceptResult,
  UpdateLearningConceptResult,
  LearningConceptWithContentCreate,
  LearningConceptContentUpdate,
  LearningConceptGroupUpdate,
  LearningConceptFlagUpdate,

  // Levels
  ListLevelsResult,
  GetLevelResult,
  CreateLevelResult,
  UpdateLevelResult,
  LevelCreate,
  LevelUpdate,

  // Language Functions
  ListLanguageFunctionsResult,
  GetLanguageFunctionResult,
  CreateLanguageFunctionResult,
  UpdateLanguageFunctionResult,
  LanguageFunctionWithContentCreate,
  LanguageFunctionContentUpdate,
  LanguageFunctionUpdateWithOrderIndex,
  ConceptFunctionAssociationUpdateOrderIndex,
  ConceptFunctionAssociationUpdateRepetitions,
  ListAssociatedLearningConceptIdsResult,
  // Versions
  ListConceptVersionsResult,
  GetConceptVersionResult,
  CreateConceptVersionResult,
  ListFunctionVersionsResult,
  GetFunctionVersionResult,
  CreateFunctionVersionResult,

  // AI Generation
  GenerateLessonResult,

  // Import/Export
  ConceptImportData,
  ImportConceptsResult,

  // Auth
  LoginResult,

  // User
  UserInfo,
  ListConceptFlagsResult,
  ConceptFlagCreate,
  CreateConceptFlagResult,
  ConceptFlagUpdate,
  UpdateConceptFlagResult,
  LearningConceptUpdateWithOrderIndex,
  ConceptGroupUpdateOrderIndex,
  LearningConceptLinkedWordsUpdate,
  GraphSearchNodeType,
  GraphSearchResponse,

  // Phrase Projects
  ListPhraseProjectsResult,
  GetPhraseProjectResult,
  CreatePhraseProjectResult,
  UpdatePhraseProjectResult,
  PhraseProjectCreate,
  PhraseProjectUpdate,

  // Phrase Groups
  ListPhraseGroupsResult,
  GetPhraseGroupResult,
  CreatePhraseGroupResult,
  UpdatePhraseGroupResult,
  PhraseGroupCreate,
  PhraseGroupUpdate,

  // Phrase Flags
  ListPhraseFlagsResult,
  CreatePhraseFlagResult,
  UpdatePhraseFlagResult,
  PhraseFlagCreate,
  PhraseFlagUpdate,

  // Language Phrases
  ListLanguagePhrasesResult,
  GetLanguagePhraseResult,
  CreateLanguagePhraseResult,
  UpdateLanguagePhraseResult,
  LanguagePhraseCreate,
  LanguagePhraseContentUpdate,
  LanguagePhraseGroupUpdate,
  LanguagePhraseFlagUpdate,
  LanguagePhraseUpdateWithOrderIndex,
  LanguagePhraseLinkedWordsUpdate,

  // Phrase Import
  ImportPhrasesResult,
  // Sentences
  ListSentenceProjectsResult,
  GetSentenceProjectResult,
  CreateSentenceProjectResult,
  UpdateSentenceProjectResult,
  SentenceProjectCreate,
  SentenceProjectUpdate,
  ListSentenceFlagsResult,
  CreateSentenceFlagResult,
  UpdateSentenceFlagResult,
  SentenceFlagCreate,
  SentenceFlagNameUpdate,
  ListSentencesResult,
  CreateSentenceResult,
  UpdateSentenceResult,
  SentenceCreate,
  SentenceTitleUpdate,
  SentenceFlagUpdate,
  SentenceWordsUpdate,
  SentenceEnglishVariationsUpdate,
  SentenceArabicVariationsUpdate,
  SentenceDialogsUpdate,
  SentenceConceptAssociationCreate,
  SentenceConceptAssociationUpdate,
  GetSentenceResult,
  ImportSentencesResult,
  ListSentencesMinimalResult,
  SentenceSearchFilters,
  AnalyzeResponse,
  AddWfAnalysisToGraphResult,
  ListSentencesByWordformResult,
  ListSentencesBySubglossResult,
  ListSentencesWithUnmatchedLexemesResult,
  ApiResponse,
} from "../types/api";

// ========== Concept Projects ==========
export const conceptProjectsApi = {
  list: async (): Promise<ListConceptProjectsResult> => {
    const response = await apiClient.get<ListConceptProjectsResult>(
      "/concept-project"
    );
    return response.data;
  },

  get: async (id: string): Promise<GetConceptProjectResult> => {
    const response = await apiClient.get<GetConceptProjectResult>(
      `/concept-project/${id}`
    );
    return response.data;
  },

  create: async (
    data: ConceptProjectCreate,
    import_json_file: File | null = null
  ): Promise<CreateConceptProjectResult> => {
    const formData = new FormData();
    formData.append("name", data.name);

    if (data.system_prompt) {
      formData.append("system_prompt", data.system_prompt);
    }

    if (import_json_file) {
      formData.append("import_json_file", import_json_file);
    }
    const response = await apiClient.post<CreateConceptProjectResult>(
      "/concept-project",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  update: async (
    data: ConceptProjectUpdate
  ): Promise<UpdateConceptProjectResult> => {
    const response = await apiClient.put<UpdateConceptProjectResult>(
      `/concept-project/${data.id}`,
      {
        name: data.name,
        system_prompt: data.system_prompt,
      },
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/concept-project/${id}`);
  },

  export: async (
    id: string,
    withFormatting: boolean = true
  ): Promise<unknown> => {
    const response = await apiClient.get<unknown>(
      `/concept-project/${id}/export?with_formatting=${withFormatting}`
    );
    return response.data;
  },

  bulkUpdateJson: async (
    id: string,
    json_file: File
  ): Promise<ImportConceptsResult> => {
    const formData = new FormData();
    formData.append("json_file", json_file);

    const response = await apiClient.post<ImportConceptsResult>(
      `/concept-project/${id}/bulk-update`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },
};

// ========== Phrase Projects ==========
export const phraseProjectsApi = {
  list: async (): Promise<ListPhraseProjectsResult> => {
    const response = await apiClient.get<ListPhraseProjectsResult>(
      "/phrase-project"
    );
    return response.data;
  },

  get: async (id: string): Promise<GetPhraseProjectResult> => {
    const response = await apiClient.get<GetPhraseProjectResult>(
      `/phrase-project/${id}`
    );
    return response.data;
  },

  create: async (
    data: PhraseProjectCreate
  ): Promise<CreatePhraseProjectResult> => {
    const formData = new FormData();
    formData.append("name", data.name);

    const response = await apiClient.post<CreatePhraseProjectResult>(
      "/phrase-project",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  update: async (
    data: PhraseProjectUpdate
  ): Promise<UpdatePhraseProjectResult> => {
    const response = await apiClient.put<UpdatePhraseProjectResult>(
      `/phrase-project/${data.id}`,
      { name: data.name },
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/phrase-project/${id}`);
  },

  export: async (id: string): Promise<unknown> => {
    const response = await apiClient.get<unknown>(
      `/phrase-project/${id}/export`
    );
    return response.data;
  },

  bulkUpdateJson: async (
    id: string,
    json_file: File
  ): Promise<ImportPhrasesResult> => {
    const formData = new FormData();
    formData.append("json_file", json_file);

    const response = await apiClient.post<ImportPhrasesResult>(
      `/phrase-project/${id}/bulk-update`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },

  listGroups: async (projectId: string): Promise<ListPhraseGroupsResult> => {
    const response = await apiClient.get<ListPhraseGroupsResult>(
      `/phrase-project/${projectId}/phrase-groups`
    );
    return response.data;
  },

  listFlags: async (projectId: string): Promise<ListPhraseFlagsResult> => {
    const response = await apiClient.get<ListPhraseFlagsResult>(
      `/phrase-project/${projectId}/phrase-flags`
    );
    return response.data;
  },

  listPhrases: async (
    projectId: string
  ): Promise<ListLanguagePhrasesResult> => {
    const response = await apiClient.get<ListLanguagePhrasesResult>(
      `/phrase-project/${projectId}/phrases`
    );
    return response.data;
  },
};

// ========== Function Projects ==========
export const functionProjectsApi = {
  list: async (): Promise<ListFunctionProjectsResult> => {
    const response = await apiClient.get<ListFunctionProjectsResult>(
      "/function-project"
    );
    return response.data;
  },

  listAssociatedLearningConceptIds: async (
    id: string
  ): Promise<ListAssociatedLearningConceptIdsResult> => {
    const response =
      await apiClient.get<ListAssociatedLearningConceptIdsResult>(
        `/function-project/${id}/concepts-ids`
      );
    return response.data;
  },

  get: async (id: string): Promise<GetFunctionProjectResult> => {
    const response = await apiClient.get<GetFunctionProjectResult>(
      `/function-project/${id}`
    );
    return response.data;
  },

  create: async (
    data: FunctionLevelProjectCreate,
    import_json_file: File | null = null
  ): Promise<CreateFunctionProjectResult> => {
    const formData = new FormData();
    formData.append("name", data.name);
    if (data.concept_project_id) {
      formData.append("concept_project_id", data.concept_project_id);
    }

    if (import_json_file) {
      formData.append("import_json_file", import_json_file);
    }

    const response = await apiClient.post<CreateFunctionProjectResult>(
      "/function-project",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );

    return response.data;
  },

  update: async (
    id: string,
    data: FunctionLevelProjectUpdate
  ): Promise<UpdateFunctionProjectResult> => {
    const response = await apiClient.put<UpdateFunctionProjectResult>(
      `/function-project/${id}`,
      data
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/function-project/${id}`);
  },

  export: async (id: string): Promise<unknown> => {
    const response = await apiClient.get<unknown>(
      `/function-project/${id}/export`
    );
    return response.data;
  },
};

// ========== Phrase Groups ==========
export const phraseGroupsApi = {
  list: async (projectId: string): Promise<ListPhraseGroupsResult> => {
    const response = await apiClient.get<ListPhraseGroupsResult>(
      `/phrase-project/${projectId}/phrase-groups`
    );
    return response.data;
  },

  get: async (id: string): Promise<GetPhraseGroupResult> => {
    const response = await apiClient.get<GetPhraseGroupResult>(
      `/phrase-group/${id}`
    );
    return response.data;
  },

  create: async (data: PhraseGroupCreate): Promise<CreatePhraseGroupResult> => {
    const response = await apiClient.post<CreatePhraseGroupResult>(
      "/phrase-group",
      data
    );
    return response.data;
  },

  update: async (data: PhraseGroupUpdate): Promise<UpdatePhraseGroupResult> => {
    const response = await apiClient.put<UpdatePhraseGroupResult>(
      `/phrase-group/${data.id}`,
      data.name,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  updateOrder: async (
    data: PhraseGroupUpdate
  ): Promise<UpdatePhraseGroupResult> => {
    const response = await apiClient.patch<UpdatePhraseGroupResult>(
      `/phrase-group/${data.id}/order`,
      data.order_index,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/phrase-group/${id}`);
  },

  listPhrases: async (groupId: string): Promise<ListLanguagePhrasesResult> => {
    const response = await apiClient.get<ListLanguagePhrasesResult>(
      `/phrase-group/${groupId}/phrases`
    );
    return response.data;
  },
};

// ========== Concept Groups ==========
export const conceptGroupsApi = {
  list: async (projectId: string): Promise<ListConceptGroupsResult> => {
    const response = await apiClient.get<ListConceptGroupsResult>(
      `/concept-project/${projectId}/concept-groups`
    );
    return response.data;
  },

  get: async (id: string): Promise<GetConceptGroupResult> => {
    const response = await apiClient.get<GetConceptGroupResult>(
      `/concept-group/${id}`
    );
    return response.data;
  },

  create: async (
    data: ConceptGroupCreate
  ): Promise<CreateConceptGroupResult> => {
    const response = await apiClient.post<CreateConceptGroupResult>(
      "/concept-group",
      data
    );
    return response.data;
  },

  update: async (
    data: ConceptGroupUpdate
  ): Promise<UpdateConceptGroupResult> => {
    const response = await apiClient.put<UpdateConceptGroupResult>(
      `/concept-group/${data.id}`,
      data.name,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  updateOrder: async (
    id: string,
    data: ConceptGroupUpdateOrderIndex
  ): Promise<UpdateConceptGroupResult> => {
    const response = await apiClient.patch<UpdateConceptGroupResult>(
      `/concept-group/${id}/order`,
      data.order_index,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/concept-group/${id}`);
  },
};

// ========== Concept Flags ==========
export const conceptFlagsApi = {
  list: async (projectId: string): Promise<ListConceptFlagsResult> => {
    const response = await apiClient.get<ListConceptFlagsResult>(
      `/concept-project/${projectId}/concept-flags`
    );
    return response.data;
  },

  create: async (data: ConceptFlagCreate): Promise<CreateConceptFlagResult> => {
    const response = await apiClient.post<CreateConceptFlagResult>(
      "/concept-flag",
      data
    );
    return response.data;
  },

  update: async (data: ConceptFlagUpdate): Promise<UpdateConceptFlagResult> => {
    const response = await apiClient.put<UpdateConceptFlagResult>(
      `/concept-flag/${data.id}`,
      data.name,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/concept-flag/${id}`);
  },
};

// ========== Language Phrases ==========
export const languagePhrasesApi = {
  get: async (id: string): Promise<GetLanguagePhraseResult> => {
    const response = await apiClient.get<GetLanguagePhraseResult>(
      `/language-phrase/${id}`
    );
    return response.data;
  },

  create: async (
    data: LanguagePhraseCreate
  ): Promise<CreateLanguagePhraseResult> => {
    const response = await apiClient.post<CreateLanguagePhraseResult>(
      "/language-phrase",
      data
    );
    return response.data;
  },

  updateContent: async (
    id: string,
    data: LanguagePhraseContentUpdate
  ): Promise<UpdateLanguagePhraseResult> => {
    const response = await apiClient.put<UpdateLanguagePhraseResult>(
      `/language-phrase/${id}`,
      data.gloss,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  updateGroup: async (
    id: string,
    data: LanguagePhraseGroupUpdate
  ): Promise<UpdateLanguagePhraseResult> => {
    const response = await apiClient.patch<UpdateLanguagePhraseResult>(
      `/language-phrase/${id}/group`,
      data
    );
    return response.data;
  },

  updateFlag: async (
    id: string,
    data: LanguagePhraseFlagUpdate
  ): Promise<UpdateLanguagePhraseResult> => {
    const response = await apiClient.patch<UpdateLanguagePhraseResult>(
      `/language-phrase/${id}/flag`,
      data
    );
    return response.data;
  },

  updateOrder: async (
    id: string,
    data: LanguagePhraseUpdateWithOrderIndex
  ): Promise<UpdateLanguagePhraseResult> => {
    const response = await apiClient.patch<UpdateLanguagePhraseResult>(
      `/language-phrase/${id}/order`,
      data.order_index ?? null,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  updateLinkedWords: async (
    id: string,
    data: LanguagePhraseLinkedWordsUpdate
  ): Promise<UpdateLanguagePhraseResult> => {
    const response = await apiClient.patch<UpdateLanguagePhraseResult>(
      `/language-phrase/${id}/linked-words`,
      data.linked_words,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/language-phrase/${id}`);
  },
};

// ========== Phrase Flags ==========
export const phraseFlagsApi = {
  list: async (projectId: string): Promise<ListPhraseFlagsResult> => {
    const response = await apiClient.get<ListPhraseFlagsResult>(
      `/phrase-project/${projectId}/phrase-flags`
    );
    return response.data;
  },

  create: async (data: PhraseFlagCreate): Promise<CreatePhraseFlagResult> => {
    const response = await apiClient.post<CreatePhraseFlagResult>(
      "/phrase-flag",
      data
    );
    return response.data;
  },

  update: async (data: PhraseFlagUpdate): Promise<UpdatePhraseFlagResult> => {
    const response = await apiClient.put<UpdatePhraseFlagResult>(
      `/phrase-flag/${data.id}`,
      data.name,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/phrase-flag/${id}`);
  },
};

// ========== Learning Concepts ==========
export const learningConceptsApi = {
  list: async (projectId: string): Promise<ListLearningConceptsResult> => {
    const response = await apiClient.get<ListLearningConceptsResult>(
      `/concept-project/${projectId}/concepts`
    );
    return response.data;
  },

  listByGroup: async (groupId: string): Promise<ListLearningConceptsResult> => {
    const response = await apiClient.get<ListLearningConceptsResult>(
      `/concept-group/${groupId}/concepts`
    );
    return response.data;
  },

  get: async (id: string): Promise<GetLearningConceptResult> => {
    const response = await apiClient.get<GetLearningConceptResult>(
      `/learning-concept/${id}/details`
    );
    return response.data;
  },

  create: async (
    data: LearningConceptWithContentCreate
  ): Promise<CreateLearningConceptResult> => {
    const response = await apiClient.post<CreateLearningConceptResult>(
      "/learning-concept",
      data
    );
    return response.data;
  },

  updateContent: async (
    id: string,
    data: LearningConceptContentUpdate
  ): Promise<UpdateLearningConceptResult> => {
    const response = await apiClient.put<UpdateLearningConceptResult>(
      `/learning-concept/${id}/update-content`,
      data
    );
    return response.data;
  },

  updateGroup: async (
    id: string,
    data: LearningConceptGroupUpdate
  ): Promise<UpdateLearningConceptResult> => {
    const response = await apiClient.put<UpdateLearningConceptResult>(
      `/learning-concept/${id}/update-group`,
      data
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/learning-concept/${id}`);
  },

  updateFlag: async (
    id: string,
    data: LearningConceptFlagUpdate
  ): Promise<UpdateLearningConceptResult> => {
    const response = await apiClient.put<UpdateLearningConceptResult>(
      `/learning-concept/${id}/update-flag`,
      data
    );
    return response.data;
  },

  updateOrder: async (
    id: string,
    data: LearningConceptUpdateWithOrderIndex
  ): Promise<UpdateLearningConceptResult> => {
    const response = await apiClient.patch<UpdateLearningConceptResult>(
      `/learning-concept/${id}/order`,
      data
    );
    return response.data;
  },

  updateLinkedWords: async (
    id: string,
    data: LearningConceptLinkedWordsUpdate
  ): Promise<UpdateLearningConceptResult> => {
    const response = await apiClient.patch<UpdateLearningConceptResult>(
      `/learning-concept/${id}/linked-words`,
      data
    );
    return response.data;
  },

  generateLesson: async (id: string): Promise<GenerateLessonResult> => {
    const response = await apiClient.post<GenerateLessonResult>(
      `/learning-concept/${id}/generate-lesson`,
      {},
      { timeout: 90000 }
    );
    return response.data;
  },
};

// ========== Levels ==========
export const levelsApi = {
  list: async (projectId: string): Promise<ListLevelsResult> => {
    const response = await apiClient.get<ListLevelsResult>(
      `/function-project/${projectId}/levels`
    );
    return response.data;
  },

  get: async (id: string): Promise<GetLevelResult> => {
    const response = await apiClient.get<GetLevelResult>(`/level/${id}`);
    return response.data;
  },

  create: async (data: LevelCreate): Promise<CreateLevelResult> => {
    const response = await apiClient.post<CreateLevelResult>("/level", data);
    return response.data;
  },

  update: async (id: string, data: LevelUpdate): Promise<UpdateLevelResult> => {
    const response = await apiClient.patch<UpdateLevelResult>(
      `/level/${id}`,
      data,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  updateOrder: async (
    id: string,
    data: LevelUpdate
  ): Promise<UpdateLevelResult> => {
    const response = await apiClient.patch<UpdateLevelResult>(
      `/level/${id}/order`,
      data.order_index,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/level/${id}`);
  },
};

// ========== Language Functions ==========
export const languageFunctionsApi = {
  list: async (levelId: string): Promise<ListLanguageFunctionsResult> => {
    const response = await apiClient.get<ListLanguageFunctionsResult>(
      `/level/${levelId}/functions`
    );
    return response.data;
  },

  get: async (id: string): Promise<GetLanguageFunctionResult> => {
    const response = await apiClient.get<GetLanguageFunctionResult>(
      `/language-function/${id}/details`
    );
    return response.data;
  },

  create: async (
    data: LanguageFunctionWithContentCreate
  ): Promise<CreateLanguageFunctionResult> => {
    const response = await apiClient.post<CreateLanguageFunctionResult>(
      "/language-function",
      data
    );
    return response.data;
  },

  updateContent: async (
    id: string,
    data: LanguageFunctionContentUpdate
  ): Promise<UpdateLanguageFunctionResult> => {
    const response = await apiClient.put<UpdateLanguageFunctionResult>(
      `/language-function/${id}/update-content`,
      data
    );
    return response.data;
  },

  updateOrder: async (
    id: string,
    data: LanguageFunctionUpdateWithOrderIndex
  ): Promise<UpdateLanguageFunctionResult> => {
    const response = await apiClient.patch<UpdateLanguageFunctionResult>(
      `/language-function/${id}/order`,
      data,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/language-function/${id}`);
  },

  // ========== Concept Relations ==========
  getRelatedConcepts: async (
    id: string
  ): Promise<ListLearningConceptsResult> => {
    const response = await apiClient.get<ListLearningConceptsResult>(
      `/language-function/${id}/concepts`
    );
    return response.data;
  },

  addConceptToFunction: async (
    functionId: string,
    conceptId: string
  ): Promise<void> => {
    await apiClient.post(
      `/language-function/${functionId}/concepts/${conceptId}`
    );
  },

  removeConceptFromFunction: async (
    functionId: string,
    conceptId: string
  ): Promise<void> => {
    await apiClient.delete(
      `/language-function/${functionId}/concepts/${conceptId}`
    );
  },

  updateConceptOrder: async (
    functionId: string,
    conceptId: string,
    data: ConceptFunctionAssociationUpdateOrderIndex
  ): Promise<void> => {
    await apiClient.patch(
      `/language-function/${functionId}/concepts/${conceptId}/order`,
      data
    );
  },

  updateConceptRepetitions: async (
    functionId: string,
    conceptId: string,
    data: ConceptFunctionAssociationUpdateRepetitions
  ): Promise<void> => {
    await apiClient.patch(
      `/language-function/${functionId}/concepts/${conceptId}/repetitions`,
      data
    );
  },
};

// ========== Concept Versions ==========
export const conceptVersionsApi = {
  list: async (conceptId: string): Promise<ListConceptVersionsResult> => {
    const response = await apiClient.get<ListConceptVersionsResult>(
      `/learning-concept/${conceptId}/versions`
    );
    return response.data;
  },

  get: async (
    conceptId: string,
    versionId: number
  ): Promise<GetConceptVersionResult> => {
    const response = await apiClient.get<GetConceptVersionResult>(
      `/learning-concept/${conceptId}/versions/${versionId}`
    );
    return response.data;
  },

  create: async (conceptId: string): Promise<CreateConceptVersionResult> => {
    const response = await apiClient.post<CreateConceptVersionResult>(
      `/learning-concept/${conceptId}/versions`
    );
    return response.data;
  },
};

// ========== Function Versions ==========
export const functionVersionsApi = {
  list: async (functionId: string): Promise<ListFunctionVersionsResult> => {
    const response = await apiClient.get<ListFunctionVersionsResult>(
      `/language-function/${functionId}/versions`
    );
    return response.data;
  },

  get: async (
    functionId: string,
    versionId: number
  ): Promise<GetFunctionVersionResult> => {
    const response = await apiClient.get<GetFunctionVersionResult>(
      `/language-function/${functionId}/versions/${versionId}`
    );
    return response.data;
  },

  create: async (functionId: string): Promise<CreateFunctionVersionResult> => {
    const response = await apiClient.post<CreateFunctionVersionResult>(
      `/language-function/${functionId}/versions`
    );
    return response.data;
  },
};

// ========== Sentence Projects ==========
export const sentenceProjectsApi = {
  list: async (): Promise<ListSentenceProjectsResult> => {
    const response = await apiClient.get<ListSentenceProjectsResult>(
      "/sentence-project"
    );
    return response.data;
  },

  get: async (id: string): Promise<GetSentenceProjectResult> => {
    const response = await apiClient.get<GetSentenceProjectResult>(
      `/sentence-project/${id}`
    );
    return response.data;
  },

  create: async (
    data: SentenceProjectCreate
  ): Promise<CreateSentenceProjectResult> => {
    const response = await apiClient.post<CreateSentenceProjectResult>(
      "/sentence-project",
      data
    );
    return response.data;
  },

  update: async (
    data: SentenceProjectUpdate
  ): Promise<UpdateSentenceProjectResult> => {
    const response = await apiClient.put<UpdateSentenceProjectResult>(
      `/sentence-project/${data.id}`,
      { name: data.name },
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/sentence-project/${id}`);
  },

  export: async (id: string): Promise<unknown> => {
    const response = await apiClient.get<unknown>(
      `/sentence-project/${id}/export`
    );
    return response.data;
  },

  listFlags: async (projectId: string): Promise<ListSentenceFlagsResult> => {
    const response = await apiClient.get<ListSentenceFlagsResult>(
      `/sentence-project/${projectId}/sentence-flags`
    );
    return response.data;
  },

  listSentences: async (projectId: string): Promise<ListSentencesResult> => {
    const response = await apiClient.get<ListSentencesResult>(
      `/sentence-project/${projectId}/sentences`
    );
    return response.data;
  },

  import: async (id: string, file: File): Promise<ImportSentencesResult> => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<ImportSentencesResult>(
      `/sentence-project/${id}/import`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },
};

// ========== Sentence Flags ==========
export const sentenceFlagsApi = {
  list: async (projectId: string): Promise<ListSentenceFlagsResult> => {
    const response = await apiClient.get<ListSentenceFlagsResult>(
      `/sentence-project/${projectId}/sentence-flags`
    );
    return response.data;
  },

  create: async (
    data: SentenceFlagCreate
  ): Promise<CreateSentenceFlagResult> => {
    const response = await apiClient.post<CreateSentenceFlagResult>(
      "/sentence-flag",
      data
    );
    return response.data;
  },

  update: async (
    data: SentenceFlagNameUpdate
  ): Promise<UpdateSentenceFlagResult> => {
    const response = await apiClient.put<UpdateSentenceFlagResult>(
      `/sentence-flag/${data.id}`,
      data.name,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/sentence-flag/${id}`);
  },
};

// ========== Sentences ==========
export const sentencesApi = {
  list: async (projectId: string): Promise<ListSentencesResult> => {
    const response = await apiClient.get<ListSentencesResult>(
      `/sentence/sentences`,
      {
        params: { project_id: projectId },
      }
    );
    return response.data;
  },

  listMinimal: async (
    projectId: string
  ): Promise<ListSentencesMinimalResult> => {
    const response = await apiClient.get<ListSentencesMinimalResult>(
      `/sentence/sentences/minimal`,
      {
        params: { project_id: projectId },
      }
    );
    return response.data;
  },

  search: async (
    projectId: string,
    params: SentenceSearchFilters & {
      offset?: number;
      limit?: number | null;
    }
  ): Promise<string[]> => {
    const response = await apiClient.get<{ data: string[] }>(
      `/sentence/search`,
      {
        params: { project_id: projectId, ...params },
      }
    );
    return response.data.data;
  },

  get: async (id: string): Promise<GetSentenceResult> => {
    const response = await apiClient.get<GetSentenceResult>(`/sentence/${id}`);
    return response.data;
  },

  create: async (data: SentenceCreate): Promise<CreateSentenceResult> => {
    const response = await apiClient.post<CreateSentenceResult>(
      "/sentence",
      data
    );
    return response.data;
  },

  updateTitle: async (
    id: string,
    data: SentenceTitleUpdate
  ): Promise<UpdateSentenceResult> => {
    const response = await apiClient.patch<UpdateSentenceResult>(
      `/sentence/${id}/title`,
      data.title,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  updateFlag: async (
    id: string,
    data: SentenceFlagUpdate
  ): Promise<UpdateSentenceResult> => {
    const response = await apiClient.patch<UpdateSentenceResult>(
      `/sentence/${id}/flag`,
      data
    );
    return response.data;
  },

  updateWords: async (
    id: string,
    data: SentenceWordsUpdate
  ): Promise<UpdateSentenceResult> => {
    const response = await apiClient.patch<UpdateSentenceResult>(
      `/sentence/${id}/words`,
      data.words,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  updateEnglishVariations: async (
    id: string,
    data: SentenceEnglishVariationsUpdate
  ): Promise<UpdateSentenceResult> => {
    const response = await apiClient.patch<UpdateSentenceResult>(
      `/sentence/${id}/english-variations`,
      data.english_variations,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  updateArabicVariations: async (
    id: string,
    data: SentenceArabicVariationsUpdate
  ): Promise<UpdateSentenceResult> => {
    const response = await apiClient.patch<UpdateSentenceResult>(
      `/sentence/${id}/arabic-variations`,
      data.arabic_variations,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  updateDialogs: async (
    id: string,
    data: SentenceDialogsUpdate
  ): Promise<UpdateSentenceResult> => {
    const response = await apiClient.patch<UpdateSentenceResult>(
      `/sentence/${id}/dialogs`,
      data.dialogs,
      { headers: { "Content-Type": "application/json" } }
    );
    return response.data;
  },

  addConceptAssociation: async (
    data: SentenceConceptAssociationCreate
  ): Promise<void> => {
    await apiClient.post(
      `/sentence/${data.sentence_id}/concepts/${data.concept_id}`,
      data.frequency,
      { headers: { "Content-Type": "application/json" } }
    );
  },

  updateConceptAssociationFrequency: async (
    data: SentenceConceptAssociationUpdate
  ): Promise<void> => {
    await apiClient.patch(
      `/sentence/${data.sentence_id}/concepts/${data.concept_id}/frequency`,
      data.frequency,
      { headers: { "Content-Type": "application/json" } }
    );
  },

  removeConceptAssociation: async (
    sentenceId: string,
    conceptId: string
  ): Promise<void> => {
    await apiClient.delete(`/sentence/${sentenceId}/concepts/${conceptId}`);
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/sentence/${id}`);
  },

  listByWordform: async (
    projectId: string,
    wordform: string
  ): Promise<ListSentencesByWordformResult> => {
    const response = await apiClient.get<ListSentencesByWordformResult>(
      `/sentence/sentences/wordform`,
      {
        params: { project_id: projectId, wordform },
      }
    );
    return response.data;
  },

  listBySubgloss: async (
    projectId: string,
    subgloss: string
  ): Promise<ListSentencesBySubglossResult> => {
    const response = await apiClient.get<ListSentencesBySubglossResult>(
      `/sentence/sentences/subgloss`,
      {
        params: { project_id: projectId, subgloss },
      }
    );
    return response.data;
  },

  listWithUnmatchedLexemes: async (
    projectId: string
  ): Promise<ListSentencesWithUnmatchedLexemesResult> => {
    const response =
      await apiClient.get<ListSentencesWithUnmatchedLexemesResult>(
        `/sentence/sentences/unmatched-lexemes`,
        {
          params: { project_id: projectId },
        }
      );
    return response.data;
  },

  bulkReplaceWordforms: async (
    projectId: string,
    sentenceIds: string[],
    oldWordform: string,
    newWordform: string
  ): Promise<ApiResponse<number>> => {
    const response = await apiClient.post<ApiResponse<number>>(
      `/sentence/bulk-replace-wordforms`,
      {
        project_id: projectId,
        sentence_ids: sentenceIds,
        old_wordform: oldWordform,
        new_wordform: newWordform,
      }
    );
    return response.data;
  },

  bulkReplaceSubglosses: async (
    projectId: string,
    sentenceIds: string[],
    oldSubgloss: string,
    newSubgloss: string
  ): Promise<ApiResponse<number>> => {
    const response = await apiClient.post<ApiResponse<number>>(
      `/sentence/bulk-replace-subglosses`,
      {
        project_id: projectId,
        sentence_ids: sentenceIds,
        old_subgloss: oldSubgloss,
        new_subgloss: newSubgloss,
      }
    );
    return response.data;
  },
};

// ========== AI Graph Search ==========
export const aiGraphSearchApi = {
  search: async (
    nodeType: GraphSearchNodeType,
    searchTerm: string
  ): Promise<GraphSearchResponse> => {
    const response = await apiClient.post<GraphSearchResponse>(
      `/ai/graph-search`,
      undefined,
      { params: { node_type: nodeType, search_term: searchTerm } }
    );
    return response.data;
  },
};

export const aiAnalyzeApi = {
  analyze: async (word: string): Promise<AnalyzeResponse> => {
    const response = await apiClient.post<AnalyzeResponse>(
      `/ai/analyze`,
      undefined,
      { params: { word } }
    );
    return response.data;
  },
};

export const aiWordformApi = {
  addWfAnalysisToGraph: async (
    analysis: Record<string, unknown>,
    subgloss: string
  ): Promise<AddWfAnalysisToGraphResult> => {
    const response = await apiClient.post<AddWfAnalysisToGraphResult>(
      `/ai/add-wf-analysis-to-graph`,
      analysis,
      { params: { subgloss } }
    );
    return response.data;
  },
};

// ========== Import/Export ==========
export const importExportApi = {
  importConcepts: async (
    projectId: string,
    csvData: ConceptImportData[]
  ): Promise<ImportConceptsResult> => {
    const response = await apiClient.post<ImportConceptsResult>(
      `/concept-project/${projectId}/import`,
      {
        concepts: csvData,
      }
    );
    return response.data;
  },

  importCsv: async (
    projectId: string,
    file: File
  ): Promise<ImportConceptsResult> => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await apiClient.post<ImportConceptsResult>(
      `/concept-project/${projectId}/import-csv`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  },
};

// ========== Auth ==========
export const authApi = {
  login: async (email: string, password: string): Promise<LoginResult> => {
    const formData = new FormData();
    formData.append("username", email);
    formData.append("password", password);
    const response = await apiClient.post<LoginResult>(
      `/auth/login`,
      formData,
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );
    return response.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post<void>(`/auth/logout`);
  },
};

// ========== User ==========
export const userApi = {
  getUserInfo: async (): Promise<UserInfo> => {
    const response = await apiClient.get<UserInfo>(`/user/me`);
    return response.data;
  },
};

// ========== Query Keys (re-export for convenience) ==========
export { queryKeys };

// ========== Default exports ==========
export default {
  conceptProjects: conceptProjectsApi,
  functionProjects: functionProjectsApi,
  conceptGroups: conceptGroupsApi,
  conceptFlags: conceptFlagsApi,
  learningConcepts: learningConceptsApi,
  phraseProjects: phraseProjectsApi,
  phraseGroups: phraseGroupsApi,
  phraseFlags: phraseFlagsApi,
  languagePhrases: languagePhrasesApi,
  levels: levelsApi,
  languageFunctions: languageFunctionsApi,
  conceptVersions: conceptVersionsApi,
  functionVersions: functionVersionsApi,
  sentenceProjects: sentenceProjectsApi,
  sentenceFlags: sentenceFlagsApi,
  sentences: sentencesApi,
  importExport: importExportApi,
  auth: authApi,
  user: userApi,
  aiGraphSearch: aiGraphSearchApi,
  aiAnalyzeApi,
  aiWordformApi,
};
