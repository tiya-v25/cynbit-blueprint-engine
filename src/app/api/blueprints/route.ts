import { after, type NextRequest } from "next/server";
import { SERVICE } from "@/lib/catalog";
import { estimate, formatInr } from "@/lib/engine";
import { rateLimit } from "@/lib/rateLimit";
import { submissionSchema } from "@/lib/schema";
import { scoreLead } from "@/lib/scoring";
import { newId, saveLead, type LeadRecord } from "@/lib/store";
import { writeSummary } from "@/lib/summary";

/**
 * POST /api/blueprints
 * Validates a wizard submission, recomputes the blueprint server-side
 * (never trusting client numbers), scores the lead, stores it and returns
 * the id of the shareable blueprint page.
 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = rateLimit(ip);
  if (!limit.ok) {
    return Response.json(
      { error: "Too many blueprints from this network. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Please check the highlighted fields.", fields: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const submission = parsed.data;
  const blueprint = estimate(submission);
  const score = scoreLead(submission, blueprint);
  const summary = await writeSummary(submission, blueprint);

  const { name, email, company, phone, message, website: _honeypot, ...scope } = submission;
  void _honeypot;
  const record: LeadRecord = {
    id: newId(),
    createdAt: new Date().toISOString(),
    status: "new",
    name, email, company, phone, message,
    scope,
    blueprint,
    summary: summary.text,
    summarySource: summary.source,
    score,
  };

  try {
    await saveLead(record);
  } catch (err) {
    console.error("[api/blueprints] save failed", err);
    return Response.json({ error: "We couldn't save your blueprint. Please try again." }, { status: 500 });
  }

  // Best-effort notification to the sales channel (Slack/Discord/any webhook)
  // after the response is sent, so the visitor never waits on it.
  const webhook = process.env.LEAD_WEBHOOK_URL;
  if (webhook) {
    after(async () => {
      const origin = req.nextUrl.origin;
      const text = `New ${score.tier.toUpperCase()} lead (${score.score}/100): ${name}${company ? ` · ${company}` : ""} — ${SERVICE[scope.service].label}, ${formatInr(blueprint.costInr.low)}–${formatInr(blueprint.costInr.high)}. ${origin}/admin`;
      await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, content: text }),
        signal: AbortSignal.timeout(5000),
      }).catch((e) => console.warn("[api/blueprints] webhook failed", e));
    });
  }

  return Response.json({ id: record.id }, { status: 201 });
}
