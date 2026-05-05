import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { LocalNotifications } from "@capacitor/local-notifications";
import { DEFAULT_SETTINGS, mergeSettingsWithDefaults } from "../data/defaults";
import { useLocalStorage } from "../hooks/useLocalStorage";
import {
  buildNativeReminderNotifications,
  buildNotificationIdsForItem,
  cancelNotificationsByIds,
  clearDeliveredNotificationsForOccurrence,
  ensureReminderChannel
} from "../services/nativeNotifications";
import { getPlatformLabel, isNativeAndroidApp, isNativeApp } from "../services/platform";
import {
  openSharedTrackerSession,
  saveSharedTrackerState
} from "../services/trackerApi";
import { getDateKey } from "../utils/dateTime";
import {
  buildTodaySchedule,
  enrichScheduleItems,
  getLatestActionsByOccurrence,
  getMostRecentGiven,
  splitDashboardSections
} from "../utils/schedule";

const TrackerContext = createContext(null);
const DEFAULT_API_BASE_URL = import.meta.env.VITE_DEFAULT_API_BASE_URL ?? "";
const DEFAULT_CONNECTION = {
  mode: "local",
  shareId: "",
  accessCode: "",
  apiBaseUrl: DEFAULT_API_BASE_URL,
  status: "local-only",
  lastSyncedAt: null,
  error: "",
  isOnlineReady: false
};
const CLOCK_REFRESH_MS = 15 * 1000;
const DEFAULT_DEVICE_PREFERENCES = {
  keepScreenAwake: false
};

