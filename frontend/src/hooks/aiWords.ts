import { useMutation } from "@tanstack/react-query";
import api from "@/services/api";
import type { AIAnalysis } from "@/types/api";

export const useAnalyzeWord = () => {
  return useMutation({
    mutationFn: async (word: string) => {
      const res = await api.aiAnalyzeApi.analyze(word);
      return res.data as AIAnalysis[];
    },
  });
};

export const useAddWfAnalysisToGraph = () => {
  return useMutation({
    mutationFn: async ({
      analysis,
      subgloss,
    }: {
      analysis: AIAnalysis;
      subgloss: string;
    }) => {
      const res = await api.aiWordformApi.addWfAnalysisToGraph(
        analysis,
        subgloss
      );
      return res.data; // null on success
    },
  });
};
