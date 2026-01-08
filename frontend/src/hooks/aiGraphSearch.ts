import { useMutation } from "@tanstack/react-query";
import api from "@/services/api";
import type { GraphSearchNodeType } from "@/types/api";

export const useAiGraphSearch = () => {
  return useMutation({
    mutationFn: async ({
      nodeType,
      searchTerm,
    }: {
      nodeType: GraphSearchNodeType;
      searchTerm: string;
    }) => {
      const res = await api.aiGraphSearch.search(nodeType, searchTerm);
      return res.data;
    },
  });
};
