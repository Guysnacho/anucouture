/**
 * Reads DMARC aggregate reports: unpacks the attachment (gzip, zip or plain
 * XML, with Node's built-in zlib) and turns the XML into a typed report.
 * Every size is capped, because anyone can email the DMARC address.
 */
import { gunzipSync, inflateRawSync } from "node:zlib";
import { MAIL_DOMAIN } from "../mailboxes";
import { child, childrenOf, parseXml, textOf } from "./xml";
import type { DmarcRecord, DmarcReport } from "./types";

export const MAX_REPORT_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const MAX_XML_BYTES = 10 * 1024 * 1024;
const MAX_ZIP_ENTRIES = 5;
const MAX_RECORDS = 5000;

/** Returns the XML documents inside a .gz, .zip or plain .xml attachment. */
export function unpackReport(file: Buffer): string[] {
  if (file[0] === 0x1f && file[1] === 0x8b) {
    return [gunzipSync(file, { maxOutputLength: MAX_XML_BYTES }).toString("utf8")];
  }
  if (file.length > 4 && file.readUInt32LE(0) === 0x04034b50) return unzip(file);
  if (
    file
      .subarray(0, 200)
      .toString("utf8")
      .replace(/^﻿/, "")
      .trimStart()
      .startsWith("<")
  ) {
    if (file.length > MAX_XML_BYTES) throw new Error("report is too large");
    return [file.toString("utf8")];
  }
  throw new Error("not a gzip, zip or XML file");
}

/** Minimal zip reader (stored and deflated entries) with an output limit. */
function unzip(zip: Buffer): string[] {
  // The end-of-central-directory record sits in the last 64 KB
  let end = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65_557); i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error("damaged zip file");

  const entries = zip.readUInt16LE(end + 10);
  if (entries > MAX_ZIP_ENTRIES) throw new Error("zip has too many files");

  const documents: string[] = [];
  let at = zip.readUInt32LE(end + 16);
  let total = 0;
  for (let i = 0; i < entries; i++) {
    if (at + 46 > zip.length || zip.readUInt32LE(at) !== 0x02014b50) {
      throw new Error("damaged zip file");
    }
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const local = zip.readUInt32LE(at + 42);
    const name = zip.toString("utf8", at + 46, at + 46 + nameLength);
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
    if (!name.toLowerCase().endsWith(".xml")) continue;

    if (local + 30 > zip.length) throw new Error("damaged zip file");
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = zip.subarray(start, start + size);
    if (method !== 0 && method !== 8) throw new Error("unsupported zip compression");
    const xml =
      method === 8 ? inflateRawSync(data, { maxOutputLength: MAX_XML_BYTES }) : data;
    total += xml.length;
    if (total > MAX_XML_BYTES) throw new Error("report is too large");
    documents.push(xml.toString("utf8"));
  }
  if (!documents.length) throw new Error("zip holds no XML report");
  return documents;
}

const text = (value: string) => value.slice(0, 255);
const lower = (value: string) => text(value).toLowerCase();
const number = (value: string) => {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0;
};

const ourDomain = (domain: string) =>
  domain === MAIL_DOMAIN || domain.endsWith(`.${MAIL_DOMAIN}`);

/** Parses one aggregate report, rejecting anything not about our domain. */
export function parseDmarcXml(xml: string): DmarcReport {
  const feedback = child(parseXml(xml), "feedback");
  const meta = child(feedback, "report_metadata");
  const published = child(feedback, "policy_published");
  if (!feedback || !meta || !published) {
    throw new Error("not a DMARC aggregate report");
  }

  const domain = lower(textOf(published, "domain"));
  if (!ourDomain(domain)) throw new Error("report is for another domain");

  const rows = childrenOf(feedback, "record");
  if (rows.length > MAX_RECORDS) throw new Error("report has too many records");

  const org = text(textOf(meta, "org_name"));
  const reportId = text(textOf(meta, "report_id"));
  if (!org || !reportId) throw new Error("report is missing its name or ID");

  const range = child(meta, "date_range");
  return {
    org,
    reportId,
    begin: number(textOf(range, "begin")) * 1000,
    end: number(textOf(range, "end")) * 1000,
    domain,
    policy: lower(textOf(published, "p")),
    records: rows.map((record): DmarcRecord => {
      const row = child(record, "row");
      const evaluated = child(row, "policy_evaluated");
      const auth = child(record, "auth_results");
      return {
        sourceIp: text(textOf(row, "source_ip")),
        count: number(textOf(row, "count")),
        disposition: lower(textOf(evaluated, "disposition")),
        dkimAligned: lower(textOf(evaluated, "dkim")) === "pass",
        spfAligned: lower(textOf(evaluated, "spf")) === "pass",
        headerFrom: lower(textOf(child(record, "identifiers"), "header_from")),
        dkim: childrenOf(auth, "dkim").map((d) => ({
          domain: lower(textOf(d, "domain")),
          selector: text(textOf(d, "selector")),
          result: lower(textOf(d, "result")),
        })),
        spf: childrenOf(auth, "spf").map((s) => ({
          domain: lower(textOf(s, "domain")),
          result: lower(textOf(s, "result")),
        })),
      };
    }),
  };
}
