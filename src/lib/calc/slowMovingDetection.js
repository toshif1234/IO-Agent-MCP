/**
 * Slow-moving / dead stock detection.
 *
 * Flags materials whose recent movement activity falls below a threshold
 * relative to their on-hand quantity, OR whose days-since-last-movement
 * exceeds a configurable cutoff.
 *
 * IMPORTANT DEPENDENCY GAP: this calculator expects a `daysSinceLastMovement`
 * input per item. That value would normally be derived from
 * goodsMovementHistory (most recent ConfirmedAt per material) — but that
 * tool currently has NO DATE FIELD exposed (see serviceMap.json
 * knownGaps for goodsMovementHistory). Until that's resolved, callers must
 * supply daysSinceLastMovement from another source, or this function will
 * simply operate on whatever is passed in without validating its provenance.
 */

/**
 * @param {Array<{ id: string, onHandQty: number, daysSinceLastMovement: number }>} items
 * @param {object} [options]
 * @param {number} [options.staleDaysThreshold=90] - days with no movement to flag as slow-moving
 * @param {number} [options.minOnHandQty=0] - ignore items at/below this on-hand qty (e.g. already zero)
 * @returns {Array<{ id: string, onHandQty: number, daysSinceLastMovement: number, isSlowMoving: boolean }>}
 */
export function detectSlowMoving(items, options = {}) {
  const { staleDaysThreshold = 90, minOnHandQty = 0 } = options;

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("detectSlowMoving requires a non-empty array of { id, onHandQty, daysSinceLastMovement } items.");
  }

  return items
    .filter((item) => item.onHandQty > minOnHandQty)
    .map((item) => {
      if (item.daysSinceLastMovement == null) {
        throw new Error(
          `detectSlowMoving: item "${item.id}" is missing daysSinceLastMovement. ` +
          `This field cannot currently be derived from goodsMovementHistory (no date field exposed) ` +
          `— supply it from another source or resolve that gap first.`
        );
      }
      return {
        id: item.id,
        onHandQty: item.onHandQty,
        daysSinceLastMovement: item.daysSinceLastMovement,
        isSlowMoving: item.daysSinceLastMovement >= staleDaysThreshold,
      };
    });
}
