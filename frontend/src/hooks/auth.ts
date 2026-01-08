import { queryClient } from "@/integrations/tanstack-query/provider";
import api, { authApi, queryKeys } from "@/services/api";
import { AuthenticationError } from "@/services/api_client";
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

export function isAuthenticatedQuery() {
  return queryOptions({
    queryKey: queryKeys.auth,
    queryFn: async () => {
      try {
        const userInfo = (await api.user.getUserInfo()).data;
        queryClient.setQueryData(queryKeys.user, userInfo);
        return true;
      } catch (error) {
        if (error instanceof AuthenticationError) {
          // Clear auth state and re-throw for router to handle
          queryClient.setQueryData(queryKeys.auth, false);
          queryClient.removeQueries({ queryKey: queryKeys.user });
          throw error;
        }
        return false;
      }
    },
    staleTime: Infinity,
  });
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      const response = await authApi.login(data.email, data.password);
      return response;
    },
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.auth, true);
    },
    onError: () => {
      toast.error("Invalid login credentials");
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const response = await authApi.logout();
      return response;
    },
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.auth, false);
      queryClient.clear();
    },
  });
}
