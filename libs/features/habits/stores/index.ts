import { habitSchema } from "../schemas/habit";
import { collection } from "../../../shared";
import type { Item } from "../types";
export const useItems = collection<Item>("roozin-habits", habitSchema);
