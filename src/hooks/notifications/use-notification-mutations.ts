"use client";

import type { InfiniteData } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toast } from "@/lib/toast";
import { notificationService } from "@/services/notification.service";
import type { AppNotification, NotificationsResult } from "@/types/notification.types";

import { NOTIFICATIONS_COUNT_QUERY_KEY } from "./use-notification-count-query";
import {
  NOTIFICATIONS_INFINITE_QUERY_KEY,
  NOTIFICATIONS_QUERY_KEY,
} from "./use-notifications-query";

function invalidateNotificationQueries(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
  void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_INFINITE_QUERY_KEY });
  void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_COUNT_QUERY_KEY });
}

function removeNotificationFromCache(
  queryClient: ReturnType<typeof useQueryClient>,
  notificationId: string,
) {
  const id = notificationId.trim();
  if (!id) return;

  queryClient.setQueryData<NotificationsResult>(NOTIFICATIONS_QUERY_KEY, (current) => {
    if (!current) return current;

    return {
      ...current,
      notifications: current.notifications.filter((item) => item.id !== id),
    };
  });

  queryClient.setQueryData<InfiniteData<NotificationsResult>>(
    NOTIFICATIONS_INFINITE_QUERY_KEY,
    (current) => {
      if (!current) return current;

      return {
        ...current,
        pages: current.pages.map((page) => ({
          ...page,
          notifications: page.notifications.filter((item) => item.id !== id),
        })),
      };
    },
  );
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) =>
      notificationService.markAsRead(notificationId),
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_INFINITE_QUERY_KEY });
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_COUNT_QUERY_KEY });

      const previousNotifications = queryClient.getQueryData<{
        notifications: AppNotification[];
      }>(NOTIFICATIONS_QUERY_KEY);
      const previousInfiniteNotifications = queryClient.getQueryData<
        InfiniteData<NotificationsResult>
      >(NOTIFICATIONS_INFINITE_QUERY_KEY);
      const previousCount = queryClient.getQueryData<number>(
        NOTIFICATIONS_COUNT_QUERY_KEY,
      );

      queryClient.setQueryData<{ notifications: AppNotification[] }>(
        NOTIFICATIONS_QUERY_KEY,
        (current) => {
          if (!current) return current;

          return {
            ...current,
            notifications: current.notifications.map((item) =>
              item.id === notificationId ? { ...item, isRead: true } : item,
            ),
          };
        },
      );

      queryClient.setQueryData<InfiniteData<NotificationsResult>>(
        NOTIFICATIONS_INFINITE_QUERY_KEY,
        (current) => {
          if (!current) return current;

          return {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              notifications: page.notifications.map((item) =>
                item.id === notificationId ? { ...item, isRead: true } : item,
              ),
            })),
          };
        },
      );

      queryClient.setQueryData<number>(NOTIFICATIONS_COUNT_QUERY_KEY, (current) =>
        Math.max(0, (current ?? 0) - 1),
      );

      return { previousNotifications, previousInfiniteNotifications, previousCount };
    },
    onError: (error, _notificationId, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(
          NOTIFICATIONS_QUERY_KEY,
          context.previousNotifications,
        );
      }
      if (context?.previousInfiniteNotifications) {
        queryClient.setQueryData(
          NOTIFICATIONS_INFINITE_QUERY_KEY,
          context.previousInfiniteNotifications,
        );
      }
      if (context?.previousCount !== undefined) {
        queryClient.setQueryData(
          NOTIFICATIONS_COUNT_QUERY_KEY,
          context.previousCount,
        );
      }
      toast.fromApiError(error, "Unable to mark notification as read.");
    },
    onSettled: () => {
      invalidateNotificationQueries(queryClient);
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_INFINITE_QUERY_KEY });
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_COUNT_QUERY_KEY });

      const previousNotifications = queryClient.getQueryData<{
        notifications: AppNotification[];
      }>(NOTIFICATIONS_QUERY_KEY);
      const previousInfiniteNotifications = queryClient.getQueryData<
        InfiniteData<NotificationsResult>
      >(NOTIFICATIONS_INFINITE_QUERY_KEY);
      const previousCount = queryClient.getQueryData<number>(
        NOTIFICATIONS_COUNT_QUERY_KEY,
      );

      queryClient.setQueryData<{ notifications: AppNotification[] }>(
        NOTIFICATIONS_QUERY_KEY,
        (current) => {
          if (!current) return current;

          return {
            ...current,
            notifications: current.notifications.map((item) => ({
              ...item,
              isRead: true,
            })),
          };
        },
      );

      queryClient.setQueryData<InfiniteData<NotificationsResult>>(
        NOTIFICATIONS_INFINITE_QUERY_KEY,
        (current) => {
          if (!current) return current;

          return {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              notifications: page.notifications.map((item) => ({
                ...item,
                isRead: true,
              })),
            })),
          };
        },
      );

      queryClient.setQueryData<number>(NOTIFICATIONS_COUNT_QUERY_KEY, 0);

      return { previousNotifications, previousInfiniteNotifications, previousCount };
    },
    onError: (error, _variables, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(
          NOTIFICATIONS_QUERY_KEY,
          context.previousNotifications,
        );
      }
      if (context?.previousInfiniteNotifications) {
        queryClient.setQueryData(
          NOTIFICATIONS_INFINITE_QUERY_KEY,
          context.previousInfiniteNotifications,
        );
      }
      if (context?.previousCount !== undefined) {
        queryClient.setQueryData(
          NOTIFICATIONS_COUNT_QUERY_KEY,
          context.previousCount,
        );
      }
      toast.fromApiError(error, "Unable to mark all notifications as read.");
    },
    onSettled: () => {
      invalidateNotificationQueries(queryClient);
    },
  });
}

