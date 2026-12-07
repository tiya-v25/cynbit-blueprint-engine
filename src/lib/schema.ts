import { z } from "zod";
import {
  BUDGETS,
  FEATURES,
  INDUSTRIES,
  PLATFORMS,
  SERVICES,
  STAGES,
  TIMELINES,
} from "./catalog";

const ids = <T extends readonly { id: string }[]>(list: T) =>
  list.map((x) => x.id) as [T[number]["id"], ...T[number]["id"][]];

/** Project scope only — what the estimation engine needs. Safe to run on the client. */
export const scopeSchema = z.object({
  service: z.enum(ids(SERVICES)),
  features: z.array(z.enum(ids(FEATURES))).max(FEATURES.length).default([]),
  platforms: z.array(z.enum(ids(PLATFORMS))).min(1, "Pick at least one platform"),
  stage: z.enum(ids(STAGES)),
  timeline: z.enum(ids(TIMELINES)),
  budget: z.enum(ids(BUDGETS)),
  industry: z.enum(INDUSTRIES),
});

/** Full submission: scope + contact details. Validated again on the server. */
export const submissionSchema = scopeSchema.extend({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.email("Please enter a valid email").max(120),
  company: z.string().trim().max(120).optional().default(""),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+\d\s()-]*$/, "Digits, spaces and + only")
    .optional()
    .default(""),
  message: z.string().trim().max(2000).optional().default(""),
  /** Honeypot: real users never see or fill this field. */
  website: z.string().max(0, "Bot detected").optional().default(""),
});

export type Scope = z.infer<typeof scopeSchema>;
export type Submission = z.infer<typeof submissionSchema>;
