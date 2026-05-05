import AccessPage from "./pages/AccessPage";
import { NavLink, Route, Routes } from "react-router-dom";
import DashboardPage from "./pages/DashboardPage";
import FeedingSettingsPage from "./pages/FeedingSettingsPage";
import HandoffPage from "./pages/HandoffPage";
import HistoryPage from "./pages/HistoryPage";
import MedicationSettingsPage from "./pages/MedicationSettingsPage";
import RemindersPage from "./pages/RemindersPage";
import { useTracker } from "./context/TrackerContext";
import { formatDateTime, formatLongDate } from "./utils/dateTime";

const navItems = [
  { to: "/", label: "Today" },
  { to: "/access", label: "Access" },
  { to: "/reminders", label: "Tablet Setup" },
  { to: "/settings/medications", label: "Medications" },
  { to: "/settings/feeds", label: "Feeds" },
  { to: "/history", label: "History" },
  { to: "/handoff", label: "Handoff" }
];

function App() {
  const {
    connection,
    installPromptAvailable,
    isInstalledApp,
    isSyncing,
    now,
    pendingUndoAction,
    promptInstall,
    wakeLockActive,
    undoLastAction
  } = useTracker();

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(220,234,223,0.85),_transparent_45%),linear-gradient(180deg,_#fdfbf5_0%,_#f7f4ec_100%)] text-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-10 pt-5 sm:px-6 lg:px-8">
        <header className="mb-6 rounded-[2rem] border border-white/70 bg-white/80 p-5 shadow-card backdrop-blur">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-pine/70">
                BabyMedTrack
              </p>
              <h1 className="font-display text-4xl text-pine sm:text-5xl">
                Infant Medication and Feeding Tracker
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-ink/75 sm:text-base">
                A browser-based tracker with clear timing, quick tap actions,
                and a timestamped daily log.
              </p>
            </div>

            <div className="rounded-2xl bg-sage/60 px-4 py-3 text-sm text-pine">
              <p className="font-semibold">Today</p>
              <p>{formatLongDate(now)}</p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-pine/10 bg-mist/80 px-4 py-3 text-sm text-ink">
            <p className="font-semibold text-pine">
              {connection.mode === "shared"
                ? `Shared tracker: ${connection.shareId}`
                : "Local-only tracker"}
            </p>
            <p className="mt-1 text-ink/75">
              {connection.mode === "shared"
                ? isSyncing
                  ? "Saving changes to the shared tracker..."
                  : connection.lastSyncedAt
                    ? `Last synced ${formatDateTime(connection.lastSyncedAt)}`
                    : "Connected and ready to sync."
                : "This device can use the app now, but other devices will not see the same data until you switch to shared mode."}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-pine">
                {isInstalledApp ? "Installed app" : "Browser mode"}
              </span>
              {wakeLockActive ? (
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-pine">
                  Screen awake
                </span>
              ) : null}
            </div>
            {connection.error ? (
              <p className="mt-2 text-[#8a4538]">{connection.error}</p>
            ) : null}
          </div>

          {!isInstalledApp ? (
            <div className="mt-4 rounded-2xl border border-butter/70 bg-[#fffdf1] px-4 py-4 text-sm text-ink">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="font-semibold text-pine">
                    Install this on the Android tablet
                  </p>
                  <p className="mt-1 text-ink/75">
                    Installing gives the cleanest full-screen experience and the best reminder behavior.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {installPromptAvailable ? (
                    <button
                      type="button"
                      onClick={promptInstall}
                      className="rounded-2xl bg-pine px-4 py-3 text-sm font-semibold text-white"
                    >
                      Install app
                    </button>
                  ) : (
                    <span className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-pine ring-1 ring-pine/10">
                      In Chrome: menu → Install app
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          <nav className="mt-5 flex gap-3 overflow-x-auto pb-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  [
                    "whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition",
                    isActive
                      ? "bg-pine text-white shadow-lg shadow-pine/20"
                      : "bg-white text-pine ring-1 ring-pine/10 hover:bg-sage/60"
                  ].join(" ")
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/access" element={<AccessPage />} />
            <Route path="/reminders" element={<RemindersPage />} />
            <Route
              path="/settings/medications"
              element={<MedicationSettingsPage />}
            />
            <Route path="/settings/feeds" element={<FeedingSettingsPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/handoff" element={<HandoffPage />} />
          </Routes>
        </main>

        {pendingUndoAction ? (
          <button
            type="button"
            onClick={undoLastAction}
            className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between rounded-2xl border border-pine/10 bg-white px-4 py-3 text-left shadow-card"
          >
            <span>
              <span className="block text-xs uppercase tracking-[0.2em] text-pine/60">
                Recent action
              </span>
              <span className="block text-sm font-semibold text-ink">
                {pendingUndoAction.name} marked {pendingUndoAction.status}
              </span>
            </span>
            <span className="rounded-full bg-pine px-4 py-2 text-sm font-semibold text-white">
              Undo
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default App;
