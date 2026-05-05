import { useMemo, useState } from "react";
import { useTracker } from "../context/TrackerContext";
import { formatDateTime, formatShortDate } from "../utils/dateTime";

function downloadCsv(rows) {
  const header = ["Date", "Item", "Dose", "Status", "Notes", "Recorded at"];
  const csv = [header, ...rows]
    .map((row) =>
      row
        .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `babymedtrack-history-${Date.now()}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function HistoryPage() {
  const { actions, settings } = useTracker();
  const [selectedItem, setSelectedItem] = useState("all");

  const items = useMemo(
    () => [
      "all",
      ...new Set([
        "Feed",
        ...settings.medications.map((medication) => medication.name),
        ...actions.map((action) => action.name)
      ])
    ],
    [actions, settings.medications]
  );

  const filteredActions = useMemo(
    () =>
      [...actions]
        .sort((left, right) => new Date(right.actionAt) - new Date(left.actionAt))
        .filter((action) =>
          selectedItem === "all" ? true : action.name === selectedItem
        ),
    [actions, selectedItem]
  );

  function handleExportCsv() {
    const rows = filteredActions.map((action) => [
      formatShortDate(action.dateKey),
      action.name,
      action.dose,
      action.status,
      action.notes,
      formatDateTime(action.actionAt)
    ]);

    downloadCsv(rows);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[1.75rem] bg-white p-5 shadow-card print:shadow-none">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-display text-pine">History log</h2>
            <p className="mt-2 text-sm text-ink/70">
              Review what was given, skipped, and when. Use print to save a PDF
              for appointments.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 print:hidden">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-ink/70">
                Filter by item
              </span>
              <select
                value={selectedItem}
                onChange={(event) => setSelectedItem(event.target.value)}
                className="rounded-2xl border border-pine/10 px-4 py-3 outline-none focus:border-pine/30 focus:ring-2 focus:ring-sage"
              >
                {items.map((item) => (
                  <option key={item} value={item}>
                    {item === "all" ? "All items" : item}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={handleExportCsv}
              className="self-end rounded-2xl bg-pine px-5 py-3 text-sm font-semibold text-white"
            >
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="self-end rounded-2xl bg-mist px-5 py-3 text-sm font-semibold text-pine"
            >
              Print / PDF
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-[1.5rem] border border-pine/10">
          <div className="overflow-x-auto">
            <table className="min-w-full bg-white text-left text-sm">
              <thead className="bg-mist text-pine">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">Dose</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Notes</th>
                  <th className="px-4 py-3 font-semibold">Recorded at</th>
                </tr>
              </thead>
              <tbody>
                {filteredActions.length ? (
                  filteredActions.map((action) => (
                    <tr key={action.id} className="border-t border-pine/10">
                      <td className="px-4 py-3">{formatShortDate(action.dateKey)}</td>
                      <td className="px-4 py-3 font-semibold text-pine">
                        {action.name}
                      </td>
                      <td className="px-4 py-3">{action.dose}</td>
                      <td className="px-4 py-3 capitalize">{action.status}</td>
                      <td className="px-4 py-3 text-ink/70">
                        {action.notes || "—"}
                      </td>
                      <td className="px-4 py-3">
                        {formatDateTime(action.actionAt)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-ink/70">
                      No history entries match this filter yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HistoryPage;
