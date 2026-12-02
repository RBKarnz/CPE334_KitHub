// Shared steps for F-10 tests (contract F-10 8.1): approvals through the real API at a fixed clock,
// the available count as both catalog endpoints return it, and the expiry entries of a request.
import type { PrismaClient } from "@prisma/client";
import type { Express } from "express";
import { vi } from "vitest";
import { signIn } from "./auth.js";
import { getAs, postDecision } from "./requests.js";

/**
 * Moves the faked JavaScript clock to `iso` (only Date is faked, F-11 8.1) and signs `username` in
 * again: a session is valid for 8 hours of that clock, and F-10 tests jump days.
 */
export async function signInAt(app: Express, iso: string, username: string): Promise<string> {
  vi.setSystemTime(new Date(iso));
  return signIn(app, username);
}

/** Approves `requestId` as `custodian` at `iso`, so decidedAt = `iso` (F-10 8.1). Fails setup on any status but 200. */
export async function approveAt(app: Express, iso: string, requestId: number, custodian = "custodian1") {
  const cookie = await signInAt(app, iso, custodian);
  const res = await postDecision(app, cookie, requestId, "approve", {});
  if (res.status !== 200) throw new Error(`setup: approving request ${requestId} gave ${res.status} ${JSON.stringify(res.body)}`);
  return res;
}

/** The availableCount of an item type from GET /api/categories and from GET /api/item-types/:id, in that order. */
export async function availableCounts(app: Express, cookie: string, itemTypeId: number): Promise<[number, number]> {
  const categories = await getAs(app, cookie, "/api/categories");
  const detail = await getAs(app, cookie, `/api/item-types/${itemTypeId}`);
  if (categories.status !== 200 || detail.status !== 200)
    throw new Error(`catalog reads gave ${categories.status} and ${detail.status}`);
  const fromList = (categories.body.items as { itemTypes: { id: number; availableCount: number }[] }[])
    .flatMap((c) => c.itemTypes)
    .find((t) => t.id === itemTypeId)?.availableCount;
  return [fromList as number, detail.body.availableCount];
}

/** The history entries that moved `requestId` to EXPIRED. */
export const expiryEntries = (prisma: PrismaClient, requestId: number) =>
  prisma.historyEntry.findMany({ where: { requestId, toStatus: "EXPIRED" }, orderBy: { id: "asc" } });

/** A checkout body that gives `unitIds` to one line (contract F-07 5.1). */
export const unitsFor = (lineId: number, unitIds: number[]) => ({ units: unitIds.map((unitId) => ({ lineId, unitId })) });
