import { z } from "zod";

export const ActionIconKeySchema = z.enum([
  "window",
  "workout",
  "metro",
  "plant",
  "mask",
  "water",
]);

export const DailyPlanSchema = z.object({
  headline_tip: z.string().min(10).max(140),
  actions: z
    .array(
      z.object({
        id: z.string(),
        title: z.string().min(4).max(48),
        icon_key: ActionIconKeySchema,
        detail: z.string().min(10).max(180),
      }),
    )
    .length(4),
});

export const ChatReplySchema = z.object({
  reply: z.string().min(5).max(500),
  suggested_actions: z.array(z.string().max(40)).max(2),
  disclaimer_needed: z.boolean(),
});

export type ActionIconKey = z.infer<typeof ActionIconKeySchema>;
export type DailyPlan = z.infer<typeof DailyPlanSchema>;
export type ChatReply = z.infer<typeof ChatReplySchema>;
