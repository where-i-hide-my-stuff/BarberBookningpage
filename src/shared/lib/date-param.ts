import { createParser } from "nuqs";
import { isDateString, todayString } from "./dates";

/** A "YYYY-MM-DD" URL parameter that falls back to today when missing or malformed. */
export const dateParam = createParser({
  parse: (value) => (isDateString(value) ? value : null),
  serialize: (value: string) => value,
}).withDefault(todayString());
