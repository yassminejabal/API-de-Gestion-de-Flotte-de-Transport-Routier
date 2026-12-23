import { describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { QueryClient } from "@tanstack/react-query";
import { queryKeys, clearPrivateSessionCache } from "../app/queryKeys";
import { server } from "../test/server";
import { apiRequest } from "./api";

describe("API integration and private cache", () => {
  it.each([400, 401, 403, 404, 409, 429])("normalizes HTTP %s and Retry-After", async (status) => {
    server.use(http.get("http://localhost:5000/api/test-status", () => new HttpResponse(
      JSON.stringify({ message: `failure-${status}`, errors: { field: "invalid" } }),
      { status, headers: { "Content-Type": "application/json", "Retry-After": "3" } },
    )));
    const unauthorized = vi.fn();
    await expect(apiRequest("/test-status", { onUnauthorized: unauthorized })).rejects.toMatchObject({
      status,
      message: `failure-${status}`,
      fieldErrors: { field: "invalid" },
      retryAfterMs: 3000,
    });
    expect(unauthorized).toHaveBeenCalledTimes(status === 401 ? 1 : 0);
  });

  it("keeps account keys separate and removes only the logged-out account cache", async () => {
    const client = new QueryClient();
    const aliceKey = queryKeys.trips.list("alice:session-a", "CHAUFFEUR");
    const bobKey = queryKeys.trips.list("bob:session-b", "CHAUFFEUR");
    client.setQueryData(aliceKey, ["alice-data"]);
    client.setQueryData(bobKey, ["bob-data"]);
    await clearPrivateSessionCache(client, "alice:session-a");
    expect(client.getQueryData(aliceKey)).toBeUndefined();
    expect(client.getQueryData(bobKey)).toEqual(["bob-data"]);
    client.clear();
  });
});