function createMedicationDraft(overrides = {}) {
  return {
    id:
      globalThis.crypto?.randomUUID?.() ??
      `med-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name: "",
    dose: "",
    instructions: "",
    frequencyLabel: "Once daily",
    enabled: true,
    scheduleMode: "absolute",
    relativeAnchors: [],
    times: ["09:00"],
    ...overrides
  };
}

export function TrackerProvider({ children }) {
  const nativeApp = isNativeApp();
  const nativeAndroidApp = isNativeAndroidApp();
  const platformLabel = getPlatformLabel();
  const [settings, setSettings] = useLocalStorage(
    "baby-med-track-settings",
    DEFAULT_SETTINGS
  );
  const [actions, setActions] = useLocalStorage("baby-med-track-actions", []);
  const [connection, setConnection] = useLocalStorage(
    "baby-med-track-connection",
    DEFAULT_CONNECTION
  );
  const [devicePreferences, setDevicePreferences] = useLocalStorage(
    "baby-med-track-device-preferences",
    DEFAULT_DEVICE_PREFERENCES
  );
  const [pendingUndoAction, setPendingUndoAction] = useState(null);
  const [now, setNow] = useState(new Date());
  const [isSyncing, setIsSyncing] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isStandalone, setIsStandalone] = useState(() =>
    nativeApp
      ? true
      : typeof window !== "undefined"
      ? window.matchMedia?.("(display-mode: standalone)")?.matches ?? false
      : false
  );
  const [installPromptAvailable, setInstallPromptAvailable] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(() => {
    if (nativeApp) {
      return "prompt";
    }

    if (typeof Notification === "undefined") {
      return "unsupported";
    }

    return Notification.permission;
  });
  const [exactAlarmPermission, setExactAlarmPermission] = useState(
    nativeAndroidApp ? "prompt" : "granted"
  );
  const [audioReady, setAudioReady] = useState(false);
  const skipSyncRef = useRef(0);
  const hasAttemptedReconnectRef = useRef(false);
  const audioContextRef = useRef(null);
  const alarmIntervalRef = useRef(null);
  const reminderHistoryRef = useRef({});
  const browserNotificationRef = useRef({});
  const installPromptRef = useRef(null);
  const wakeLockRef = useRef(null);

  const effectiveSettings = useMemo(
    () => mergeSettingsWithDefaults(settings),
    [settings]
  );
  const effectiveConnection = useMemo(
    () => ({
      ...DEFAULT_CONNECTION,
      ...connection
    }),
    [connection]
  );
  const wakeLockSupported =
    typeof navigator !== "undefined" && Boolean(navigator.wakeLock?.request);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), CLOCK_REFRESH_MS);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (nativeApp || typeof window === "undefined") {
      return undefined;
    }

    const mediaQuery = window.matchMedia?.("(display-mode: standalone)");

    function syncStandaloneMode() {
      setIsStandalone(mediaQuery?.matches ?? false);
    }

    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      installPromptRef.current = event;
      setInstallPromptAvailable(true);
    }

    function handleAppInstalled() {
      installPromptRef.current = null;
      setInstallPromptAvailable(false);
      setIsStandalone(true);
    }

    syncStandaloneMode();
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    mediaQuery?.addEventListener?.("change", syncStandaloneMode);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      mediaQuery?.removeEventListener?.("change", syncStandaloneMode);
    };
  }, []);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.serviceWorker) {
      return undefined;
    }

    function handleServiceWorkerMessage(event) {
      if (event.data?.type === "open-route" && event.data.url) {
        window.location.assign(event.data.url);
      }
    }

    navigator.serviceWorker.addEventListener("message", handleServiceWorkerMessage);

    return () => {
      navigator.serviceWorker.removeEventListener(
        "message",
        handleServiceWorkerMessage
      );
    };
  }, []);

  useEffect(() => {
    if (!nativeApp) {
      return undefined;
    }

    let actionListener;

    async function prepareNativeNotifications() {
      await ensureReminderChannel();

      const permissionStatus = await LocalNotifications.checkPermissions();
      setNotificationPermission(permissionStatus.display);

      if (nativeAndroidApp) {
        const exactAlarmStatus =
          await LocalNotifications.checkExactNotificationSetting().catch(() => ({
            exact_alarm: "granted"
          }));
        setExactAlarmPermission(exactAlarmStatus.exact_alarm);
      }
    }

    prepareNativeNotifications();

    LocalNotifications.addListener(
      "localNotificationActionPerformed",
      (notificationAction) => {
        const route = notificationAction.notification.extra?.route ?? "/";
        window.location.assign(route);
      }
    ).then((listenerHandle) => {
      actionListener = listenerHandle;
    });

    return () => {
      actionListener?.remove();
    };
  }, [nativeAndroidApp, nativeApp]);

  useEffect(() => {
    if (
      hasAttemptedReconnectRef.current ||
      effectiveConnection.mode !== "shared" ||
      !effectiveConnection.shareId ||
      !effectiveConnection.accessCode
    ) {
      return;
    }

    hasAttemptedReconnectRef.current = true;
    connectToSharedTracker({
      shareId: effectiveConnection.shareId,
      accessCode: effectiveConnection.accessCode,
      apiBaseUrl: effectiveConnection.apiBaseUrl,
      createIfMissing: false,
      silent: true
    });
  }, [
    effectiveConnection.accessCode,
    effectiveConnection.apiBaseUrl,
    effectiveConnection.mode,
    effectiveConnection.shareId
  ]);

  const todayKey = getDateKey(now);

  const latestActions = useMemo(
    () => getLatestActionsByOccurrence(actions),
    [actions]
  );

  const todaySchedule = useMemo(
    () => buildTodaySchedule(todayKey, effectiveSettings),
    [effectiveSettings, todayKey]
  );

  const todayItems = useMemo(
    () => enrichScheduleItems(todaySchedule, latestActions, now),
    [todaySchedule, latestActions, now]
  );

  const dashboardSections = useMemo(
    () => splitDashboardSections(todayItems),
    [todayItems]
  );

  const completedToday = useMemo(
    () =>
      todayItems
        .filter((item) => item.latestAction?.status === "given")
        .sort((left, right) => left.scheduledAt - right.scheduledAt),
    [todayItems]
  );

  const nextDueItem = useMemo(
    () =>
      todayItems
        .filter((item) => !item.isComplete)
        .sort((left, right) => left.scheduledAt - right.scheduledAt)[0] ?? null,
    [todayItems]
  );

  const lastFeedAction = useMemo(
    () => getMostRecentGiven(actions, "feed"),
    [actions]
  );

  const lastMedicationAction = useMemo(
    () => getMostRecentGiven(actions, "medication"),
    [actions]
  );

  const activeReminderItems = useMemo(() => {
    const notifyBeforeMinutes =
      effectiveSettings.reminderSettings.notifyBeforeMinutes ?? 0;
    const thresholdTime = now.getTime() + notifyBeforeMinutes * 60 * 1000;

    return todayItems.filter(
      (item) => !item.isComplete && item.scheduledAt.getTime() <= thresholdTime
    );
  }, [effectiveSettings.reminderSettings.notifyBeforeMinutes, now, todayItems]);
  const currentMinuteKey = useMemo(
    () => Math.floor(now.getTime() / 60000),
    [now]
  );
  const incompleteTodayItems = useMemo(
    () => todaySchedule.filter((item) => !latestActions[item.id]),
    [latestActions, todaySchedule]
  );
  const allTodayNotificationIds = useMemo(
    () => todaySchedule.flatMap((item) => buildNotificationIdsForItem(item)),
    [todaySchedule]
  );

  function updateSettings(updater) {
    setSettings((currentSettings) =>
      typeof updater === "function"
        ? updater(mergeSettingsWithDefaults(currentSettings))
        : updater
    );
  }

  function markItem(item, status, notes = "") {
    const action = {
      id:
        globalThis.crypto?.randomUUID?.() ??
        `action-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      occurrenceId: item.id,
      itemId: item.itemId,
      itemType: item.itemType,
      name: item.name,
      dose: item.dose,
      scheduledFor: item.scheduledAt.toISOString(),
      dateKey: getDateKey(item.scheduledAt),
      status,
      notes: notes.trim(),
      actionAt: new Date().toISOString()
    };

    setActions((currentActions) => [...currentActions, action]);
    setPendingUndoAction(action);

    if (nativeApp) {
      cancelNotificationsByIds(buildNotificationIdsForItem(item)).catch(() => {});
      clearDeliveredNotificationsForOccurrence(item.id).catch(() => {});
    }
  }

  function undoLastAction() {
    if (!pendingUndoAction) {
      return;
    }

    setActions((currentActions) =>
      currentActions.filter((action) => action.id !== pendingUndoAction.id)
    );
    setPendingUndoAction(null);
  }

  function saveMedication(updatedMedication) {
    updateSettings((currentSettings) => ({
      ...currentSettings,
      medications: currentSettings.medications.map((medication) =>
        medication.id === updatedMedication.id ? updatedMedication : medication
      )
    }));
  }

  function addMedication(newMedication) {
    updateSettings((currentSettings) => ({
      ...currentSettings,
      medications: [...currentSettings.medications, newMedication]
    }));
  }

  function deleteMedication(id) {
    updateSettings((currentSettings) => ({
      ...currentSettings,
      medications: currentSettings.medications.filter(
        (medication) => medication.id !== id
      )
    }));
  }

  function saveFeedSettings(feedSettings) {
    updateSettings((currentSettings) => ({
      ...currentSettings,
      feedSettings
    }));
  }

  function saveHandoffNotes(handoffNotes) {
    updateSettings((currentSettings) => ({
      ...currentSettings,
      handoffNotes
    }));
  }

  async function connectToSharedTracker({
    shareId,
    accessCode,
    apiBaseUrl,
    createIfMissing = false,
    silent = false
  }) {
    try {
      setIsConnecting(true);

      const payload = await openSharedTrackerSession({
        shareId,
        accessCode,
        apiBaseUrl: apiBaseUrl ?? effectiveConnection.apiBaseUrl,
        createIfMissing,
        initialState: {
          settings: effectiveSettings,
          actions
        }
      });

      skipSyncRef.current = 2;
      setSettings(mergeSettingsWithDefaults(payload.settings ?? DEFAULT_SETTINGS));
      setActions(payload.actions ?? []);
      setConnection({
        mode: "shared",
        shareId: payload.shareId,
        accessCode,
        apiBaseUrl:
          apiBaseUrl ?? effectiveConnection.apiBaseUrl ?? DEFAULT_API_BASE_URL,
        status: "connected",
        lastSyncedAt: payload.updatedAt ?? new Date().toISOString(),
        error: "",
        isOnlineReady: true
      });

      return { ok: true };
    } catch (error) {
      setConnection((currentConnection) => ({
        ...currentConnection,
        mode: currentConnection.mode === "shared" ? "shared" : "local",
        status: currentConnection.mode === "shared" ? "error" : "local-only",
        error: error.message,
        isOnlineReady: false
      }));

      if (!silent) {
        return { ok: false, error: error.message };
      }
    } finally {
      setIsConnecting(false);
    }

    return { ok: false };
  }

  function switchToLocalMode() {
    setConnection({
      ...DEFAULT_CONNECTION
    });
  }

  async function refreshSharedTracker() {
    if (
      effectiveConnection.mode !== "shared" ||
      !effectiveConnection.shareId ||
      !effectiveConnection.accessCode
    ) {
      return { ok: false, error: "Shared tracker is not connected." };
    }

    return connectToSharedTracker({
      shareId: effectiveConnection.shareId,
      accessCode: effectiveConnection.accessCode,
      apiBaseUrl: effectiveConnection.apiBaseUrl,
      createIfMissing: false,
      silent: false
    });
  }

  useEffect(() => {
    if (
      effectiveConnection.mode !== "shared" ||
      !effectiveConnection.isOnlineReady
    ) {
      return;
    }

    if (skipSyncRef.current > 0) {
      skipSyncRef.current -= 1;
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        setIsSyncing(true);
        const payload = await saveSharedTrackerState({
          shareId: effectiveConnection.shareId,
          accessCode: effectiveConnection.accessCode,
          apiBaseUrl: effectiveConnection.apiBaseUrl,
          settings: effectiveSettings,
          actions
        });

        setConnection((currentConnection) => ({
          ...currentConnection,
          status: "connected",
          lastSyncedAt: payload.updatedAt ?? new Date().toISOString(),
          error: "",
          isOnlineReady: true
        }));
      } catch (error) {
        setConnection((currentConnection) => ({
          ...currentConnection,
          status: "error",
          error: error.message,
          isOnlineReady: false
        }));
      } finally {
        setIsSyncing(false);
      }
    }, 700);

    return () => window.clearTimeout(timeoutId);
  }, [
    actions,
    effectiveConnection.accessCode,
    effectiveConnection.apiBaseUrl,
    effectiveConnection.isOnlineReady,
    effectiveConnection.mode,
    effectiveConnection.shareId,
    effectiveSettings,
    settings
  ]);

  useEffect(() => {
    if (nativeApp) {
      return;
    }

    const activeReminderIds = new Set(activeReminderItems.map((item) => item.id));

    Object.entries(browserNotificationRef.current).forEach(([key, notification]) => {
      if (!activeReminderIds.has(key)) {
        notification?.close?.();
        delete browserNotificationRef.current[key];
        delete reminderHistoryRef.current[key];
      }
    });

    navigator.serviceWorker?.ready
      .then((registration) => registration.getNotifications())
      .then((notifications) => {
        notifications.forEach((notification) => {
          if (
            notification.tag &&
            !activeReminderIds.has(notification.tag)
          ) {
            notification.close();
          }
        });
      })
      .catch(() => {
        // Some browsers do not support notification lookup; the in-app
        // reminder state still clears immediately when the item is checked off.
      });
  }, [activeReminderItems]);

  useEffect(() => {
    let cancelled = false;

    async function syncWakeLock() {
      if (!devicePreferences.keepScreenAwake) {
        if (wakeLockRef.current) {
          await wakeLockRef.current.release().catch(() => {});
          wakeLockRef.current = null;
          setWakeLockActive(false);
        }
        return;
      }

      if (!wakeLockSupported || document.visibilityState !== "visible") {
        return;
      }

      try {
        const wakeLock = await navigator.wakeLock.request("screen");

        if (cancelled) {
          await wakeLock.release().catch(() => {});
          return;
        }

        wakeLockRef.current = wakeLock;
        setWakeLockActive(true);
        wakeLock.addEventListener("release", () => {
          if (wakeLockRef.current === wakeLock) {
            wakeLockRef.current = null;
            setWakeLockActive(false);
          }
        });
      } catch {
        // Wake lock support varies by browser and power state.
        setWakeLockActive(false);
      }
    }

    function handleVisibilityChange() {
      syncWakeLock();
    }

    syncWakeLock();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [devicePreferences.keepScreenAwake]);

  useEffect(() => {
    if (nativeApp || !effectiveSettings.reminderSettings.enabled) {
      return;
    }

    const repeatMs =
      Math.max(1, effectiveSettings.reminderSettings.repeatMinutes) * 60 * 1000;

    activeReminderItems.forEach((item) => {
      const lastAlertAt = reminderHistoryRef.current[item.id];
      const shouldAlert =
        !lastAlertAt || now.getTime() - lastAlertAt >= repeatMs;

      if (!shouldAlert) {
        return;
      }

      reminderHistoryRef.current[item.id] = now.getTime();

      if (
        effectiveSettings.reminderSettings.browserNotificationsEnabled &&
        notificationPermission === "granted"
      ) {
        showBrowserReminder(item);
      }

      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([250, 150, 250]);
      }
    });
  }, [
    activeReminderItems,
    effectiveSettings.reminderSettings.browserNotificationsEnabled,
    effectiveSettings.reminderSettings.enabled,
    effectiveSettings.reminderSettings.repeatMinutes,
    nativeApp,
    notificationPermission,
    now
  ]);

  useEffect(() => {
    if (!nativeApp) {
      return;
    }

    async function syncNativeNotifications() {
      if (
        !effectiveSettings.reminderSettings.enabled ||
        notificationPermission !== "granted" ||
        (nativeAndroidApp && exactAlarmPermission !== "granted")
      ) {
        await cancelNotificationsByIds(allTodayNotificationIds).catch(() => {});
        return;
      }

      await ensureReminderChannel();
      await cancelNotificationsByIds(allTodayNotificationIds).catch(() => {});

      const notifications = buildNativeReminderNotifications({
        items: incompleteTodayItems,
        reminderSettings: effectiveSettings.reminderSettings,
        now
      });

      if (!notifications.length) {
        return;
      }

      await LocalNotifications.schedule({
        notifications
      }).catch(() => {
        // Scheduling can fail if Android exact alarms are not allowed yet.
      });
    }

    syncNativeNotifications();
  }, [
    allTodayNotificationIds,
    currentMinuteKey,
    effectiveSettings.reminderSettings,
    exactAlarmPermission,
    incompleteTodayItems,
    nativeAndroidApp,
    nativeApp,
    notificationPermission,
    now
  ]);

  useEffect(() => {
    const shouldSoundAlarm =
      effectiveSettings.reminderSettings.enabled &&
      effectiveSettings.reminderSettings.soundEnabled &&
      audioReady &&
      activeReminderItems.length > 0;

    if (!shouldSoundAlarm) {
      if (alarmIntervalRef.current) {
        window.clearInterval(alarmIntervalRef.current);
        alarmIntervalRef.current = null;
      }

      return;
    }

    playReminderSound();

    alarmIntervalRef.current = window.setInterval(() => {
      playReminderSound();
    }, 8000);

    return () => {
      if (alarmIntervalRef.current) {
        window.clearInterval(alarmIntervalRef.current);
        alarmIntervalRef.current = null;
      }
    };
  }, [
    activeReminderItems.length,
    audioReady,
    effectiveSettings.reminderSettings.enabled,
    effectiveSettings.reminderSettings.soundEnabled
  ]);

  async function showBrowserReminder(item) {
    if (typeof window === "undefined") {
      return;
    }

    const title = `Reminder: ${item.name}`;
    const body = `${item.dose} • ${item.instructions} • Scheduled ${item.time}. Mark Given or Skipped in BabyMedTrack to stop reminders.`;

    try {
      const registration = await navigator.serviceWorker?.ready;

      if (registration?.showNotification) {
        await registration.showNotification(title, {
          body,
          tag: item.id,
          renotify: true,
          requireInteraction: true,
          icon: "/pwa-192x192.png",
          badge: "/pwa-192x192.png",
          data: {
            url: "/"
          }
        });
        return;
      }
    } catch {
      // Fall through to the regular Notification API.
    }

    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      const notification = new Notification(title, {
        body,
        tag: item.id,
        renotify: true,
        requireInteraction: true,
        icon: "/pwa-192x192.png",
        data: {
          url: "/"
        }
      });
      browserNotificationRef.current[item.id] = notification;
    }
  }

  async function promptInstall() {
    if (nativeApp) {
      return { outcome: "native-app" };
    }

    if (!installPromptRef.current) {
      return { outcome: "unavailable" };
    }

    await installPromptRef.current.prompt();
    const choice = await installPromptRef.current.userChoice;

    if (choice.outcome !== "dismissed") {
      installPromptRef.current = null;
      setInstallPromptAvailable(false);
    }

    return choice;
  }

  async function requestNotificationAccess() {
    if (nativeApp) {
      await ensureReminderChannel();

      const currentPermissions = await LocalNotifications.checkPermissions();
      const permissions =
        currentPermissions.display === "granted"
          ? currentPermissions
          : await LocalNotifications.requestPermissions();

      setNotificationPermission(permissions.display);

      if (nativeAndroidApp) {
        const exactAlarmStatus =
          await LocalNotifications.checkExactNotificationSetting().catch(() => ({
            exact_alarm: "granted"
          }));
        setExactAlarmPermission(exactAlarmStatus.exact_alarm);
      }

      return permissions.display;
    }

    if (typeof Notification === "undefined") {
      setNotificationPermission("unsupported");
      return "unsupported";
    }

    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    return permission;
  }

  async function requestExactAlarmAccess() {
    if (!nativeAndroidApp) {
      return "granted";
    }

    const currentStatus = await LocalNotifications.checkExactNotificationSetting().catch(
      () => ({
        exact_alarm: "granted"
      })
    );

    if (currentStatus.exact_alarm === "granted") {
      setExactAlarmPermission("granted");
      return "granted";
    }

    const nextStatus = await LocalNotifications.changeExactNotificationSetting().catch(
      () => currentStatus
    );
    setExactAlarmPermission(nextStatus.exact_alarm);
    return nextStatus.exact_alarm;
  }

  async function enableAudioReminders() {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
      return false;
    }

    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContextClass();
    }

    await audioContextRef.current.resume();
    setAudioReady(true);
    return true;
  }

  function playReminderSound() {
    const audioContext = audioContextRef.current;

    if (!audioContext || audioContext.state !== "running") {
      return;
    }

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    const startTime = audioContext.currentTime;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, startTime);
    gainNode.gain.setValueAtTime(0.0001, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.12, startTime + 0.03);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.5);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + 0.55);
  }

  function saveReminderSettings(reminderSettings) {
    updateSettings((currentSettings) => ({
      ...currentSettings,
      reminderSettings: {
        ...currentSettings.reminderSettings,
        ...reminderSettings,
        notifyBeforeMinutes: Math.max(
          0,
          Number(reminderSettings.notifyBeforeMinutes ?? 0)
        ),
        repeatMinutes: Math.max(1, Number(reminderSettings.repeatMinutes ?? 1))
      }
    }));
  }

  async function setKeepScreenAwake(enabled) {
    setDevicePreferences((currentPreferences) => ({
      ...currentPreferences,
      keepScreenAwake: enabled
    }));

    if (!enabled && wakeLockRef.current) {
      await wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
      setWakeLockActive(false);
    }
  }

  const value = {
    actions,
    addMedication,
    activeReminderItems,
    audioReady,
    completedToday,
    connectToSharedTracker,
    connection: effectiveConnection,
    createMedicationDraft,
    dashboardSections,
    deleteMedication,
    devicePreferences,
    exactAlarmPermission,
    installPromptAvailable,
    isInstalledApp: nativeApp || isStandalone,
    isConnecting,
    isNativeAndroidApp: nativeAndroidApp,
    isNativeApp: nativeApp,
    isStandalone,
    isSyncing,
    lastFeedAction,
    lastMedicationAction,
    latestActions,
    markItem,
    nextDueItem,
    now,
    notificationPermission,
    pendingUndoAction,
    platformLabel,
    promptInstall,
    refreshSharedTracker,
    requestExactAlarmAccess,
    requestNotificationAccess,
    saveFeedSettings,
    saveHandoffNotes,
    saveMedication,
    saveReminderSettings,
    settings: effectiveSettings,
    setKeepScreenAwake,
    switchToLocalMode,
    todayItems,
    todayKey,
    undoLastAction,
    enableAudioReminders,
    wakeLockSupported,
    wakeLockActive
  };

  return (
    <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>
  );
}

export function useTracker() {
  const context = useContext(TrackerContext);

  if (!context) {
    throw new Error("useTracker must be used within a TrackerProvider.");
  }

  return context;
}
