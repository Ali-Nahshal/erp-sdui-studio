import { z } from "zod";
import { sduiNodeSchema } from "./node";

/** One row from GET /api/layouts - note it carries no schema payload. */
export const layoutListItemSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  category: z.enum(["Form", "Dashboard"]),
  isPublished: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

/** GET /api/layouts/{slug} - the same row plus the recursive tree. */
export const layoutDetailSchema = layoutListItemSchema.extend({
  schema: sduiNodeSchema,
});

export type LayoutListItem = z.infer<typeof layoutListItemSchema>;
export type LayoutDetail = z.infer<typeof layoutDetailSchema>;
