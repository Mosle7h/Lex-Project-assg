// src/services/lexiconProjects.ts
import { apiClient, queryKeys } from "./api_client";

export const lexiconProjects = {
  // Projects
  list: () => apiClient.get("/lexicon/projects"),
  get: (projectId: string) => apiClient.get(`/lexicon/projects/${projectId}`),
  create: (payload: any) => apiClient.post("/lexicon/projects", payload),
  update: (projectId: string, payload: any) =>
    apiClient.put(`/lexicon/projects/${projectId}`, payload),
  delete: (projectId: string) => apiClient.delete(`/lexicon/projects/${projectId}`),

  // Roots
  listRootsByProject: (projectId: string) =>
    apiClient.get(`/lexicon/roots/by-project/${projectId}`),
  createRoot: (payload: any) => apiClient.post("/lexicon/roots", payload),
  getRoot: (rootId: string) => apiClient.get(`/lexicon/roots/${rootId}`),
  updateRoot: (rootId: string, payload: any) =>
    apiClient.put(`/lexicon/roots/${rootId}`, payload),
  deleteRoot: (rootId: string) => apiClient.delete(`/lexicon/roots/${rootId}`),

  // Lexemes
  listLexemesByRoot: (rootId: string) =>
    apiClient.get(`/lexicon/lexemes/by-root/${rootId}`),
  createLexeme: (payload: any) => apiClient.post("/lexicon/lexemes", payload),
  getLexeme: (lexemeId: string) => apiClient.get(`/lexicon/lexemes/${lexemeId}`),
  updateLexeme: (lexemeId: string, payload: any) =>
    apiClient.put(`/lexicon/lexemes/${lexemeId}`, payload),
  deleteLexeme: (lexemeId: string) => apiClient.delete(`/lexicon/lexemes/${lexemeId}`),

  // Inflections
  listInflectionsByLexeme: (lexemeId: string) =>
    apiClient.get(`/lexicon/inflections/by-lexeme/${lexemeId}`),
  createInflection: (payload: any) => apiClient.post("/lexicon/inflections", payload),
  getInflection: (inflectionId: string) =>
    apiClient.get(`/lexicon/inflections/${inflectionId}`),
  updateInflection: (inflectionId: string, payload: any) =>
    apiClient.put(`/lexicon/inflections/${inflectionId}`, payload),
  deleteInflection: (inflectionId: string) =>
    apiClient.delete(`/lexicon/inflections/${inflectionId}`),

  // Import Maknuune TSV
  importMaknuune: (projectId: string, formData: FormData) =>
    apiClient.post(`/lexicon/projects/${projectId}/import/maknuune`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};

export const lexiconQueryKeys = {
  projects: () => [...queryKeys.base(), "lexiconProjects"] as const,
  project: (projectId: string) => [...lexiconQueryKeys.projects(), projectId] as const,
  roots: (projectId: string) => [...lexiconQueryKeys.project(projectId), "roots"] as const,
  lexemes: (rootId: string) => [...queryKeys.base(), "lexiconRoots", rootId, "lexemes"] as const,
  inflections: (lexemeId: string) =>
    [...queryKeys.base(), "lexiconLexemes", lexemeId, "inflections"] as const,
};
