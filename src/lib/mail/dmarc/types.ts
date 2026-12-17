export interface DmarcRecord {
  sourceIp: string;
  /** Messages this row stands for. */
  count: number;
  /** What the receiver did: none, quarantine or reject. */
  disposition: string;
  /** Aligned results, which decide whether DMARC passed. */
  dkimAligned: boolean;
  spfAligned: boolean;
  headerFrom: string;
  /** Raw authentication results, which may be for other domains. */
  dkim: { domain: string; selector: string; result: string }[];
  spf: { domain: string; result: string }[];
}

export interface DmarcReport {
  org: string;
  reportId: string;
  /** Reporting period, in milliseconds since the epoch. */
  begin: number;
  end: number;
  domain: string;
  policy: string;
  records: DmarcRecord[];
}

/** Everything read from one email sent to the DMARC mailbox. */
export interface DmarcEmail {
  sender: string;
  reports: DmarcReport[];
  /** Why parts of the email could not be used. */
  problems: string[];
}
