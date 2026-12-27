import { expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/club-db", () => ({ db: { rpc } }));

import { confirmRegistration } from "@/lib/club-actions";

it("refuses the retired registration-payment action without calling the database", async () => {
  await expect(confirmRegistration("member", new FormData())).rejects.toThrow(
    "Registration payments are no longer required. Approve the member instead.",
  );
  expect(rpc).not.toHaveBeenCalled();
});