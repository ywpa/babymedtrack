import { useEffect, useMemo, useState } from "react";
import { useTracker } from "../context/TrackerContext";
import { buildFeedOccurrencesForDate, resolveMedicationTimes } from "../utils/schedule";

function MedicationCard({
  medication,
  resolvedTimes,
  onSave,
  onDelete
}) {
  const [draft, setDraft] = useState(medication);

  useEffect(() => {
    setDraft(medication);
  }, [medication]);

  function updateField(field, value) {
    setDraft((currentDraft) => ({ ...currentDraft, [field]: value }));
  }

  function updateTime(index, value) {
    setDraft((currentDraft) => {
      const nextTimes = currentDraft.times.map((time, timeIndex) =>
        timeIndex === index ? value : time
      );

      return {
        ...currentDraft,
        times: nextTimes,
        scheduleMode: "absolute"
      };
    });
  }

  function addTime() {
    setDraft((currentDraft) => ({
      ...currentDraft,
      times: [...currentDraft.times, "09:00"],
      scheduleMode: "absolute"
    }));
  }

  function removeTime(index) {
    setDraft((currentDraft) => ({
      ...currentDraft,
      times: currentDraft.times.filter((_, timeIndex) => timeIndex !== index),
      scheduleMode: "absolute"
    }));
  }

  function handleSave() {
    const confirmed = window.confirm(
      `Save changes to ${draft.name || "this medication"}?`
    );

    if (!confirmed) {
      return;
    }

    onSave({
      ...draft,
      times: draft.times.filter(Boolean)
    });
  }

  function handleDelete() {
    const confirmed = window.confirm(
      `Delete ${medication.name}? This removes it from the schedule but keeps history entries.`
    );

    if (confirmed) {
      onDelete(medication.id);
    }
  }

  return (
    <article className="rounded-[1.75rem] bg-white p-5 shadow-card">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="grid flex-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-ink/70">
              Medication name
            </span>
            <input
              value={draft.name}
              onChange={(event) => updateField("name", event.target.value)}
              className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-ink/70">
              Dose
            </span>
            <input
              value={draft.dose}
              onChange={(event) => updateField("dose", event.target.value)}
              className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="mb-2 block text-sm font-semibold text-ink/70">
              Timing instructions
            </span>
            <input
              value={draft.instructions}
              onChange={(event) =>
                updateField("instructions", event.target.value)
              }
              className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-ink/70">
              Frequency label
            </span>
            <input
              value={draft.frequencyLabel}
              onChange={(event) =>
                updateField("frequencyLabel", event.target.value)
              }
              className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
            />
          </label>

          <label className="flex items-center gap-3 rounded-2xl bg-mist px-4 py-3">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(event) => updateField("enabled", event.target.checked)}
              className="h-5 w-5 rounded border-pine/20 text-pine focus:ring-pine"
            />
            <span>
              <span className="block font-semibold text-pine">
                {draft.enabled ? "Active" : "Paused"}
              </span>
              <span className="text-sm text-ink/70">
                Pause or disable this medication without deleting it.
              </span>
            </span>
          </label>
        </div>

        <div className="w-full max-w-sm rounded-[1.5rem] bg-sage/40 p-4">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-pine">Scheduled times</p>
            {medication.scheduleMode === "relative" ? (
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-pine">
                Feed-linked
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-ink/70">
            Editing a time switches this medication to a fixed daily schedule.
          </p>

          <div className="mt-4 space-y-3">
            {resolvedTimes.map((time, index) => (
              <div key={`${medication.id}-${index}`} className="flex gap-2">
                <input
                  type="time"
                  value={
                    draft.scheduleMode === "relative"
                      ? resolvedTimes[index] ?? medication.times[index] ?? "09:00"
                      : draft.times[index] ?? resolvedTimes[index] ?? "09:00"
                  }
                  onChange={(event) => updateTime(index, event.target.value)}
                  className="flex-1 rounded-2xl border border-pine/10 bg-white px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
                />
                {draft.times.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeTime(index)}
                    className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-pine ring-1 ring-pine/10"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addTime}
            className="mt-4 w-full rounded-2xl border border-dashed border-pine/25 px-4 py-3 text-sm font-semibold text-pine transition hover:bg-white/70"
          >
            Add another time
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleSave}
          className="rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-white"
        >
          Save changes
        </button>
        <button
          type="button"
          onClick={() => setDraft(medication)}
          className="rounded-2xl bg-mist px-5 py-3 text-sm font-semibold text-pine"
        >
          Reset edits
        </button>
        <button
          type="button"
          onClick={handleDelete}
          className="rounded-2xl bg-[#fff2ef] px-5 py-3 text-sm font-semibold text-[#8a4538]"
        >
          Delete medication
        </button>
      </div>
    </article>
  );
}

function NewMedicationForm({ onAdd, createDraft }) {
  const [draft, setDraft] = useState(() => createDraft());

  function updateField(field, value) {
    setDraft((currentDraft) => ({ ...currentDraft, [field]: value }));
  }

  function updateTime(index, value) {
    setDraft((currentDraft) => ({
      ...currentDraft,
      times: currentDraft.times.map((time, timeIndex) =>
        timeIndex === index ? value : time
      )
    }));
  }

  function addTime() {
    setDraft((currentDraft) => ({
      ...currentDraft,
      times: [...currentDraft.times, "09:00"]
    }));
  }

  function handleAdd() {
    if (!draft.name.trim()) {
      return;
    }

    onAdd({
      ...draft,
      name: draft.name.trim(),
      dose: draft.dose.trim(),
      instructions: draft.instructions.trim()
    });
    setDraft(createDraft());
  }

  return (
    <section className="rounded-[1.75rem] bg-white p-5 shadow-card">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-display text-pine">Add medication</h2>
        <p className="text-sm text-ink/70">
          Add another medication later without changing any existing doses.
        </p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-ink/70">
            Medication name
          </span>
          <input
            value={draft.name}
            onChange={(event) => updateField("name", event.target.value)}
            className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-ink/70">
            Dose
          </span>
          <input
            value={draft.dose}
            onChange={(event) => updateField("dose", event.target.value)}
            className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="mb-2 block text-sm font-semibold text-ink/70">
            Timing instructions
          </span>
          <input
            value={draft.instructions}
            onChange={(event) =>
              updateField("instructions", event.target.value)
            }
            className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-ink/70">
            Frequency label
          </span>
          <input
            value={draft.frequencyLabel}
            onChange={(event) =>
              updateField("frequencyLabel", event.target.value)
            }
            className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
          />
        </label>

        <div className="space-y-3">
          <span className="mb-2 block text-sm font-semibold text-ink/70">
            Scheduled times
          </span>
          {draft.times.map((time, index) => (
            <input
              key={`new-time-${index}`}
              type="time"
              value={time}
              onChange={(event) => updateTime(index, event.target.value)}
              className="w-full rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
            />
          ))}
          <button
            type="button"
            onClick={addTime}
            className="rounded-2xl bg-mist px-4 py-3 text-sm font-semibold text-pine"
          >
            Add time
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className="mt-5 rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-white"
      >
        Add medication
      </button>
    </section>
  );
}

function MedicationSettingsPage() {
  const {
    addMedication,
    createMedicationDraft,
    deleteMedication,
    saveMedication,
    settings,
    todayKey
  } = useTracker();

  const feedOccurrences = useMemo(
    () => buildFeedOccurrencesForDate(todayKey, settings.feedSettings),
    [settings.feedSettings, todayKey]
  );

  return (
    <div className="space-y-6">
      <section className="rounded-[1.75rem] border border-butter/70 bg-[#fffdf1] p-5 shadow-card">
        <h2 className="text-2xl font-display text-pine">Medication settings</h2>
        <p className="mt-3 text-sm text-ink/80">
          This app is only a tracking tool and does not provide medical advice.
          Medication doses and timing should follow the child&apos;s
          clinician&apos;s instructions.
        </p>
      </section>

      <NewMedicationForm onAdd={addMedication} createDraft={createMedicationDraft} />

      {settings.medications.map((medication) => {
        const resolvedTimes = resolveMedicationTimes(
          todayKey,
          medication,
          feedOccurrences
        ).map((item) => item.time);

        return (
          <MedicationCard
            key={medication.id}
            medication={medication}
            resolvedTimes={resolvedTimes}
            onSave={saveMedication}
            onDelete={deleteMedication}
          />
        );
      })}
    </div>
  );
}

export default MedicationSettingsPage;
