"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";

import { getAuthTokenCookie } from "@/lib/auth-session";
import { parseNotificationsFromResponse } from "@/lib/parse-notifications-response";
import { notificationService } from "@/services/notification.service";
import type { RootState } from "@/store/index";
import type { NotificationsResult } from "@/types/notification.types";

export const NOTIFICATIONS_QUERY_KEY = ["notifications", "me"] as const;
export const NOTIFICATIONS_INFINITE_QUERY_KEY = ["notifications", "me", "infinite"] as const;

export const NOTIFICATIONS_PAGE_LIMIT = 10;

export function useNotificationsQuery(enabled = true) {
  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated,
  );
  const hasToken = Boolean(getAuthTokenCookie());

  return useQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: async () => {
      const response = await notificationService.getMyNotifications({
        page: 1,
        limit: NOTIFICATIONS_PAGE_LIMIT,
      });
      return parseNotificationsFromResponse(response);
    },
    enabled: (hasToken || isAuthenticated) && enabled,
  });
}

export function useInfiniteNotificationsQuery(enabled = true) {
  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated,
  );
  const hasToken = Boolean(getAuthTokenCookie());

  return useInfiniteQuery<NotificationsResult>({
    queryKey: NOTIFICATIONS_INFINITE_QUERY_KEY,
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      const page = typeof pageParam === "number" ? pageParam : 1;
      const response = await notificationService.getMyNotifications({
        page,
        limit: NOTIFICATIONS_PAGE_LIMIT,
      });
      return parseNotificationsFromResponse(response);
    },
    getNextPageParam: (lastPage, allPages) => {
      const lastPageCount = lastPage.notifications.length;
      // If the last page returned fewer items than the limit, we reached the end
      if (lastPageCount < NOTIFICATIONS_PAGE_LIMIT) {
        return undefined;
      }

      // If backend gave explicit pagination info
      if (lastPage.pagination?.hasNextPage !== undefined) {
        if (!lastPage.pagination.hasNextPage) return undefined;
      }
      if (
        lastPage.pagination?.totalPages !== undefined &&
        allPages.length >= lastPage.pagination.totalPages
      ) {
        return undefined;
      }

      return allPages.length + 1;
    },
    enabled: (hasToken || isAuthenticated) && enabled,
  });
}
