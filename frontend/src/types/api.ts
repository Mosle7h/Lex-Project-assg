// Base API Response Types
export type ApiResponse<T> = {
  data: T;
};
export * from "./lexiconProjects";

export type PaginatedResponse<T> = ApiResponse<T[]> & {
  meta: {
    total: number;
    skip: number;
    limit: number;
    has_more: boolean;
  };
};

// Base Entity Types
export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
}

// ConceptProject Types
export interface ConceptProjectBase {
  name: string;
  system_prompt: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ConceptProjectCreate extends ConceptProjectBase {}

export interface ConceptProjectCreateResult {
  project: ConceptProjectRead;
  import_result: ImportConceptsResult | null;
}

export interface ConceptProjectUpdate {
  id: string;
  name: string;
  system_prompt: string | null;
}

export interface ConceptProjectRead extends ConceptProjectBase, BaseEntity {}

// ConceptGroup Types
export interface ConceptGroupBase {
  project_id: string;
  name: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ConceptGroupCreate extends ConceptGroupBase {}

export interface ConceptGroupUpdate {
  id: string;
  name: string;
}

export interface ConceptGroupUpdateOrderIndex {
  order_index?: number;
}

export interface ConceptGroupRead extends ConceptGroupBase, BaseEntity {
  id: string;
  order_index: number;
}

// ConceptFlag Types

export interface ConceptFlagBase {
  project_id: string;
  name: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ConceptFlagCreate extends ConceptFlagBase {}

export interface ConceptFlagUpdate {
  id: string;
  name: string;
}

export interface ConceptFlagRead extends ConceptFlagBase, BaseEntity {
  id: string;
}

// LearningConcept Types
export interface LearningConceptBase {
  project_id: string;
  group_id?: string | null;
  flag_id?: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface LearningConceptCreate extends LearningConceptBase {}

export interface LearningConceptWithContentCreate extends LearningConceptBase {
  name: string;
  subtitle?: string | null;
  short_description?: string | null;
  prompt_context: string;
  lesson?: string;
}

export interface LearningConceptGroupUpdate {
  group_id?: string | null;
}

export interface LearningConceptFlagUpdate {
  flag_id?: string | null;
}

export interface LearningConceptContentUpdate {
  name: string;
  subtitle: string;
  short_description: string;
  prompt_context: string;
  lesson: string;
}

export interface LearningConceptUpdateWithOrderIndex {
  order_index?: number | null;
  group_id?: string | null;
}

export type LinkedWord = Record<string, unknown> & { identifier: string };

export interface LearningConceptLinkedWordsUpdate {
  linked_words: LinkedWord[];
}

export interface LearningConceptRead extends LearningConceptBase, BaseEntity {
  order_index: number;
}

export interface EnrichedLearningConceptRead extends LearningConceptRead {
  name: string;
  subtitle?: string | null;
  short_description?: string | null;
  prompt_context: string;
  lesson: string;
  order_index: number;
  related_order_index: number | null;
  repetitions: number | null;
  linked_words: LinkedWord[];
}

export interface LearningConceptWithContentRead extends LearningConceptRead {
  group?: ConceptGroupRead | null;
  flag?: ConceptFlagRead | null;
  version_id: number;
  name: string;
  subtitle?: string | null;
  short_description?: string | null;
  prompt_context: string;
  lesson: string;
  order_index: number;
  linked_words: LinkedWord[];
}

// ConceptVersion Types
export interface ConceptVersionBase {
  name: string;
  subtitle?: string | null;
  short_description?: string | null;
  prompt_context: string;
  lesson: string;
}

export interface ConceptVersionCreate extends ConceptVersionBase {
  learning_concept_id: string;
  version_id: number;
}

export interface ConceptVersionUpdate {
  name?: string;
  subtitle?: string | null;
  short_description?: string | null;
  prompt_context?: string | null;
  lesson?: string;
}

export interface ConceptVersionRead extends ConceptVersionBase {
  learning_concept_id: string;
  version_id: number;
  created_at: string;
  updated_at: string;
}

// FunctionLevelProject Types
export interface FunctionLevelProjectBase {
  name: string;
  concept_project_id?: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface FunctionLevelProjectCreate extends FunctionLevelProjectBase {}

export interface FunctionLevelProjectUpdate {
  name: string;
  concept_project_id: string | null;
}

export interface FunctionLevelProjectRead
  extends FunctionLevelProjectBase,
    BaseEntity {}

// Level Types
export interface LevelBase {
  project_id: string;
  name: string;
  description: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface LevelCreate extends LevelBase {}

export interface FunctionProjectCreateResult {
  project: FunctionLevelProjectRead;
  import_result: ImportFunctionsResult | null;
}

export interface LevelUpdate {
  level_name: string;
  level_description?: string;
  order_index?: number;
}

export interface LevelRead extends LevelBase, BaseEntity {
  order_index: number;
}

// LanguageFunction Types
export interface LanguageFunctionBase {
  level_id: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface LanguageFunctionCreate extends LanguageFunctionBase {}

export interface LanguageFunctionWithContentCreate
  extends LanguageFunctionBase {
  name: string;
  description: string;
}

export interface LanguageFunctionLevelUpdate {
  level_id?: string | null;
}

export interface LanguageFunctionUpdateWithOrderIndex {
  order_index?: number | null;
}

export interface LanguageFunctionContentUpdate {
  name: string;
  description: string;
}

export interface LanguageFunctionRead extends LanguageFunctionBase, BaseEntity {
  order_index: number;
}

export interface EnrichedLanguageFunctionRead extends LanguageFunctionRead {
  name: string;
  description: string;
  order_index: number;
}

export interface LanguageFunctionWithContentRead extends LanguageFunctionRead {
  level?: LevelRead | null;
  version_id: number;
  name: string;
  description: string;
  order_index: number;
}

// FunctionVersion Types
export interface FunctionVersionBase {
  name: string;
  description: string;
}

export interface FunctionVersionCreate extends FunctionVersionBase {
  language_function_id: string;
  version_id: number;
}

export interface FunctionVersionUpdate {
  name?: string;
  description?: string;
}

export interface FunctionVersionRead extends FunctionVersionBase {
  language_function_id: string;
  version_id: number;
  created_at: string;
  updated_at: string;
}

// ConceptFunctionAssociation Types
export interface ConceptFunctionAssociation {
  learning_concept_id: string;
  language_function_id: string;
  order_index: number;
}

export interface ConceptFunctionAssociationUpdateOrderIndex {
  order_index?: number | null;
}

export interface ConceptFunctionAssociationUpdateRepetitions {
  repetitions?: number | null;
}

// API Response Types
export type ListConceptProjectsResult = ApiResponse<ConceptProjectRead[]>;
export type GetConceptProjectResult = ApiResponse<ConceptProjectRead>;
export type CreateConceptProjectResult =
  ApiResponse<ConceptProjectCreateResult>;
export type UpdateConceptProjectResult = ApiResponse<ConceptProjectRead>;

export type ListFunctionProjectsResult = ApiResponse<
  FunctionLevelProjectRead[]
>;
export type GetFunctionProjectResult = ApiResponse<FunctionLevelProjectRead>;
export type ListAssociatedLearningConceptIdsResult = ApiResponse<string[]>;
export type CreateFunctionProjectResult =
  ApiResponse<FunctionProjectCreateResult>;
export type UpdateFunctionProjectResult = ApiResponse<FunctionLevelProjectRead>;

export type ListConceptGroupsResult = ApiResponse<ConceptGroupRead[]>;
export type GetConceptGroupResult = ApiResponse<ConceptGroupRead>;
export type CreateConceptGroupResult = ApiResponse<ConceptGroupRead>;
export type UpdateConceptGroupResult = ApiResponse<ConceptGroupRead>;

export type ListConceptFlagsResult = ApiResponse<ConceptFlagRead[]>;
export type GetConceptFlagResult = ApiResponse<ConceptFlagRead>;
export type CreateConceptFlagResult = ApiResponse<ConceptFlagRead>;
export type UpdateConceptFlagResult = ApiResponse<ConceptFlagRead>;

export type ListLearningConceptsResult = ApiResponse<
  EnrichedLearningConceptRead[]
>;
export type GetLearningConceptResult =
  ApiResponse<LearningConceptWithContentRead>;
export type CreateLearningConceptResult = ApiResponse<LearningConceptRead>;
export type UpdateLearningConceptResult = ApiResponse<LearningConceptRead>;

export type ListLevelsResult = ApiResponse<LevelRead[]>;
export type GetLevelResult = ApiResponse<LevelRead>;
export type CreateLevelResult = ApiResponse<LevelRead>;
export type UpdateLevelResult = ApiResponse<LevelRead>;

export type ListLanguageFunctionsResult = ApiResponse<
  EnrichedLanguageFunctionRead[]
>;
export type GetLanguageFunctionResult =
  ApiResponse<LanguageFunctionWithContentRead>;
export type CreateLanguageFunctionResult = ApiResponse<LanguageFunctionRead>;
export type UpdateLanguageFunctionResult = ApiResponse<LanguageFunctionRead>;

export type ListConceptVersionsResult = ApiResponse<ConceptVersionRead[]>;
export type GetConceptVersionResult = ApiResponse<ConceptVersionRead>;
export type CreateConceptVersionResult = ApiResponse<ConceptVersionRead>;

export type ListFunctionVersionsResult = ApiResponse<FunctionVersionRead[]>;
export type GetFunctionVersionResult = ApiResponse<FunctionVersionRead>;
export type CreateFunctionVersionResult = ApiResponse<FunctionVersionRead>;

// AI Generation Types
export type GenerateLessonResult = ApiResponse<{
  lesson: string;
  description_snapshot: string;
}>;

// AI Graph Search Types
export type GraphSearchNodeType = "lexeme" | "wordform" | "subgloss";
export type GraphSearchResponse = ApiResponse<Record<string, unknown>[]>;

// AI Analyze Types
export type AnalyzeResponse = ApiResponse<Record<string, unknown>[]>;
export type AddWfAnalysisToGraphResult = ApiResponse<null>;
export type AIAnalysis = Record<string, unknown>;

// Import/Export Types
export interface ConceptImportData {
  name: string;
  description: string;
  group_name?: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ConceptExportData extends LearningConceptWithContentRead {}

export type ImportConceptsResult = ApiResponse<{
  imported_concept_ids: string[];
}>;

export type ImportFunctionsResult = ApiResponse<{
  imported_level_ids: string[];
  imported_function_ids: string[];
}>;

export type LoginResult = ApiResponse<void>;

export type UserInfo = ApiResponse<{
  id: string;
  email: string;
  name: string;
  created_at: string;
  updated_at: string;
}>;

// Phrase Project Types
export interface PhraseProjectBase {
  name: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface PhraseProjectCreate extends PhraseProjectBase {}

export interface PhraseProjectUpdate {
  id: string;
  name: string;
}

export interface PhraseProjectRead extends PhraseProjectBase, BaseEntity {}

// Phrase Group Types
export interface PhraseGroupBase {
  project_id: string;
  name: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface PhraseGroupCreate extends PhraseGroupBase {}

export interface PhraseGroupUpdate {
  id: string;
  name?: string;
  order_index?: number;
}

export interface PhraseGroupRead extends PhraseGroupBase, BaseEntity {
  id: string;
  order_index: number;
}

// Phrase Flag Types
export interface PhraseFlagBase {
  project_id: string;
  name: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface PhraseFlagCreate extends PhraseFlagBase {}

export interface PhraseFlagUpdate {
  id: string;
  name: string;
}

export interface PhraseFlagRead extends PhraseFlagBase, BaseEntity {
  id: string;
}

// Language Phrase Types
export interface LanguagePhraseBase {
  project_id: string;
  group_id?: string | null;
  flag_id?: string | null;
}

export interface LanguagePhraseCreate extends LanguagePhraseBase {
  gloss: string;
  linked_words: LinkedWord[];
}

export interface LanguagePhraseContentUpdate {
  gloss: string;
}

export interface LanguagePhraseGroupUpdate {
  group_id?: string | null;
}

export interface LanguagePhraseFlagUpdate {
  flag_id?: string | null;
}

export interface LanguagePhraseUpdateWithOrderIndex {
  order_index?: number | null;
}

export interface LanguagePhraseLinkedWordsUpdate {
  linked_words: LinkedWord[];
}

export interface LanguagePhraseRead extends LanguagePhraseBase, BaseEntity {
  order_index: number;
  gloss: string;
  linked_words: LinkedWord[];
}

// Phrase API Response Types
export type ListPhraseProjectsResult = ApiResponse<PhraseProjectRead[]>;
export type GetPhraseProjectResult = ApiResponse<PhraseProjectRead>;
export type CreatePhraseProjectResult = ApiResponse<PhraseProjectRead>;
export type UpdatePhraseProjectResult = ApiResponse<PhraseProjectRead>;

export type ListPhraseGroupsResult = ApiResponse<PhraseGroupRead[]>;
export type GetPhraseGroupResult = ApiResponse<PhraseGroupRead>;
export type CreatePhraseGroupResult = ApiResponse<PhraseGroupRead>;
export type UpdatePhraseGroupResult = ApiResponse<PhraseGroupRead>;

export type ListPhraseFlagsResult = ApiResponse<PhraseFlagRead[]>;
export type GetPhraseFlagResult = ApiResponse<PhraseFlagRead>;
export type CreatePhraseFlagResult = ApiResponse<PhraseFlagRead>;
export type UpdatePhraseFlagResult = ApiResponse<PhraseFlagRead>;

export type ListLanguagePhrasesResult = ApiResponse<LanguagePhraseRead[]>;
export type GetLanguagePhraseResult = ApiResponse<LanguagePhraseRead>;
export type CreateLanguagePhraseResult = ApiResponse<LanguagePhraseRead>;
export type UpdateLanguagePhraseResult = ApiResponse<LanguagePhraseRead>;

export type ImportPhrasesResult = ApiResponse<{
  imported_phrase_ids: string[];
}>;

// Sentence Project Types
export interface SentenceProjectBase {
  name: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface SentenceProjectCreate extends SentenceProjectBase {}

export interface SentenceProjectUpdate {
  id: string;
  name: string;
}

export interface SentenceProjectRead extends SentenceProjectBase, BaseEntity {}

export interface SentenceProjectCreateResult {
  project: SentenceProjectRead;
}

// Sentence Search Types
export interface SentenceSearchFilters {
  words_wordform?: string;
  words_subgloss?: string;
  words_meaning?: string;
  linked_concept_id?: string;
  linked_topic?: string;
  english_variant?: string;
  arabic_wordform?: string;
  arabic_subgloss?: string;
  arabic_meaning?: string;
}

// Sentence Flag Types
export interface SentenceFlagBase {
  project_id: string;
  name: string;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface SentenceFlagCreate extends SentenceFlagBase {}

export interface SentenceFlagNameUpdate {
  id: string;
  name: string;
}

export interface SentenceFlagRead extends SentenceFlagBase, BaseEntity {
  id: string;
}

// Sentence Types
export interface SentenceBase {
  project_id: string;
  flag_id?: string | null;
}

export interface SentenceCreate extends SentenceBase {
  title: string;
  words: Record<string, unknown>[];
  english_variations: string[];
  arabic_variations: Record<string, unknown>[][];
  dialogs: Record<string, unknown>[];
  external_id: string;
}

export interface SentenceTitleUpdate {
  title: string;
}

export interface SentenceFlagUpdate {
  flag_id?: string | null;
}

export interface SentenceWordsUpdate {
  words: Record<string, unknown>[];
}

export interface SentenceEnglishVariationsUpdate {
  english_variations: string[];
}

export interface SentenceArabicVariationsUpdate {
  arabic_variations: Record<string, unknown>[][];
}

export interface SentenceDialogsUpdate {
  dialogs: Record<string, unknown>[];
}

export interface SentenceExternalIdUpdate {
  external_id: string;
}

export interface SentenceRead extends SentenceBase, BaseEntity {
  title: string;
  words: Record<string, unknown>[];
  english_variations: string[];
  arabic_variations: Record<string, unknown>[][];
  dialogs: Record<string, unknown>[];
  external_id: string | null;
}

export interface SentenceLinkedConceptRead {
  concept_id: string;
  frequency: number;
  title: string;
  subtitle: string | null;
}

export interface SentenceWithContentRead extends SentenceRead {
  flag: SentenceFlagRead | null;
  linked_concepts: SentenceLinkedConceptRead[];
  linked_topics?: string[];
}

// Sentence-Concept Association Types
export interface SentenceConceptAssociationCreate {
  sentence_id: string;
  concept_id: string;
  frequency: number;
}

export interface SentenceConceptAssociationUpdate {
  sentence_id: string;
  concept_id: string;
  frequency: number;
}

export interface SentenceListItem {
  id: string;
  title: string;
  flag_id: string | null;
  flag_name: string | null;
}

// Sentence API Response Types
export type ListSentenceProjectsResult = ApiResponse<SentenceProjectRead[]>;
export type GetSentenceProjectResult = ApiResponse<SentenceProjectRead>;
export type CreateSentenceProjectResult =
  ApiResponse<SentenceProjectCreateResult>;
export type UpdateSentenceProjectResult = ApiResponse<SentenceProjectRead>;

export type ListSentenceFlagsResult = ApiResponse<SentenceFlagRead[]>;
export type GetSentenceFlagResult = ApiResponse<SentenceFlagRead>;
export type CreateSentenceFlagResult = ApiResponse<SentenceFlagRead>;
export type UpdateSentenceFlagResult = ApiResponse<SentenceFlagRead>;

export type ListSentencesResult = ApiResponse<SentenceWithContentRead[]>;
export type ListSentencesMinimalResult = ApiResponse<SentenceListItem[]>;
export type GetSentenceResult = ApiResponse<SentenceWithContentRead>;
export type CreateSentenceResult = ApiResponse<SentenceRead>;
export type UpdateSentenceResult = ApiResponse<SentenceRead>;

export type ImportSentencesResult = ApiResponse<{
  imported_sentence_ids: string[];
}>;

// Sentence Search by Wordform/Subgloss Types
export interface SentenceListTitleByWordform {
  id: string;
  title: string;
  occurrences: number;
}

// Sentence API Response Types for Search
export type ListSentencesByWordformResult = ApiResponse<
  SentenceListTitleByWordform[]
>;
export type ListSentencesBySubglossResult = ApiResponse<
  SentenceListTitleByWordform[]
>;
export type ListSentencesWithUnmatchedLexemesResult = ApiResponse<string[]>;
