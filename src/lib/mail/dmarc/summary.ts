/** Totals DMARC reports by sending address and by reporting organisation. Pure. */
import { MAIL_DOMAIN } from "../mailboxes";
import type { DmarcReport } from "./types";

export interface DmarcTotals {
  messages: number;
  passed: number;
  failed: number;
}

export interface DmarcSource extends DmarcTotals {
  ip: string;
  /** Best guess at the service, from signatures that verified for our domain. */
  service: string;
  status: "passing" | "mixed" | "failing";
  spfFailed: number;
  dkimFailed: number;
  quarantined: number;
  rejected: number;
  headerFrom: string[];
  reporters: string[];
  lastSeen: number;
}

export interface DmarcSummary extends DmarcTotals {
  reports: number;
  begin: number;
  end: number;
  sources: DmarcSource[];
  reporters: (DmarcTotals & { org: string; reports: number })[];
}

const emptyTotals = (): DmarcTotals => ({ messages: 0, passed: 0, failed: 0 });

function add(totals: DmarcTotals, count: number, passed: boolean) {
  totals.messages += count;
  totals[passed ? "passed" : "failed"] += count;
}

const addUnique = (list: string[], value: string) => {
  if (value && !list.includes(value)) list.push(value);
};

const ourDomain = (domain: string) =>
  domain === MAIL_DOMAIN || domain.endsWith(`.${MAIL_DOMAIN}`);

/** DKIM selectors that identify a sending service (add the ones you use). */
const SERVICE_BY_SELECTOR: Record<string, string> = { resend: "Resend" };

export function summarizeDmarc(reports: DmarcReport[]): DmarcSummary {
  const totals = emptyTotals();
  const sources = new Map<string, DmarcSource>();
  const reporters = new Map<string, DmarcSummary["reporters"][number]>();
  const seen = new Set<string>();
  let begin = 0;
  let end = 0;

  for (const report of reports) {
    // Providers sometimes deliver the same report twice
    const key = JSON.stringify([report.org, report.reportId]);
    if (seen.has(key)) continue;
    seen.add(key);

    begin = begin ? Math.min(begin, report.begin) : report.begin;
    end = Math.max(end, report.end);

    const reporter = reporters.get(report.org) ?? { org: report.org, reports: 0, ...emptyTotals() };
    reporter.reports++;
    reporters.set(report.org, reporter);

    for (const record of report.records) {
      const passed = record.dkimAligned || record.spfAligned;
      add(totals, record.count, passed);
      add(reporter, record.count, passed);

      let source = sources.get(record.sourceIp);
      if (!source) {
        source = {
          ip: record.sourceIp,
          service: "",
          status: "passing",
          ...emptyTotals(),
          spfFailed: 0,
          dkimFailed: 0,
          quarantined: 0,
          rejected: 0,
          headerFrom: [],
          reporters: [],
          lastSeen: 0,
        };
        sources.set(record.sourceIp, source);
      }
      add(source, record.count, passed);
      if (!record.spfAligned) source.spfFailed += record.count;
      if (!record.dkimAligned) source.dkimFailed += record.count;
      if (record.disposition === "quarantine") source.quarantined += record.count;
      if (record.disposition === "reject") source.rejected += record.count;
      source.lastSeen = Math.max(source.lastSeen, report.end);
      addUnique(source.headerFrom, record.headerFrom);
      addUnique(source.reporters, report.org);

      // A signature only identifies the sender if it verified for our domain
      for (const d of record.dkim) {
        if (d.result !== "pass" || !ourDomain(d.domain)) continue;
        source.service ||= SERVICE_BY_SELECTOR[d.selector] ?? "";
      }
    }
  }

  for (const source of sources.values()) {
    source.status = !source.failed ? "passing" : !source.passed ? "failing" : "mixed";
  }

  return {
    ...totals,
    reports: seen.size,
    begin,
    end,
    // Problems first, then by volume
    sources: [...sources.values()].sort(
      (a, b) => b.failed - a.failed || b.messages - a.messages,
    ),
    reporters: [...reporters.values()].sort((a, b) => b.messages - a.messages),
  };
}

/** The window the admin view reads: reports newer than this many days. */
export const DMARC_WINDOW_DAYS = 30;

/** Whether an ISO timestamp falls inside the window ending at `now`. */
export function isWithinWindow(
  iso: string,
  now: number = Date.now(),
  days: number = DMARC_WINDOW_DAYS,
): boolean {
  const time = new Date(iso).getTime();
  return Number.isFinite(time) && now - time <= days * 24 * 60 * 60 * 1000;
}
