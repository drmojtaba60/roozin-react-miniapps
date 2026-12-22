import { collection } from "../../../shared";
import type { Meeting } from "../types";
export const useMeetings = collection<Meeting>("roozin-meetings");
