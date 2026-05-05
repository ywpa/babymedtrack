import TrackerCard from "../components/cards/TrackerCard";
import { useTracker } from "../context/TrackerContext";
import { formatTime } from "../utils/dateTime";

function SummaryCard({ title, value, tone = "default" }) {
  const toneStyles = {
    default: "bg-white",
    warning: "bg-[#fffdf1]",
    complete: "bg-[#f5fbf7]"
  };

  return (
    <div className={`rounded-[1.75rem] p-5 shadow-card ${toneStyles[tone]}`}>
      <p className="text-sm uppercase tracking-[0.2em] text-pine/55">{title}</p>
      <p className="mt-2 text-2xl font-display text-pine">{value}</p>
    </div>
  );
}

function DashboardSection({ title, description, items, onMark }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-2xl font-display text-pine">{title}</h2>
        <p className="text-sm text-ink/70">{description}</p>
      </div>

      {items.length ? (
        <div className="grid gap-4">
          {items.map((item) => (
            <TrackerCard key={item.id} item={item} onMark={onMark} />
          ))}
        </div>
      ) : (
        <div className="rounded-[1.75rem] border border-dashed border-pine/15 bg-white/70 p-6 text-sm text-ink/70">
          Nothing in this section right now.
        </div>
      )}
    </section>
  );
}

function DashboardPage() {
  const {
    activeReminderItems,
    audioReady,
    dashboardSections,
    enableAudioReminders,
    markItem,
    notificationPermission,
    requestNotificationAccess,
    todayItems
  } = useTracker();
  const activeReminderIds = new Set(activeReminderItems.map((item) => item.id));
  const dueNowItems = dashboardSections.dueNow.map((item) => ({
    ...item,
    isReminderActive: activeReminderIds.has(item.id)
  }));
  const upcomingItems = dashboardSections.upcoming.map((item) => ({
    ...item,
    isReminderActive: activeReminderIds.has(item.id)
  }));
  const completedItems = dashboardSections.completed.map((item) => ({
    ...item,
    isReminderActive: false
  }));

  return (
    <div className="space-y-6">
      {activeReminderItems.length ? (
        <section className="rounded-[1.75rem] border border-coral bg-[#fff5f3] p-5 shadow-card">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-2xl font-display text-pine">Reminder active</h2>
              <p className="mt-2 text-sm text-ink/80">
                {activeReminderItems[0].name} {activeReminderItems[0].dose} was due at{" "}
                {formatTime(activeReminderItems[0].scheduledAt)}. This alert keeps
                repeating until the item is marked Given or Skipped.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              {notificationPermission !== "granted" ? (
                <button
                  type="button"
                  onClick={requestNotificationAccess}
                  className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-pine ring-1 ring-pine/10"
                >
                  Allow notifications
                </button>
              ) : null}
              {!audioReady ? (
                <button
                  type="button"
                  onClick={enableAudioReminders}
                  className="rounded-2xl bg-pine px-4 py-3 text-sm font-semibold text-white"
                >
                  Enable sound
                </button>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <SummaryCard
          title="Due now"
          value={String(dashboardSections.dueNow.length)}
          tone={dashboardSections.dueNow.length ? "warning" : "default"}
        />
        <SummaryCard
          title="Upcoming"
          value={String(dashboardSections.upcoming.length)}
        />
        <SummaryCard
          title="Completed"
          value={`${dashboardSections.completed.length} / ${todayItems.length}`}
          tone={dashboardSections.completed.length ? "complete" : "default"}
        />
      </section>

      <DashboardSection
        title="Due now"
        description="Items due soon or already overdue appear here. Overdue cards are highlighted in red."
        items={dueNowItems}
        onMark={markItem}
      />

      <DashboardSection
        title="Upcoming"
        description="The next medications and feeds coming later today."
        items={upcomingItems}
        onMark={markItem}
      />

      <DashboardSection
        title="Completed"
        description="Completed or skipped items are clearly marked with their timestamp."
        items={completedItems}
        onMark={markItem}
      />
    </div>
  );
}

export default DashboardPage;
