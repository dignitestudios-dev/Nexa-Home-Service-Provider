export type NotificationMetadata = {
  type: string;
  resourceId: string | null;
  cta: string | null;
  settingKey: string | null;
};

export type AppNotification = {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  metadata: NotificationMetadata | null;
};

export type NotificationPagination = {
  itemsPerPage?: number;
  currentPage?: number;
  totalItems?: number;
  totalPages?: number;
  hasNextPage?: boolean;
};

export type NotificationsResult = {
  notifications: AppNotification[];
  pagination?: NotificationPagination;
};
