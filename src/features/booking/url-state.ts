import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import { dateParam } from "@/shared/lib/date-param";

// Every choice lives in the URL, so refresh, the Back button and shared links all work.
const parsers = {
  service: parseAsInteger,
  barber: parseAsInteger,
  date: dateParam,
  time: parseAsString,
};

export const useBookingParams = () => useQueryStates(parsers, { history: "push" });
