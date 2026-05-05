const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit"
});

const longDateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric"
});

const shortDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric"
});

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit"
});

export function padNumber(value) {
  return String(value).padStart(2, "0");
}

export function getDateKey(date = new Date()) {
  return `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}-${padNumber(
    date.getDate()
  )}`;
}

export function parseTimeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes) {
  const wrappedMinutes = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(wrappedMinutes / 60);
  const minutes = wrappedMinutes % 60;
  return `${padNumber(hours)}:${padNumber(minutes)}`;
}

export function combineDateAndTime(dateKey, time) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

export function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

export function addMinutesToTime(time, minutes) {
  return minutesToTime(parseTimeToMinutes(time) + minutes);
}

export function formatTime(value) {
  const date =
    value instanceof Date ? value : combineDateAndTime(getDateKey(), value);
  return timeFormatter.format(date);
}

export function formatLongDate(date = new Date()) {
  return longDateFormatter.format(date);
}

export function formatShortDate(dateOrKey) {
  const value =
    typeof dateOrKey === "string"
      ? combineDateAndTime(dateOrKey, "12:00")
      : dateOrKey;
  return shortDateFormatter.format(value);
}

export function formatDateTime(value) {
  return dateTimeFormatter.format(new Date(value));
}

export function minutesFromNow(date, now = new Date()) {
  return Math.round((date.getTime() - now.getTime()) / 60000);
}
