import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../services/api";

export const useJobs = (params) => useQuery({
  queryKey: ["jobs", params],
  queryFn: async () => (await api.get("/jobs", { params })).data
});
export const useFeed = () => useQuery({
  queryKey: ["feed"],
  queryFn: async () => (await api.get("/posts")).data
});
export const useMyProfile = () => useQuery({
  queryKey: ["profile", "me"],
  queryFn: async () => (await api.get("/profiles/me")).data
});
export const useNotifications = () => useQuery({
  queryKey: ["notifications"],
  queryFn: async () => (await api.get("/notifications")).data
});
export const useApiMutation = (mutationFn, invalidate = []) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => invalidate.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }))
  });
};
