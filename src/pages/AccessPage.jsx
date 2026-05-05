import { useEffect, useState } from "react";
import { useTracker } from "../context/TrackerContext";
import { formatDateTime } from "../utils/dateTime";

function AccessPage() {
  const {
    actions,
    connectToSharedTracker,
    connection,
    isConnecting,
    isNativeApp,
    isSyncing,
    refreshSharedTracker,
    settings,
    switchToLocalMode
  } = useTracker();
  const [apiBaseUrl, setApiBaseUrl] = useState(connection.apiBaseUrl || "");
  const [shareId, setShareId] = useState(connection.shareId || "");
  const [accessCode, setAccessCode] = useState(connection.accessCode || "");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setApiBaseUrl(connection.apiBaseUrl || "");
  }, [connection.apiBaseUrl]);

  async function handleConnect(createIfMissing) {
    const result = await connectToSharedTracker({
      apiBaseUrl,
      shareId,
      accessCode,
      createIfMissing
    });

    if (result?.ok) {
      setMessage(
        createIfMissing
          ? "Shared tracker created. Anyone with the same share ID and access code can now open it."
          : "Shared tracker connected."
      );
      return;
    }

    if (result?.error) {
      setMessage(result.error);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[1.75rem] bg-white p-5 shadow-card">
        <h2 className="text-2xl font-display text-pine">Access and sharing</h2>
        <p className="mt-3 max-w-3xl text-sm text-ink/75">
          The original version stored everything only on one device. This
          shared mode lets both caregivers open the same tracker from any web
          browser, including the installed Android tablet app and any backup web
          browser, as long as they use the same app web
          address, share ID, and access code.
        </p>

        {isNativeApp ? (
          <div className="mt-4 rounded-2xl border border-butter/70 bg-[#fffdf1] px-4 py-3 text-sm text-ink/80">
            The Android APK needs the full shared server URL so the app can reach
            the sync API, for example `https://your-domain.com`.
          </div>
        ) : null}

        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_0.9fr]">
          <div className="space-y-4 rounded-[1.5rem] bg-mist p-4">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink/70">
                Shared server URL
              </span>
              <input
                value={apiBaseUrl}
                onChange={(event) => setApiBaseUrl(event.target.value)}
                placeholder={
                  isNativeApp ? "https://your-domain.com" : "Optional in browser mode"
                }
                className="w-full rounded-2xl border border-pine/10 bg-white px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink/70">
                Share ID
              </span>
              <input
                value={shareId}
                onChange={(event) => setShareId(event.target.value)}
                placeholder="family-baby-tracker"
                className="w-full rounded-2xl border border-pine/10 bg-white px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink/70">
                Access code
              </span>
              <input
                type="password"
                value={accessCode}
                onChange={(event) => setAccessCode(event.target.value)}
                placeholder="Create a simple shared code"
                className="w-full rounded-2xl border border-pine/10 bg-white px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
              />
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleConnect(true)}
                disabled={isConnecting}
                className="rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-pine/60"
              >
                {isConnecting ? "Working..." : "Create shared tracker"}
              </button>
              <button
                type="button"
                onClick={() => handleConnect(false)}
                disabled={isConnecting}
                className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-pine ring-1 ring-pine/10 disabled:cursor-not-allowed disabled:text-pine/50"
              >
                Open existing tracker
              </button>
            </div>

            {message ? (
              <p className="rounded-2xl bg-white px-4 py-3 text-sm text-ink/75">
                {message}
              </p>
            ) : null}
          </div>

          <div className="space-y-4 rounded-[1.5rem] bg-sage/35 p-4">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-pine/60">
                Current mode
              </p>
              <p className="mt-2 text-2xl font-display text-pine">
                {connection.mode === "shared" ? "Shared web tracker" : "Local only"}
              </p>
              <p className="mt-2 text-sm text-ink/70">
                {connection.mode === "shared"
                  ? `Share ID: ${connection.shareId}`
                  : "Only this device can see the data right now."}
              </p>
              <p className="mt-2 text-sm text-ink/70">
                {connection.apiBaseUrl
                  ? `Server: ${connection.apiBaseUrl}`
                  : isNativeApp
                    ? "No shared server URL saved yet."
                    : "Browser mode can use the current site as the server."}
              </p>
            </div>

            <div className="rounded-2xl bg-white px-4 py-3 text-sm text-ink/75">
              <p>
                Sync status:{" "}
                <span className="font-semibold text-pine">
                  {isSyncing
                    ? "Saving changes..."
                    : connection.status === "connected"
                      ? "Connected"
                      : connection.status === "error"
                        ? "Needs attention"
                        : "Local only"}
                </span>
              </p>
              <p className="mt-2">
                Last sync:{" "}
                {connection.lastSyncedAt
                  ? formatDateTime(connection.lastSyncedAt)
                  : "Not synced yet"}
              </p>
              {connection.error ? (
                <p className="mt-2 text-[#8a4538]">{connection.error}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={refreshSharedTracker}
                disabled={connection.mode !== "shared" || isConnecting}
                className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-pine ring-1 ring-pine/10 disabled:cursor-not-allowed disabled:text-pine/40"
              >
                Refresh from server
              </button>
              <button
                type="button"
                onClick={switchToLocalMode}
                className="rounded-2xl bg-[#fff2ef] px-5 py-3 text-sm font-semibold text-[#8a4538]"
              >
                Use local-only mode
              </button>
            </div>

            <p className="text-sm text-ink/70">
              Current local snapshot: {settings.medications.length} medications
              and {actions.length} log entries.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-[1.75rem] border border-butter/70 bg-[#fffdf1] p-5 shadow-card">
        <h3 className="text-xl font-display text-pine">Privacy note</h3>
        <p className="mt-3 text-sm text-ink/80">
          This first shared version uses a share ID and access code instead of
          full user accounts. It is practical for family coordination, but it is
          not a replacement for a clinician portal or a HIPAA-grade medical
          record system.
        </p>
      </section>
    </div>
  );
}

export default AccessPage;
