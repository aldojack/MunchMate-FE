/** For example "Friday 8 January at 15:00", in the reader's own time zone. */
export const formatDateTime = (value: string): string =>
  new Date(value).toLocaleString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
