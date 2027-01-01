/** For example "8 January 2027", in the reader's own time zone. */
export const formatDate = (value: string): string =>
  new Date(value).toLocaleDateString("en-GB", { dateStyle: "long" });

/** For example "Friday 8 January at 15:00", in the reader's own time zone. */
export const formatDateTime = (value: string): string =>
  new Date(value).toLocaleString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
