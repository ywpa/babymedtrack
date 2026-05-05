import { useState } from "react";
import StatusPill from "../shared/StatusPill";
import { formatDateTime, formatTime } from "../../utils/dateTime";

const containerStyles = {
  due: "border-butter/80 bg-white",
  overdue: "border-coral bg-[#fff5f3]",
  upcoming: "border-butter/80 bg-[#fffdf1]",
  completed: "border-sage bg-[#f5fbf7]"
};

function TrackerCard({ item, onMark }) {
  const [notes, setNotes] = useState("");

  return (
    <article
      className={`rounded-[1.75rem] border p-5 shadow-card transition ${containerStyles[item.state]}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-2xl font-display text-pine">{item.name}</h3>
            <StatusPill
              state={item.state}
              label={
                item.isReminderActive
                  ? "Reminder"
                  : item.isComplete
                  ? item.latestAction.status
                  : item.isOverdue
                    ? "Overdue"
                    : item.isDueNow
                      ? "Due"
                      : "Upcoming"
              }
            />
          </div>

          <p className="mt-3 text-lg font-semibold text-ink">{item.dose}</p>
          <p className="text-sm text-ink/80">{item.instructions}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm text-ink/70">
            <span className="rounded-full bg-mist px-3 py-1">
              Scheduled: {formatTime(item.scheduledAt)}
            </span>
            {item.isReminderActive ? (
              <span className="rounded-full bg-coral px-3 py-1 font-semibold text-ink">
                Alert repeating until checked off
              </span>
            ) : null}
            {item.latestAction ? (
              <span className="rounded-full bg-white px-3 py-1 ring-1 ring-pine/10">
                {item.latestAction.status === "given" ? "Given" : "Skipped"} at{" "}
                {formatDateTime(item.latestAction.actionAt)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:w-60">
          <button
            type="button"
            onClick={() => onMark(item, "given", notes)}
            className="rounded-2xl bg-pine px-4 py-4 text-base font-semibold text-white transition hover:bg-pine/90"
          >
            Given
          </button>
          <button
            type="button"
            onClick={() => onMark(item, "skipped", notes)}
            className="rounded-2xl bg-white px-4 py-4 text-base font-semibold text-pine ring-1 ring-pine/15 transition hover:bg-mist"
          >
            Skipped
          </button>
        </div>
      </div>

      <label className="mt-4 block">
        <span className="mb-2 block text-sm font-semibold text-ink/70">
          Notes
        </span>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={2}
          placeholder="Optional note for this feed or medication"
          className="w-full rounded-2xl border border-pine/10 bg-white px-4 py-3 text-sm text-ink shadow-sm outline-none transition focus:border-pine/30 focus:ring-2 focus:ring-sage"
        />
      </label>
    </article>
  );
}

export default TrackerCard;
