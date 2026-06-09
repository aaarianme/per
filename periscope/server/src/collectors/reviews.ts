// Reviews collector — intentionally a NO-OP.
//
// Per Periscope's hard constraints we do NOT collect Google Reviews, Yelp, or
// Indeed. Review intelligence is only enabled if the user later wires an
// official first-party API (e.g. an authenticated Google Business Profile API
// key with their own consent). Until then this collector returns nothing and
// documents why.

import type { Company } from "@periscope/shared";
import type { CollectorOutcome } from "./website.js";

export async function collectReviews(company: Company): Promise<CollectorOutcome> {
  return {
    source: "review",
    company: company.name,
    collected: 0,
    note: "disabled: no official reviews API configured (Yelp/Google Reviews scraping is prohibited)",
  };
}
