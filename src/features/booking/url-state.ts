import { createParser, parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { isDateString, todayString } from "./lib/dates";

// Every choice lives in the URL, so refresh, the Back button and shared links all work.
const dateParser = createParser({
  parse: (value) => (isDateString(value) ? value : null),
  serialize: (value: string) => value,
});

const parsers = {
  service: parseAsInteger,
  barber: parseAsInteger,
  date: dateParser.withDefault(todayString()),
  time: parseAsString,
};

export const useBookingParams = () => useQueryStates(parsers, { history: "push" });
