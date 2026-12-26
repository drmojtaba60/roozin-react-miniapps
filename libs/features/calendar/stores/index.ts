import { meetingSchema } from "../schemas/meeting";
import { collection } from "../../../shared";
import type { Meeting } from "../types";
export const useMeetings = collection<Meeting>(
  "roozin-meetings",
  meetingSchema,
);
