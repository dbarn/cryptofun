import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

import { registerPushToken } from '../api/client';
import { navigationRef } from '../navigation/rootNavigation';
import { useAuthStore } from '../store/authStore';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function extractRecommendationId(response: Notifications.NotificationResponse) {
  const data = response.notification.request.content.data as Record<string, unknown> | undefined;
  const notificationId = data?.recommendationId ?? data?.id;
  return typeof notificationId === 'string' ? notificationId : undefined;
}

export function useNotifications(enabled: boolean) {
  const token = useAuthStore((state) => state.token);
  const [permissionStatus, setPermissionStatus] = useState<Notifications.PermissionStatus>('undetermined');
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let responseSubscription: Notifications.EventSubscription | undefined;

    const handleNotificationResponse = (response: Notifications.NotificationResponse) => {
      const recommendationId = extractRecommendationId(response);
      if (recommendationId && navigationRef.isReady()) {
        navigationRef.navigate('RecommendationDetail', { id: recommendationId });
      }
    };

    const register = async () => {
      try {
        const existingStatus = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus.status;

        if (finalStatus !== 'granted') {
          const requestStatus = await Notifications.requestPermissionsAsync();
          finalStatus = requestStatus.status;
        }

        setPermissionStatus(finalStatus);

        if (finalStatus !== 'granted') {
          return;
        }

        const projectId =
          Constants?.expoConfig?.extra?.eas?.projectId ??
          (Constants as unknown as { easConfig?: { projectId?: string } }).easConfig?.projectId;

        const pushToken = await Notifications.getExpoPushTokenAsync(
          projectId ? { projectId } : undefined,
        );
        setExpoPushToken(pushToken.data);

        if (pushToken.data) {
          await registerPushToken(pushToken.data, Platform.OS, token).catch((error) => {
            console.warn('Failed to register push token', error);
          });
        }

        responseSubscription = Notifications.addNotificationResponseReceivedListener(
          handleNotificationResponse,
        );

        const initialResponse = await Notifications.getLastNotificationResponseAsync();
        if (initialResponse) {
          handleNotificationResponse(initialResponse);
        }
      } catch (error) {
        console.warn('Notification registration failed', error);
      }
    };

    register();

    return () => {
      responseSubscription?.remove();
    };
  }, [enabled, token]);

  return { permissionStatus, expoPushToken };
}
