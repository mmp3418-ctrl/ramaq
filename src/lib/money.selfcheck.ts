/**
 * Lightweight deterministic checks for money helpers.
 * Run: npx tsx src/lib/money.selfcheck.ts  (or import in a test runner)
 */
import { applyPercentDiscount, clampNonNegative, formatMoney } from './money'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(formatMoney(0) === `0 د.ل` || formatMoney(0).includes('0'), 'zero money')
assert(formatMoney(89000).includes('890'), 'major units')
assert(applyPercentDiscount(10000, 10) === 1000, '10% of 100.00')
assert(applyPercentDiscount(10000, 0) === 0, '0%')
assert(applyPercentDiscount(10000, 100) === 10000, '100%')
assert(clampNonNegative(-50) === 0, 'no negative')
assert(clampNonNegative(12.6) === 13, 'round')

console.log('money.selfcheck: ok')
