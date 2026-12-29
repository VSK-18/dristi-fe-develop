import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ApiClient } from "@/lib/api";

import { HttpRegistrationRepository } from "./data/http";

/** A client that answers every read with `body`. */
function clientReturning(body: unknown): ApiClient {
  // Only `get` is reached by the read under test.
  return { get: async () => body } as unknown as ApiClient;
}

describe("HttpRegistrationRepository.getCaseDetail", () => {
  it("shows a cheque's amount and says which cheque a timeline step belongs to", async () => {
    const repo = new HttpRegistrationRepository(
      clientReturning({
        summary: { cheques: [{ amount: 185000 }] },
        timeline: [
          { step: "RETURNED", date: "2026-05-02", cheque_index: 1 },
          { step: "CAUSE_OF_ACTION", date: "2026-06-01", cheque_index: null },
        ],
      }),
    );
    const detail = await repo.getCaseDetail("case-1");
    assert.match(detail?.summary.cheques[0]?.amount ?? "", /1,85,000/);
    assert.deepEqual(
      detail?.timeline.map((step) => step.chequeIndex),
      [1, undefined],
    );
  });
});
