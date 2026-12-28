import { NETWORKS, NETWORK_IDS } from "./data";
import { fmtDate, fmtMoney } from "./dates";
import { docView, previewRows, sourceDrift } from "./engine";
import type { DemoState } from "./types";

export interface Exception {
  id: string;
  tone: "warning" | "danger" | "info";
  title: string;
  detail: string;
  target: { kind: "publisher" | "buyer" | "doc"; id: string; side?: "AR" | "AP" } | null;
}

export function exceptions(state: DemoState): Exception[] {
  const out: Exception[] = [];
  for (const p of [...state.publishers, ...state.buyers]) {
    if (!p.terms)
      out.push({ id: `terms-${p.id}`, tone: "warning", title: `${p.name}: needs terms`, detail: "No payment terms configured. Generation is skipped until terms are set.", target: { kind: p.kind, id: p.id } });
    const un = p.networks.find((n) => !n.mapped);
    if (un)
      out.push({ id: `map-${p.id}`, tone: "warning", title: `${p.name}: unresolved mapping`, detail: `${NETWORKS[un.network].name} ID is not mapped to this profile.`, target: { kind: p.kind, id: p.id } });
  }
  for (const p of state.publishers)
    if (p.complianceHold)
      out.push({ id: `hold-${p.id}`, tone: "danger", title: `${p.name}: compliance hold`, detail: p.exceptionNotes || "Payouts are held.", target: { kind: "publisher", id: p.id } });
  for (const n of NETWORK_IDS)
    if (state.sync[n].stale)
      out.push({ id: `sync-${n}`, tone: "warning", title: `${NETWORKS[n].name} sync is stale`, detail: `Last good import ${fmtDate(state.sync[n].lastSync)}. Periods past that cutoff are skipped.`, target: null });
  for (const d of state.docs) {
    const drift = sourceDrift(state, d);
    if (drift)
      out.push({ id: `drift-${d.id}`, tone: "info", title: `${d.number}: adjustment review`, detail: `Source changed by ${fmtMoney(drift, d.currency)} after the snapshot.`, target: { kind: "doc", id: d.id, side: d.side } });
  }
  const held = previewRows(state).filter((r) => (r.status === "ready" || r.status === "open") && r.held > 0);
  if (held.length) {
    const total = held.reduce((s, r) => s + r.held, 0);
    out.push({ id: "held", tone: "info", title: `${held.length} periods carry held or disputed amounts`, detail: `About ${fmtMoney(total)} is excluded from billing and flagged for review.`, target: null });
  }
  return out;
}

export function overdueCount(state: DemoState): number {
  return state.docs.filter((d) => docView(state, d).overdue).length;
}
