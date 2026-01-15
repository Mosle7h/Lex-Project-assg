// src/hooks/lexiconProjects.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { lexiconProjects } from "@/services/lexiconProjects";

// Local query keys
const keys = {
  projects: ["lexiconProjects"] as const,
  project: (projectId: string) => ["lexiconProject", projectId] as const,

  roots: (projectId: string) => ["lexiconRoots", projectId] as const,
  lexemes: (rootId: string) => ["lexiconLexemes", rootId] as const,
  inflections: (lexemeId: string) => ["lexiconInflections", lexemeId] as const,
};

// -------- Project ----------
export function useLexiconProject(projectId: string) {
  return useQuery({
    queryKey: keys.project(projectId),
    queryFn: async () => (await lexiconProjects.get(projectId)).data,
    enabled: !!projectId,
  });
}

// -------- Roots ----------
export function useLexiconRoots(projectId: string) {
  return useQuery({
    queryKey: keys.roots(projectId),
    queryFn: async () => (await lexiconProjects.listRoots(projectId)).data,
    enabled: !!projectId,
  });
}

export function useRootLexemes(rootId?: string) {
  return useQuery({
    queryKey: rootId ? keys.lexemes(rootId) : ["lexiconLexemes", "none"],
    queryFn: async () => {
      if (!rootId) return [];
      return (await lexiconProjects.listLexemes(rootId)).data;
    },
    enabled: !!rootId,
  });
}

export function useLexemeInflections(lexemeId?: string) {
  return useQuery({
    queryKey: lexemeId ? keys.inflections(lexemeId) : ["lexiconInflections", "none"],
    queryFn: async () => {
      if (!lexemeId) return [];
      return (await lexiconProjects.listInflections(lexemeId)).data;
    },
    enabled: !!lexemeId,
  });
}

// -------- Roots mutations ----------
export function useCreateRoot(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { root: string }) =>
      lexiconProjects.createRoot(projectId, payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.roots(projectId) });
    },
  });
}

export function useUpdateRoot(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { rootId: string; payload: { root?: string } }) =>
      lexiconProjects.updateRoot(args.rootId, args.payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.roots(projectId) });
    },
  });
}

export function useDeleteRoot(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rootId: string) => lexiconProjects.deleteRoot(rootId),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.roots(projectId) });
    },
  });
}

// -------- Lexemes mutations ----------
export function useCreateLexeme(rootId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      lemma: string;
      pos?: string;
      gloss?: string;
      gloss_msa?: string;
    }) => lexiconProjects.createLexeme(rootId, payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.lexemes(rootId) });
    },
  });
}

export function useUpdateLexeme(rootId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: {
      lexemeId: string;
      payload: { lemma?: string; pos?: string; gloss?: string; gloss_msa?: string };
    }) => lexiconProjects.updateLexeme(args.lexemeId, args.payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.lexemes(rootId) });
    },
  });
}

export function useDeleteLexeme(rootId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (lexemeId: string) => lexiconProjects.deleteLexeme(lexemeId),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.lexemes(rootId) });
    },
  });
}

// -------- Inflections mutations ----------
export function useCreateInflection(lexemeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      form: string;
      analysis?: string;
      features?: string;
      pronunciation?: string;
    }) => lexiconProjects.createInflection(lexemeId, payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.inflections(lexemeId) });
    },
  });
}

export function useUpdateInflection(lexemeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: {
      inflectionId: string;
      payload: { form?: string; analysis?: string; features?: string; pronunciation?: string };
    }) => lexiconProjects.updateInflection(args.inflectionId, args.payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.inflections(lexemeId) });
    },
  });
}

export function useDeleteInflection(lexemeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (inflectionId: string) =>
      lexiconProjects.deleteInflection(inflectionId),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.inflections(lexemeId) });
    },
  });
}
