import { useTracker } from "../context/TrackerContext";
import { formatDateTime, formatTime } from "../utils/dateTime";

function HandoffStat({ title, value }) {
  return (
    <div className="rounded-[1.5rem] bg-white p-4 shadow-card">
      <p className="text-sm uppercase tracking-[0.2em] text-pine/55">{title}</p>
      <p className="mt-2 text-xl font-display text-pine">{value}</p>
    </div>
  );
}

function HandoffPage() {
  const {
    completedToday,
    lastFeedAction,
    lastMedicationAction,
    nextDueItem,
    saveHandoffNotes,
    settings
  } = useTracker();

  return (
    <div className="space-y-6">
      <section className="rounded-[1.75rem] bg-white p-5 shadow-card print:shadow-none">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-display text-pine">
              Caregiver handoff mode
            </h2>
            <p className="mt-2 text-sm text-ink/70">
              A quick summary for the next caregiver, with what was already
              given and what is due next.
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-2xl bg-mist px-5 py-3 text-sm font-semibold text-pine print:hidden"
          >
            Print / PDF
          </button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <HandoffStat
            title="Next due"
            value={
              nextDueItem
                ? `${nextDueItem.name} at ${formatTime(nextDueItem.scheduledAt)}`
                : "Everything completed"
            }
          />
          <HandoffStat
            title="Last feed"
            value={
              lastFeedAction
                ? `${formatDateTime(lastFeedAction.actionAt)}`
                : "No feed recorded yet"
            }
          />
          <HandoffStat
            title="Last medication"
            value={
              lastMedicationAction
                ? `${formatDateTime(lastMedicationAction.actionAt)}`
                : "No medication recorded yet"
            }
          />
          <HandoffStat
            title="Completed today"
            value={String(completedToday.length)}
          />
        </div>

        <div className="mt-6 rounded-[1.5rem] bg-sage/35 p-5">
          <h3 className="text-xl font-display text-pine">Today&apos;s completed items</h3>
          <div className="mt-4 grid gap-3">
            {completedToday.length ? (
              completedToday.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white px-4 py-3 text-sm text-ink shadow-sm"
                >
                  <span className="font-semibold text-pine">{item.name}</span>{" "}
                  {item.dose} at {formatTime(item.scheduledAt)}.
                  {item.latestAction?.notes
                    ? ` Note: ${item.latestAction.notes}`
                    : ""}
                </div>
              ))
            ) : (
              <div className="rounded-2xl bg-white px-4 py-3 text-sm text-ink/70 shadow-sm">
                Nothing has been marked given yet today.
              </div>
            )}
          </div>
        </div>

        <label className="mt-6 block">
          <span className="mb-2 block text-sm font-semibold text-ink/70">
            Parent notes for handoff
          </span>
          <textarea
            rows={4}
            value={settings.handoffNotes}
            onChange={(event) => saveHandoffNotes(event.target.value)}
            placeholder="Leave a brief note for the next caregiver."
            className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
          />
        </label>
      </section>
    </div>
  );
}

export default HandoffPage;
