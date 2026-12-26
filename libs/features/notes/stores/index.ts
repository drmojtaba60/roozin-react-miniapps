import { noteSchema } from "../schemas/note";
import { collection } from "../../../shared";
import type { Item } from "../types";
export const useItems = collection<Item>("roozin-notes", noteSchema);
