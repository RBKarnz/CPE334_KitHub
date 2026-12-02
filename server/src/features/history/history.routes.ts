import { Router } from "express";
import { Role, type PrismaClient } from "@prisma/client";
import { ValidationError } from "../../core/errors.js";
import { authenticate, requireRole } from "../../core/middleware/authenticate.js";
import { validate } from "../../core/middleware/validate.js";
import { borrowerHistoryQuery, unitHistoryParams, unitHistoryQuery, type BorrowerHistoryQuery } from "./history.schemas.js";
import { historyService } from "./history.service.js";

/**
 * GET /units/:id/history (contract F-13 5.1), Custodian only (FR-27), and GET /history (5.2):
 * a Borrower's own history, or a Borrower's history for a Custodian (FR-28, F13-D3).
 */
export function historyRouter(prisma: PrismaClient): Router {
  const router = Router();
  const service = historyService(prisma);

  // 401 → 403 → 400 → 404 (3.6).
  router.get(
    "/units/:id/history",
    authenticate(prisma),
    requireRole(Role.CUSTODIAN),
    validate({ params: unitHistoryParams, query: unitHistoryQuery }),
    async (req, res, next) => {
      try {
        const { id } = req.params as unknown as { id: number };
        res.status(200).json(await service.unitHistory(id));
      } catch (err) {
        next(err);
      }
    },
  );

  // 401 → 400 → 404 (3.6). The Borrower comes from the session, never from the query (BR-05,
  // SDS 7.2 step 3): a Borrower who sends borrowerId, even their own, gets 400 (F13-D3).
  router.get("/history", authenticate(prisma), validate({ query: borrowerHistoryQuery }), async (req, res, next) => {
    try {
      const user = req.user!;
      const { borrowerId } = req.query as unknown as BorrowerHistoryQuery;
      if (user.role === Role.BORROWER) {
        if (borrowerId !== undefined)
          throw new ValidationError([{ field: "query.borrowerId", issue: "Not allowed: a Borrower reads only their own history" }]);
        res.status(200).json(await service.borrowerHistory(user.id, true));
        return;
      }
      if (borrowerId === undefined) throw new ValidationError([{ field: "query.borrowerId", issue: "Required" }]);
      res.status(200).json(await service.borrowerHistory(borrowerId, false));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