export function useClearAllNotificationsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationService.clearAll(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_INFINITE_QUERY_KEY });
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_COUNT_QUERY_KEY });

      const previousNotifications = queryClient.getQueryData<{
        notifications: AppNotification[];
      }>(NOTIFICATIONS_QUERY_KEY);
      const previousInfiniteNotifications = queryClient.getQueryData<
        InfiniteData<NotificationsResult>
      >(NOTIFICATIONS_INFINITE_QUERY_KEY);
      const previousCount = queryClient.getQueryData<number>(
        NOTIFICATIONS_COUNT_QUERY_KEY,
      );

      queryClient.setQueryData(NOTIFICATIONS_QUERY_KEY, { notifications: [] });
      queryClient.setQueryData(NOTIFICATIONS_INFINITE_QUERY_KEY, {
        pages: [{ notifications: [] }],
        pageParams: [1],
      });
      queryClient.setQueryData(NOTIFICATIONS_COUNT_QUERY_KEY, 0);

      return { previousNotifications, previousInfiniteNotifications, previousCount };
    },
    onError: (error, _variables, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(
          NOTIFICATIONS_QUERY_KEY,
          context.previousNotifications,
        );
      }
      if (context?.previousInfiniteNotifications) {
        queryClient.setQueryData(
          NOTIFICATIONS_INFINITE_QUERY_KEY,
          context.previousInfiniteNotifications,
        );
      }
      if (context?.previousCount !== undefined) {
        queryClient.setQueryData(
          NOTIFICATIONS_COUNT_QUERY_KEY,
          context.previousCount,
        );
      }
      toast.fromApiError(error, "Unable to clear notifications.");
    },
    onSettled: () => {
      invalidateNotificationQueries(queryClient);
    },
  });
}

export function useDeleteNotificationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) => {
      const id = notificationId.trim();
      if (!id) {
        return Promise.reject(new Error("Invalid notification id"));
      }

      return notificationService.deleteNotification(id);
    },
    onMutate: async (notificationId) => {
      const id = notificationId.trim();
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_INFINITE_QUERY_KEY });
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_COUNT_QUERY_KEY });

      const previousNotifications = queryClient.getQueryData<NotificationsResult>(
        NOTIFICATIONS_QUERY_KEY,
      );
      const previousInfiniteNotifications = queryClient.getQueryData<
        InfiniteData<NotificationsResult>
      >(NOTIFICATIONS_INFINITE_QUERY_KEY);
      const previousCount = queryClient.getQueryData<number>(
        NOTIFICATIONS_COUNT_QUERY_KEY,
      );

      const deletedNotification =
        previousNotifications?.notifications.find((item) => item.id === id) ??
        previousInfiniteNotifications?.pages
          .flatMap((p) => p.notifications)
          .find((item) => item.id === id);

      removeNotificationFromCache(queryClient, id);

      if (deletedNotification && !deletedNotification.isRead) {
        queryClient.setQueryData<number>(NOTIFICATIONS_COUNT_QUERY_KEY, (current) =>
          Math.max(0, (current ?? 0) - 1),
        );
      }

      return {
        previousNotifications,
        previousInfiniteNotifications,
        previousCount,
        id,
      };
    },
    onSuccess: (_data, notificationId) => {
      removeNotificationFromCache(queryClient, notificationId);
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_COUNT_QUERY_KEY });
    },
    onError: (error, notificationId, context) => {
      if (context?.previousNotifications) {
        queryClient.setQueryData(
          NOTIFICATIONS_QUERY_KEY,
          context.previousNotifications,
        );
      }
      if (context?.previousInfiniteNotifications) {
        queryClient.setQueryData(
          NOTIFICATIONS_INFINITE_QUERY_KEY,
          context.previousInfiniteNotifications,
        );
      }
      if (context?.previousCount !== undefined) {
        queryClient.setQueryData(
          NOTIFICATIONS_COUNT_QUERY_KEY,
          context.previousCount,
        );
      }
      toast.fromApiError(error, "Unable to delete notification.");
    },
  });
}
