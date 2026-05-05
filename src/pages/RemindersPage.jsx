import { useEffect, useState } from "react";
import { useTracker } from "../context/TrackerContext";
import { formatTime } from "../utils/dateTime";

function RemindersPage() {
  const {
    activeReminderItems,
    audioReady,
    devicePreferences,
    enableAudioReminders,
    exactAlarmPermission,
    installPromptAvailable,
    isInstalledApp,
    isNativeAndroidApp,
    notificationPermission,
    promptInstall,
    requestExactAlarmAccess,
    requestNotificationAccess,
    saveReminderSettings,
    setKeepScreenAwake,
    settings,
    wakeLockActive,
    wakeLockSupported
  } = useTracker();
  const [draft, setDraft] = useState(settings.reminderSettings);

  useEffect(() => {
    setDraft(settings.reminderSettings);
  }, [settings.reminderSettings]);

  function updateField(field, value) {
    setDraft((currentDraft) => ({
      ...currentDraft,
      [field]: value
    }));
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[1.75rem] bg-white p-5 shadow-card">
        <h2 className="text-2xl font-display text-pine">Android tablet setup</h2>
        <p className="mt-3 text-sm text-ink/75">
          This page is tuned for the main caregiver tablet. The goal is to make the app behave like an installed Android app with strong on-screen reminders and less chance of missing a dose.
        </p>

        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          <div className="rounded-[1.5rem] bg-mist p-4">
            <p className="text-sm uppercase tracking-[0.2em] text-pine/60">
              Install status
            </p>
            <p className="mt-2 text-2xl font-display text-pine">
              {isInstalledApp ? "Installed" : "Not installed yet"}
            </p>
            <p className="mt-2 text-sm text-ink/70">
              {isInstalledApp
                ? "This tracker is running in installed app mode."
                : "Install it on the Android tablet for the best full-screen and reminder experience."}
            </p>
            <div className="mt-4">
              {isInstalledApp ? (
                <span className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-pine ring-1 ring-pine/10">
                  Installed on this device
                </span>
              ) : installPromptAvailable ? (
                <button
                  type="button"
                  onClick={promptInstall}
                  className="rounded-2xl bg-pine px-4 py-3 text-sm font-semibold text-white"
                >
                  Install app
                </button>
              ) : (
                <div className="rounded-2xl bg-white px-4 py-3 text-sm text-ink/75 ring-1 ring-pine/10">
                  Open in Chrome on Android, then use the browser menu and tap <strong>Install app</strong>.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-[1.5rem] bg-sage/35 p-4">
            <p className="text-sm uppercase tracking-[0.2em] text-pine/60">
              Notifications
            </p>
            <p className="mt-2 text-2xl font-display text-pine capitalize">
              {notificationPermission}
            </p>
            <p className="mt-2 text-sm text-ink/70">
              In the APK, native Android notifications are what keep reminders working outside the app screen.
            </p>
            <button
              type="button"
              onClick={requestNotificationAccess}
              className="mt-4 rounded-2xl bg-pine px-4 py-3 text-sm font-semibold text-white"
            >
              Allow notifications
            </button>
          </div>

          <div className="rounded-[1.5rem] bg-white p-4 shadow-sm">
            <p className="text-sm uppercase tracking-[0.2em] text-pine/60">
              Exact alarms
            </p>
            <p className="mt-2 text-2xl font-display text-pine capitalize">
              {isNativeAndroidApp ? exactAlarmPermission : "Not needed"}
            </p>
            <p className="mt-2 text-sm text-ink/70">
              Android exact alarms improve on-time medication and feed reminders in the installed app.
            </p>
            {isNativeAndroidApp ? (
              <button
                type="button"
                onClick={requestExactAlarmAccess}
                className="mt-4 rounded-2xl bg-pine px-4 py-3 text-sm font-semibold text-white"
              >
                Allow exact alarms
              </button>
            ) : null}
          </div>

          <div className="rounded-[1.5rem] bg-[#fffdf1] p-4">
            <p className="text-sm uppercase tracking-[0.2em] text-pine/60">
              Screen awake
            </p>
            <p className="mt-2 text-2xl font-display text-pine">
              {wakeLockActive ? "Active" : "Off"}
            </p>
            <p className="mt-2 text-sm text-ink/70">
              Helpful if the tablet stays plugged in and visible as a dedicated care station.
            </p>
            <label className="mt-4 flex items-start gap-3 rounded-2xl bg-white px-4 py-3">
              <input
                type="checkbox"
                checked={devicePreferences.keepScreenAwake}
                onChange={(event) => setKeepScreenAwake(event.target.checked)}
                disabled={!wakeLockSupported}
                className="mt-1 h-5 w-5 rounded border-pine/20 text-pine focus:ring-pine disabled:cursor-not-allowed"
              />
              <span>
                <span className="block font-semibold text-pine">
                  Keep this tablet awake
                </span>
                <span className="text-sm text-ink/70">
                  {wakeLockSupported
                    ? "Tries to keep the display on while the app is open."
                    : "This browser does not support screen wake lock."}
                </span>
              </span>
            </label>
          </div>
        </div>
      </section>

      <section className="rounded-[1.75rem] bg-white p-5 shadow-card">
        <h3 className="text-2xl font-display text-pine">Reminder settings</h3>
        <p className="mt-3 text-sm text-ink/75">
          Reminders repeat until the item is marked <strong>Given</strong> or{" "}
          <strong>Skipped</strong>. This keeps the alert tied to the actual checklist action.
        </p>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_0.95fr]">
          <div className="space-y-4 rounded-[1.5rem] bg-mist p-4">
            <label className="flex items-start gap-3 rounded-2xl bg-white px-4 py-3">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(event) => updateField("enabled", event.target.checked)}
                className="mt-1 h-5 w-5 rounded border-pine/20 text-pine focus:ring-pine"
              />
              <span>
                <span className="block font-semibold text-pine">
                  Turn reminders on
                </span>
                <span className="text-sm text-ink/70">
                  Due items will keep alerting until they are checked off.
                </span>
              </span>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-ink/70">
                  Alert this many minutes before due time
                </span>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={draft.notifyBeforeMinutes}
                  onChange={(event) =>
                    updateField("notifyBeforeMinutes", Number(event.target.value))
                  }
                  className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-ink/70">
                  Repeat every this many minutes
                </span>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={draft.repeatMinutes}
                  onChange={(event) =>
                    updateField("repeatMinutes", Number(event.target.value))
                  }
                  className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
                />
              </label>
            </div>

            <label className="flex items-start gap-3 rounded-2xl bg-white px-4 py-3">
              <input
                type="checkbox"
                checked={draft.browserNotificationsEnabled}
                onChange={(event) =>
                  updateField(
                    "browserNotificationsEnabled",
                    event.target.checked
                  )
                }
                className="mt-1 h-5 w-5 rounded border-pine/20 text-pine focus:ring-pine"
              />
              <span>
                <span className="block font-semibold text-pine">
                  Native reminder notifications
                </span>
                <span className="text-sm text-ink/70">
                  Keep this on so the Android app can schedule reminders outside the open app screen.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 rounded-2xl bg-white px-4 py-3">
              <input
                type="checkbox"
                checked={draft.soundEnabled}
                onChange={(event) => updateField("soundEnabled", event.target.checked)}
                className="mt-1 h-5 w-5 rounded border-pine/20 text-pine focus:ring-pine"
              />
              <span>
                <span className="block font-semibold text-pine">
                  In-app sound alarm
                </span>
                <span className="text-sm text-ink/70">
                  Repeats while the web app is open until the item is handled.
                </span>
              </span>
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => saveReminderSettings(draft)}
                className="rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-white"
              >
                Save reminder settings
              </button>
              <button
                type="button"
                onClick={() => setDraft(settings.reminderSettings)}
                className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-pine ring-1 ring-pine/10"
              >
                Reset edits
              </button>
            </div>
          </div>

          <div className="space-y-4 rounded-[1.5rem] bg-sage/35 p-4">
            <div className="rounded-2xl bg-white px-4 py-3 text-sm text-ink/75">
              <p className="font-semibold text-pine">Notification permission</p>
              <p className="mt-2">
                Status:{" "}
                <span className="font-semibold capitalize">
                  {notificationPermission}
                </span>
              </p>
              <button
                type="button"
                onClick={requestNotificationAccess}
                className="mt-3 rounded-2xl bg-pine px-4 py-3 text-sm font-semibold text-white"
              >
                Allow notifications
              </button>
            </div>

            <div className="rounded-2xl bg-white px-4 py-3 text-sm text-ink/75">
              <p className="font-semibold text-pine">Sound alarm</p>
              <p className="mt-2">
                {audioReady
                  ? "Sound reminders are ready in this browser session."
                  : "Tap once to enable sound in this browser session."}
              </p>
              <button
                type="button"
                onClick={enableAudioReminders}
                className="mt-3 rounded-2xl bg-pine px-4 py-3 text-sm font-semibold text-white"
              >
                Enable sound
              </button>
            </div>

            <div className="rounded-2xl bg-[#fffdf1] px-4 py-3 text-sm text-ink/80">
              <p className="font-semibold text-pine">Important Android note</p>
              <p className="mt-2">
                For the most dependable setup, use the APK, allow notifications, allow exact alarms, enable sound once, and keep the tablet plugged in if it will stay on as a care station.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-[1.75rem] border border-butter/70 bg-[#fffdf1] p-5 shadow-card">
        <h3 className="text-xl font-display text-pine">Recommended Android setup</h3>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-ink/80">
          <li>Install the BabyMedTrack APK on the Android tablet.</li>
          <li>Open the installed app and allow notifications.</li>
          <li>Allow exact alarms if Android asks.</li>
          <li>Tap <strong>Enable sound</strong> once in this session.</li>
          <li>Turn on <strong>Keep this tablet awake</strong> if the device will remain plugged in nearby.</li>
          <li>Leave the app open on the Today dashboard when reliable visible alarms matter most.</li>
        </ol>
      </section>

      <section className="rounded-[1.75rem] bg-white p-5 shadow-card">
        <h3 className="text-xl font-display text-pine">Active reminders right now</h3>
        <div className="mt-4 grid gap-3">
          {activeReminderItems.length ? (
            activeReminderItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-coral bg-[#fff5f3] px-4 py-3 text-sm text-ink"
              >
                <span className="font-semibold text-pine">{item.name}</span>{" "}
                {item.dose} was due at {formatTime(item.scheduledAt)}.
              </div>
            ))
          ) : (
            <div className="rounded-2xl bg-mist px-4 py-3 text-sm text-ink/70">
              No reminders are active right now.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default RemindersPage;
