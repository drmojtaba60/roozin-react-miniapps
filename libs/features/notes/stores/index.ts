import { noteSchema } from "../schemas/note";
import { collection } from "../../../shared/storage";
import type { Item } from "../types";
export const useItems = collection<Item>("roozin-notes", noteSchema);
