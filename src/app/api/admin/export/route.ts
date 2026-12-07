import { BUDGET, SERVICE, TIMELINE } from "@/lib/catalog";
import { isAdmin } from "@/lib/auth";
import { listLeads } from "@/lib/store";

/** GET /api/admin/export — CSV of all leads for the sales team (admin only). */
export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });

  const leads = await listLeads();
  // Prefix cells that start with a formula character so a spreadsheet won't execute them.
  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = ["created_at", "status", "score", "tier", "name", "email", "phone", "company", "industry", "service", "budget", "timeline", "est_cost_low_inr", "est_cost_high_inr", "est_weeks_low", "est_weeks_high", "budget_fit", "message", "blueprint_id"];
  const rows = leads.map((l) => [
    l.createdAt, l.status, l.score.score, l.score.tier, l.name, l.email, l.phone, l.company, l.scope.industry,
    SERVICE[l.scope.service].label, BUDGET[l.scope.budget].label, TIMELINE[l.scope.timeline].label,
    l.blueprint.costInr.low, l.blueprint.costInr.high, l.blueprint.weeks.low, l.blueprint.weeks.high,
    l.blueprint.budgetFit, l.message, l.id,
  ]);
  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cynbit-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
