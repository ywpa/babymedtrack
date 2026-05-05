export const DEFAULT_FEED_SETTINGS = {
  firstFeedTime: "06:00",
  intervalHours: 4,
  totalFeeds: 6,
  useCustomTimes: false,
  customTimes: ["02:00", "06:00", "10:00", "14:00", "18:00", "22:00"]
};

export const DEFAULT_REMINDER_SETTINGS = {
  enabled: true,
  notifyBeforeMinutes: 0,
  repeatMinutes: 2,
  browserNotificationsEnabled: true,
  soundEnabled: true
};

export const DEFAULT_MEDICATIONS = [
  {
    id: "omeprazole",
    name: "Omeprazole",
    dose: "1 cc",
    instructions: "30 minutes before food",
    frequencyLabel: "Twice daily",
    enabled: true,
    scheduleMode: "relative",
    relativeAnchors: [
      { slotIndex: 1, offsetMinutes: -30 },
      { slotIndex: 4, offsetMinutes: -30 }
    ],
    times: ["05:30", "17:30"]
  },
  {
    id: "aspirin",
    name: "Aspirin",
    dose: "1 cc",
    instructions: "With food",
    frequencyLabel: "Once daily",
    enabled: true,
    scheduleMode: "relative",
    relativeAnchors: [{ slotIndex: 2, offsetMinutes: 0 }],
    times: ["10:00"]
  },
  {
    id: "iron",
    name: "Iron",
    dose: "3 drops",
    instructions: "Daily",
    frequencyLabel: "Once daily",
    enabled: true,
    scheduleMode: "absolute",
    relativeAnchors: [],
    times: ["12:00"]
  },
  {
    id: "vitamin-d",
    name: "Vitamin D",
    dose: "2 drops",
    instructions: "Daily",
    frequencyLabel: "Once daily",
    enabled: true,
    scheduleMode: "absolute",
    relativeAnchors: [],
    times: ["12:05"]
  }
];

export const DEFAULT_SETTINGS = {
  medications: DEFAULT_MEDICATIONS,
  feedSettings: DEFAULT_FEED_SETTINGS,
  handoffNotes: "",
  reminderSettings: DEFAULT_REMINDER_SETTINGS
};

export function mergeSettingsWithDefaults(settings = {}) {
  return {
    ...DEFAULT_SETTINGS,
    ...settings,
    medications: Array.isArray(settings.medications)
      ? settings.medications
      : DEFAULT_MEDICATIONS,
    feedSettings: {
      ...DEFAULT_FEED_SETTINGS,
      ...settings.feedSettings
    },
    reminderSettings: {
      ...DEFAULT_REMINDER_SETTINGS,
      ...settings.reminderSettings
    },
    handoffNotes: settings.handoffNotes ?? ""
  };
}
