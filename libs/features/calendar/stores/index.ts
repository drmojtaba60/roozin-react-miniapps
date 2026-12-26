import { meetingSchema } from "../schemas/meeting";
import { collection } from "../../../shared/storage";
import type { Meeting } from "../types";
export const useMeetings = collection<Meeting>(
  "roozin-meetings",
  meetingSchema,
);
