import { habitSchema } from "../schemas/habit";
import { collection } from "../../../shared/storage";
import type { Item } from "../types";
export const useItems = collection<Item>("roozin-habits", habitSchema);
