import { field, input } from "../../ui.js";

const endOfDay = (day) => (day ? new Date(`${day}T23:59:59`).toISOString() : null);

function localDay(iso) {
  const at = new Date(iso);
  return new Date(at - at.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function expiryField(key) {
  const before = key?.expiresAt ? localDay(key.expiresAt) : "";
  const day = input({ type: "date", value: before });
  return {
    element: field("Expires", day, "Empty: never."),
    // An unchanged date is left out: a key that has expired can still be renamed.
    read: () => (key && day.value === before ? {} : { expiresAt: endOfDay(day.value) }),
  };
}
