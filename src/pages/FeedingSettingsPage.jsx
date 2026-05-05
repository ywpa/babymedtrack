import { useEffect, useMemo, useState } from "react";
import { useTracker } from "../context/TrackerContext";
import { getFeedTimesPreview } from "../utils/schedule";

function FeedingSettingsPage() {
  const { saveFeedSettings, settings } = useTracker();
  const [draft, setDraft] = useState(settings.feedSettings);

  useEffect(() => {
    setDraft(settings.feedSettings);
  }, [settings.feedSettings]);

  const autoPreview = useMemo(
    () => getFeedTimesPreview({ ...draft, useCustomTimes: false }),
    [draft]
  );

  function updateCustomTime(index, value) {
    setDraft((currentDraft) => ({
      ...currentDraft,
      customTimes: currentDraft.customTimes.map((time, timeIndex) =>
        timeIndex === index ? value : time
      )
    }));
  }

  function handleSave() {
    const confirmed = window.confirm(
      "Save feeding schedule changes? Feed-linked medications will update automatically."
    );

    if (confirmed) {
      saveFeedSettings(draft);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[1.75rem] bg-white p-5 shadow-card">
        <div className="flex flex-col gap-3">
          <h2 className="text-2xl font-display text-pine">
            Feeding schedule settings
          </h2>
          <p className="text-sm text-ink/70">
            The app generates six feeds in a 24-hour rolling schedule, every 4
            hours. You can keep the auto-generated timing or manually edit each
            feed time.
          </p>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink/70">
                First feed time
              </span>
              <input
                type="time"
                value={draft.firstFeedTime}
                onChange={(event) =>
                  setDraft((currentDraft) => ({
                    ...currentDraft,
                    firstFeedTime: event.target.value
                  }))
                }
                className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
              />
            </label>

            <div className="rounded-[1.5rem] bg-mist p-4">
              <p className="font-semibold text-pine">Auto-generated schedule</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {autoPreview.map((time) => (
                  <span
                    key={time}
                    className="rounded-full bg-white px-3 py-2 text-sm font-semibold text-pine"
                  >
                    {time}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[1.5rem] bg-sage/35 p-4">
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={draft.useCustomTimes}
                onChange={(event) =>
                  setDraft((currentDraft) => ({
                    ...currentDraft,
                    useCustomTimes: event.target.checked
                  }))
                }
                className="mt-1 h-5 w-5 rounded border-pine/20 text-pine focus:ring-pine"
              />
              <span>
                <span className="block font-semibold text-pine">
                  Manually edit feed times
                </span>
                <span className="text-sm text-ink/70">
                  Turn this on if today&apos;s feed pattern needs a custom set of
                  six times.
                </span>
              </span>
            </label>

            <div className="mt-4 space-y-3">
              {draft.customTimes.map((time, index) => (
                <label key={`custom-feed-${index}`} className="block">
                  <span className="mb-2 block text-sm font-semibold text-ink/70">
                    Feed {index + 1}
                  </span>
                  <input
                    type="time"
                    value={time}
                    onChange={(event) =>
                      updateCustomTime(index, event.target.value)
                    }
                    disabled={!draft.useCustomTimes}
                    className="w-full rounded-2xl border border-pine/10 bg-white px-4 py-3 outline-none disabled:cursor-not-allowed disabled:bg-white/70 focus:border-pine/30 focus:ring-2 focus:ring-sage"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-white"
          >
            Save feed schedule
          </button>
          <button
            type="button"
            onClick={() => setDraft(settings.feedSettings)}
            className="rounded-2xl bg-mist px-5 py-3 text-sm font-semibold text-pine"
          >
            Reset edits
          </button>
        </div>
      </section>
    </div>
  );
}

export default FeedingSettingsPage;
