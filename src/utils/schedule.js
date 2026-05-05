import {
  addMinutes,
  combineDateAndTime,
  getDateKey,
  minutesFromNow,
  minutesToTime,
  parseTimeToMinutes
} from "./dateTime";

function createOccurrenceId(itemType, itemId, scheduledAt) {
  return `${itemType}:${itemId}:${scheduledAt.toISOString()}`;
}

function dateToTimeInput(date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
}

export function getFeedTimesPreview(feedSettings) {
  if (feedSettings.useCustomTimes) {
    return [...feedSettings.customTimes].sort((left, right) =>
      left.localeCompare(right)
    );
  }

  const previewDate = getDateKey();
  return buildFeedOccurrencesForDate(previewDate, feedSettings).map(
    (feed) => feed.time
  );
}

export function buildFeedOccurrencesForDate(dateKey, feedSettings) {
  if (feedSettings.useCustomTimes) {
    return [...feedSettings.customTimes]
      .sort((left, right) => left.localeCompare(right))
      .map((time, index) => {
        const scheduledAt = combineDateAndTime(dateKey, time);

        return {
          id: createOccurrenceId("feed", `feed-${index}`, scheduledAt),
          itemId: `feed-${index}`,
          itemType: "feed",
          name: "Feed",
          dose: "1 feed",
          instructions: "Every 4 hours",
          time,
          scheduledAt,
          slotIndex: index
        };
      });
  }

  // We create feed times by anchoring to the configured first feed time and
  // then generating a rolling 24-hour sequence in 4-hour steps. By producing
  // occurrences around the target day and filtering back down to that calendar
  // day, the dashboard consistently shows six feeds even when one falls after
  // midnight, such as a 2:00 AM feed from a 6:00 AM starting schedule.
  const intervalMinutes = feedSettings.intervalHours * 60;
  const firstFeedMinutes = parseTimeToMinutes(feedSettings.firstFeedTime);
  const feedCandidates = [];

  for (
    let offset = -feedSettings.totalFeeds;
    offset < feedSettings.totalFeeds * 2;
    offset += 1
  ) {
    const totalMinutes = firstFeedMinutes + offset * intervalMinutes;
    const dayOffset = Math.floor(totalMinutes / 1440);
    const time = minutesToTime(totalMinutes);
    const anchorDate = combineDateAndTime(dateKey, "00:00");
    anchorDate.setDate(anchorDate.getDate() + dayOffset);
    const occurrenceDateKey = getDateKey(anchorDate);
    const scheduledAt = combineDateAndTime(occurrenceDateKey, time);

    if (occurrenceDateKey === dateKey) {
      feedCandidates.push({
        id: createOccurrenceId("feed", `feed-${offset}`, scheduledAt),
        itemId: `feed-${offset}`,
        itemType: "feed",
        name: "Feed",
        dose: "1 feed",
        instructions: "Every 4 hours",
        time,
        scheduledAt
      });
    }
  }

  return feedCandidates
    .sort((left, right) => left.scheduledAt - right.scheduledAt)
    .map((feed, index) => ({
      ...feed,
      slotIndex: index
    }));
}

export function resolveMedicationTimes(dateKey, medication, feedOccurrences) {
  if (medication.scheduleMode === "relative" && medication.relativeAnchors?.length) {
    return medication.relativeAnchors
      .map((anchor, index) => {
        const relatedFeed = feedOccurrences[anchor.slotIndex];

        if (!relatedFeed) {
          return null;
        }

        const scheduledAt = addMinutes(
          relatedFeed.scheduledAt,
          anchor.offsetMinutes
        );

        return {
          time: dateToTimeInput(scheduledAt),
          scheduledAt,
          slotIndex: index
        };
      })
      .filter(Boolean);
  }

  return medication.times.map((time, index) => ({
    time,
    scheduledAt: combineDateAndTime(dateKey, time),
    slotIndex: index
  }));
}

export function buildMedicationOccurrencesForDate(
  dateKey,
  medications,
  feedOccurrences
) {
  return medications
    .filter((medication) => medication.enabled)
    .flatMap((medication) =>
      resolveMedicationTimes(dateKey, medication, feedOccurrences).map(
        ({ time, scheduledAt, slotIndex }) => ({
          id: createOccurrenceId("med", medication.id, scheduledAt),
          itemId: medication.id,
          itemType: "medication",
          name: medication.name,
          dose: medication.dose,
          instructions: medication.instructions,
          time,
          scheduledAt,
          slotIndex
        })
      )
    )
    .sort((left, right) => left.scheduledAt - right.scheduledAt);
}

export function buildTodaySchedule(dateKey, settings) {
  const feeds = buildFeedOccurrencesForDate(dateKey, settings.feedSettings);
  const medications = buildMedicationOccurrencesForDate(
    dateKey,
    settings.medications,
    feeds
  );

  return [...feeds, ...medications].sort(
    (left, right) => left.scheduledAt - right.scheduledAt
  );
}

export function getLatestActionsByOccurrence(actions) {
  return actions.reduce((accumulator, action) => {
    const current = accumulator[action.occurrenceId];

    if (!current || new Date(current.actionAt) < new Date(action.actionAt)) {
      accumulator[action.occurrenceId] = action;
    }

    return accumulator;
  }, {});
}

export function enrichScheduleItems(items, latestActions, now = new Date()) {
  return items.map((item) => {
    const latestAction = latestActions[item.id];
    const minutesUntilDue = minutesFromNow(item.scheduledAt, now);
    const isComplete = Boolean(latestAction);
    const isOverdue = !isComplete && minutesUntilDue < -30;
    const isDueNow = !isComplete && minutesUntilDue <= 30;
    const isUpcoming = !isComplete && minutesUntilDue > 30;

    return {
      ...item,
      latestAction,
      minutesUntilDue,
      state: isComplete
        ? "completed"
        : isOverdue
          ? "overdue"
          : isDueNow
            ? "due"
            : "upcoming",
      isComplete,
      isOverdue,
      isDueNow,
      isUpcoming
    };
  });
}

export function splitDashboardSections(items) {
  return {
    dueNow: items.filter((item) => item.isDueNow || item.isOverdue),
    upcoming: items.filter((item) => item.isUpcoming),
    completed: items.filter((item) => item.isComplete)
  };
}

export function getMostRecentGiven(actions, itemType) {
  return actions
    .filter((action) => action.itemType === itemType && action.status === "given")
    .sort((left, right) => new Date(right.actionAt) - new Date(left.actionAt))[0];
}
