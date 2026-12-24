import { z } from "zod";
import { requiredText, recordId } from "../../../shared/forms/rules.ts";
export const noteSchema = z.object({
  id: recordId,
  title: requiredText("عنوان یادداشت را وارد کنید."),
  body: z.string(),
  pinned: z.boolean(),
  updated: z.number(),
});
