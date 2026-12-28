export function formatDateRange(startISO: string, endISO: string): string {
  const start = new Date(`${startISO}T00:00:00`);
  const end = new Date(`${endISO}T00:00:00`);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return `${startISO} – ${endISO}`;
  }

  const month = (d: Date) => d.toLocaleString("en-US", { month: "long" });
  const day = (d: Date) => String(d.getDate()).padStart(2, "0");

  const sameMonth = start.getMonth() === end.getMonth();
  const sameYear = start.getFullYear() === end.getFullYear();

  if (sameMonth && sameYear) {
    return `${month(start)} ${day(start)}-${day(end)}, ${start.getFullYear()}`;
  }
  if (sameYear) {
    return `${month(start)} ${day(start)} – ${month(end)} ${day(end)}, ${start.getFullYear()}`;
  }
  return `${month(start)} ${day(start)}, ${start.getFullYear()} – ${month(end)} ${day(end)}, ${end.getFullYear()}`;
}
