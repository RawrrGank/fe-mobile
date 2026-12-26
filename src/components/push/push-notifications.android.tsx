import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { router, usePathname, useRootNavigationState } from "expo-router";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { notificationTarget, notifications, notificationTypes } from "@/services/notifications";
import { http, useMock } from "@/services/http";
import { useOutletStore } from "@/store/outlet-store";
import { isCashier, useAuthStore, withSession } from "@/store/session-store";

const CHANNEL = "merchant";
const config = Constants.expoConfig?.extra;
const path = config?.pushRegistrationPath;
const registrationPath = typeof path === "string" && /^\/(?:[\w-]+\/)*[\w-]+$/.test(path) ? path : "/notifications/devices";

export function PushNotifications() {
  if (useMock || !config?.firebaseConfigured
    || Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  return <AndroidPush registrationPath={registrationPath} />;
}

function AndroidPush({ registrationPath }: { registrationPath: string }) {
  const user = useAuthStore((session) => session.user);
  const ownerId = !isCashier(user) ? user?.id : undefined;
  const pathname = usePathname();
  const navigationKey = useRootNavigationState()?.key;
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<Notifications.NotificationResponse | null>(null);

  useEffect(() => {
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const { user: active } = useAuthStore.getState();
        const data = notification.request.content.data;
        // Saat aplikasi terbuka, feed pembayaran mengikuti pengaturan banner dan suara pengguna.
        const show = !!active?.id && !isCashier(active)
          && active.id === data?.recipientUserId && data?.type !== "PAYMENT_RECEIVED";
        return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
      },
    });
    return () => Notifications.setNotificationHandler(null);
  }, []);

  useEffect(() => {
    if (!ownerId) return;

    let cancelled = false;
    let running = false;
    let requested: string | undefined;
    let registered: string | undefined;
    let mayAsk = true;
    let cleared = false;

    async function sync() {
      if (running || cancelled) return;
      running = true;
      const pendingToken = requested;
      requested = undefined;
      try {
        await Notifications.setNotificationChannelAsync(CHANNEL, {
          name: "Wondr Merchant",
          importance: AndroidImportance.HIGH,
        });
        let permission = await Notifications.getPermissionsAsync();
        if (cancelled) return;
        if (!permission.granted && permission.canAskAgain && mayAsk) {
          mayAsk = false;
          permission = await Notifications.requestPermissionsAsync();
        }
        if (cancelled) return;
        if (!permission.granted) {
          if (!cleared) {
            await withSession((bearer) => http(registrationPath, { method: "DELETE", token: bearer }));
            registered = undefined;
            cleared = true;
          }
          return;
        }
        cleared = false;
        const token = pendingToken ?? (await Notifications.getDevicePushTokenAsync()).data;
        if (typeof token !== "string" || !token || token === registered || cancelled) return;

        await withSession(async (bearer) => {
          if (cancelled || useAuthStore.getState().user?.id !== ownerId) return;
          await http<void>(registrationPath, {
            method: "POST", token: bearer, body: { token, platform: "ANDROID" },
          });
        });
        registered = token;
      } catch {
        // Push registration is retried on foreground or token rotation.
      } finally {
        running = false;
        if (requested && requested !== registered) void sync();
      }
    }

    const token = Notifications.addPushTokenListener((updated) => {
      if (typeof updated.data !== "string") return;
      requested = updated.data;
      void sync();
    });
    const state = AppState.addEventListener("change", (next) => {
      if (next === "active") void sync();
    });
    const received = Notifications.addNotificationReceivedListener((notification) => {
      const { recipientUserId, type } = notification.request.content.data ?? {};
      if (type === "OUTLET_CHANGED" && recipientUserId === ownerId && useAuthStore.getState().user?.id === ownerId) {
        useOutletStore.getState().invalidate();
      }
    });
    void sync();
    return () => {
      cancelled = true;
      received.remove();
      token.remove();
      state.remove();
    };
  }, [ownerId, registrationPath]);

  useEffect(() => {
    if (!response || response === handled.current || !navigationKey || !user
      || pathname === "/" || pathname === "/login" || pathname === "/forgot-password") return;

    handled.current = response;
    Notifications.clearLastNotificationResponse();
    if (!ownerId || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { recipientUserId, type, link, notificationId, paymentId } = response.notification.request.content.data ?? {};
    if (recipientUserId !== ownerId) return;
    const knownType = notificationTypes.find((candidate) => candidate === type);
    if (!knownType) return;
    if (typeof notificationId === "string" && notificationId) {
      void notifications.read(notificationId).catch(() => undefined);
    }
    const target = notificationTarget({
      type: knownType,
      link: typeof link === "string" ? link : null,
      paymentId: typeof paymentId === "string" ? paymentId : null,
    });
    if (target) router.push(target);
  }, [navigationKey, ownerId, pathname, response, user]);

  return null;
}
