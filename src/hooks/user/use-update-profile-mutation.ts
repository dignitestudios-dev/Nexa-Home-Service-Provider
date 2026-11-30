"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useDispatch, useSelector } from "react-redux";

import { CURRENT_USER_QUERY_KEY } from "@/hooks/user/use-current-user-query";
import { persistAuthUser } from "@/lib/auth-session";
import { parseUserProfileFromResponse } from "@/lib/parse-user-profile";
import { toast } from "@/lib/toast";
import {
  userService,
  type UpdateProfilePayload,
} from "@/services/user.service";
import type { RootState } from "@/store/index";
import { singUp } from "@/store/slices/auth-slice";

export const UPDATE_PROFILE_MUTATION_KEY = ["user", "update-profile"] as const;

export function useUpdateProfileMutation() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const currentUser = useSelector((state: RootState) => state.auth.user);

  return useMutation({
    mutationKey: UPDATE_PROFILE_MUTATION_KEY,
    mutationFn: (payload: UpdateProfilePayload) =>
      userService.updateProfile(payload),
    onSuccess: async (response, variables) => {
      let parsedUser = parseUserProfileFromResponse(response);

      if (!parsedUser || !parsedUser.selectedCategories || parsedUser.selectedCategories.length === 0) {
        try {
          const ownResponse = await userService.getOwn();
          const freshUser = parseUserProfileFromResponse(ownResponse);
          if (freshUser) {
            parsedUser = freshUser;
          }
        } catch {
          // fallback to response or existing
        }
      }

      if (parsedUser) {
        queryClient.setQueryData(CURRENT_USER_QUERY_KEY, parsedUser);
        persistAuthUser(parsedUser);
        dispatch(singUp(parsedUser));
      } else if (currentUser) {
        const updatedCategories =
          variables.categoryIDs?.map((id) => {
            const existing = currentUser.selectedCategories?.find(
              (category) => category.id === id,
            );

            return {
              id,
              name: existing?.name ?? "",
            };
          }) ?? currentUser.selectedCategories;

        const updatedUser = {
          ...currentUser,
          name: variables.name ?? currentUser.name,
          phone: variables.phone ?? currentUser.phone,
          overview: variables.overview ?? currentUser.overview,
          selectedCategories: updatedCategories,
        };

        queryClient.setQueryData(CURRENT_USER_QUERY_KEY, updatedUser);
        persistAuthUser(updatedUser);
        dispatch(singUp(updatedUser));
      }

      void queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
      toast.fromApiSuccess(response, "Profile updated successfully.");
    },
    onError: (error) => {
      toast.fromApiError(error, "Unable to update profile. Please try again.");
    },
  });
}
