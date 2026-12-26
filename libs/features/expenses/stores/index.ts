import { storedExpenseSchema } from "../schemas/expense";
import { collection } from "../../../shared/storage";
import type { Item } from "../types";
export const useItems = collection<Item>(
  "roozin-expenses",
  storedExpenseSchema,
);
