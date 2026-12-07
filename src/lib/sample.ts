import { estimate } from "./engine";
import { submissionSchema } from "./schema";
import { templateSummary } from "./summary";

/** A fixed example used by /sample so visitors can preview the output first. */
export const SAMPLE_SUBMISSION = submissionSchema.parse({
  service: "web-app",
  features: ["auth", "admin", "payments", "analytics", "notifications"],
  platforms: ["web"],
  stage: "mvp",
  timeline: "half",
  budget: "5to10",
  industry: "Retail & e-commerce",
  name: "Asha Mehta",
  email: "asha@example.com",
  company: "Acme Retail",
  message: "We run 12 stores and want customers to order online for store pickup, with loyalty points.",
});

export const SAMPLE_BLUEPRINT = estimate(SAMPLE_SUBMISSION);
export const SAMPLE_SUMMARY = templateSummary(SAMPLE_SUBMISSION, SAMPLE_BLUEPRINT);
