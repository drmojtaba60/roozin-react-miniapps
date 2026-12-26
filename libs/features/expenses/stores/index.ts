import { storedExpenseSchema } from "../schemas/expense";
import { collection } from "../../../shared";
import type { Item } from "../types";
export const useItems = collection<Item>(
  "roozin-expenses",
  storedExpenseSchema,
);
