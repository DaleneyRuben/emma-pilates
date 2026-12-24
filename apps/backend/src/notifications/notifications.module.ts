import { Module } from '@nestjs/common';
import { PRISMA_CLIENT } from '../database/database.module';
import { PrismaClient } from '../generated/prisma/client';
import { SystemIdentityModule } from '../system-identity/system-identity.module';
import type { AuthenticatedPrincipal } from '../system-identity/authentication/resolve-authenticated-principal';
import { listNotifications } from './list-notifications';
import {
  markAllNotificationsRead,
  markNotificationRead,
} from './mark-notification-read';
import {
  NotificationsController,
  notificationList,
  notificationMarkAllRead,
  notificationMarkRead,
  notificationUnreadCount,
} from './notifications.controller';
import {
  DevicesController,
  deviceDeactivation,
  deviceRegistration,
} from './devices/devices.controller';
import { createPrismaAccountDevices } from './devices/prisma-account-devices';
import {
  notificationRecorderProvider,
  notificationsRecorderProvider,
  NOTIFICATION_RECORDER,
  NOTIFICATIONS_RECORDER,
} from './notification-recorder.provider';
import { createNotificationStore } from './prisma-notification-store';
import { readNotificationSubjects } from './prisma-notification-subjects';
import { readResolvedNotices } from './resolved-notices';
import {
  NotificationRemovalController,
  notificationRemove,
  notificationRestore,
} from './notification-removal.controller';
import {
  notificationCutoff,
  removeNotification,
  restoreNotification,
} from './remove-notification';

const notificationStore = Symbol('notificationStore');
const accountDevices = Symbol('accountDevices');

type Store = ReturnType<typeof createNotificationStore>;
type Devices = ReturnType<typeof createPrismaAccountDevices>;

@Module({
  imports: [SystemIdentityModule],
  controllers: [
    NotificationsController,
    NotificationRemovalController,
    DevicesController,
  ],
  exports: [NOTIFICATION_RECORDER, NOTIFICATIONS_RECORDER],
  providers: [
    notificationRecorderProvider,
    notificationsRecorderProvider,
    {
      provide: accountDevices,
      inject: [PRISMA_CLIENT],
      useFactory: (prisma: PrismaClient) => createPrismaAccountDevices(prisma),
    },
    {
      provide: deviceRegistration,
      inject: [accountDevices],
      useFactory: (devices: Devices) => devices.registerCurrentDevice,
    },
    {
      provide: deviceDeactivation,
      inject: [accountDevices],
      useFactory: (devices: Devices) => devices.deactivateCurrentDevice,
    },
    {
      provide: notificationStore,
      inject: [PRISMA_CLIENT],
      useFactory: (prisma: PrismaClient) => createNotificationStore(prisma),
    },
    {
      provide: notificationList,
      inject: [notificationStore, PRISMA_CLIENT],
      useFactory:
        (store: Store, prisma: PrismaClient) =>
        (
          query: { limit: number; cursor: string | null },
          principal: AuthenticatedPrincipal,
        ) =>
          listNotifications(query, {
            principal,
            // Walkthrough n.º 10: a month of notifications, no more.
            findPage: (input) =>
              store.findPage({
                ...input,
                since: notificationCutoff(new Date()),
              }),
            // Walkthrough n.º 11 and 12: what review and feedback notices
            // are about.
            describe: (items) => readNotificationSubjects(prisma, items),
            findResolved: (items) => readResolvedNotices(prisma, items),
          }),
    },
    {
      provide: notificationUnreadCount,
      inject: [notificationStore],
      useFactory: (store: Store) => (principal: AuthenticatedPrincipal) =>
        store.countUnread(principal.accountId, notificationCutoff(new Date())),
    },
    {
      provide: notificationMarkRead,
      inject: [notificationStore],
      useFactory:
        (store: Store) =>
        (
          command: { notificationId: string },
          principal: AuthenticatedPrincipal,
        ) =>
          markNotificationRead(command, {
            principal,
            markRead: (input) => store.markRead(input),
            now: () => new Date(),
          }),
    },
    {
      provide: notificationMarkAllRead,
      inject: [notificationStore],
      useFactory: (store: Store) => (principal: AuthenticatedPrincipal) =>
        markAllNotificationsRead({
          principal,
          markAllRead: (input) => store.markAllRead(input),
          now: () => new Date(),
        }),
    },
    {
      provide: notificationRemove,
      inject: [notificationStore],
      useFactory:
        (store: Store) =>
        (
          command: { notificationId: string },
          principal: AuthenticatedPrincipal,
        ) =>
          removeNotification(command, {
            principal,
            remove: (input) => store.remove(input),
            now: () => new Date(),
          }),
    },
    {
      provide: notificationRestore,
      inject: [notificationStore],
      useFactory:
        (store: Store) =>
        (
          command: { notificationId: string },
          principal: AuthenticatedPrincipal,
        ) =>
          restoreNotification(command, {
            principal,
            restore: (input) => store.restore(input),
            now: () => new Date(),
          }),
    },
  ],
})
export class NotificationsModule {}
