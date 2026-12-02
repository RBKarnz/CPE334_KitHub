import { z } from "zod";

const MAX_ID = 2_147_483_647;
const POSITIVE = "Must be a positive integer";

const id = z
  .string({ error: POSITIVE })
  .regex(/^[1-9]\d*$/, { error: POSITIVE })
  .transform(Number)
  .pipe(z.number().max(MAX_ID, { error: POSITIVE }));

/** Path `id` of a unit (contract F-13 5.1). */
export const unitHistoryParams = z.object({ id });

// validate() makes both strict, so any other field is an error (DD-09). The unit history takes
// no query field; the Borrower history takes only `borrowerId`, and whether it may or must be
// sent depends on the role (F13-D3), which the route checks.
export const unitHistoryQuery = z.object({});
export const borrowerHistoryQuery = z.object({ borrowerId: id.optional() });

export type BorrowerHistoryQuery = z.infer<typeof borrowerHistoryQuery>;
