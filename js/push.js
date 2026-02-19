import { apiRequest, getPublicConfig } from "./api.js";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    throw new Error("service_worker_not_supported");
  }
  return await navigator.serviceWorker.register("/sw.js");
}

export async function enablePushNotifications() {
  if (!("Notification" in window) || !("PushManager" in window)) {
    throw new Error("push_not_supported");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("notification_permission_denied");
  }

  const cfg = getPublicConfig();
  if (!cfg.vapidPublicKey) {
    throw new Error("missing_vapid_public_key");
  }

  const registration = await registerServiceWorker();
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(cfg.vapidPublicKey),
    });
  }

  await apiRequest("/push/subscribe", {
    method: "POST",
    body: {
      subscription: subscription.toJSON(),
    },
  });

  return subscription;
}

export async function disablePushNotifications() {
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) {
    return;
  }
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    return;
  }

  const endpoint = subscription.endpoint;
  await apiRequest("/push/unsubscribe", {
    method: "POST",
    body: { endpoint },
  });
  await subscription.unsubscribe();
}
