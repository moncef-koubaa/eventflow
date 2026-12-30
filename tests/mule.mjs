// Run against both real Mule listeners and a separate, local demo data directory.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
const run = randomUUID().slice(0, 12)

async function call(
  port,
  path,
  body,
  method = body ? 'POST' : 'GET',
  expected = 200,
) {
  const response = await fetch('http://127.0.0.1:' + port + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  })
  const text = await response.text()
  assert.equal(
    response.status,
    expected,
    method +
      ' ' +
      path +
      ' returned ' +
      response.status +
      ' ' +
      text.slice(0, 200),
  )
  return JSON.parse(text)
}
const { customerId } = await call(8081, '/customers/C-1')
assert.equal(customerId, 'C-1')
await call(8081, '/customers/missing', undefined, 'GET', 404)
const reservationId = 'R-' + run,
  paymentId = 'P-' + run,
  ticketId = 'T-' + run,
  refundId = 'F-' + run
const r = await call(8081, '/reservations', {
  reservationId,
  customerId,
  eventId: 'standard',
})
assert.equal(r.amountInCents, 15000)
assert.equal(r.currency, 'EUR')
assert.equal(r.reservationId, reservationId)
assert.equal(r.price, undefined)
assert.deepEqual(await call(8081, '/reservations/' + reservationId), r)
const payment = {
  reservationId,
  paymentId,
  amountInCents: r.amountInCents,
  currency: r.currency,
}
const paid = await call(8082, '/payments', payment)
assert.deepEqual(paid, { ...payment, status: 'CONFIRMED' })
const path = '/payments/by-reservation/' + reservationId
assert.deepEqual(await call(8082, path), paid)
const local = await call(3104, path)
assert.deepEqual(local, {
  paymentId,
  reference: reservationId,
  amount: 15000,
  currencyCode: 'EUR',
  status: 'CONFIRMED',
})
console.log('€150 → 15000 cents → Finance reference', local.reference)
await call(8082, '/payments', { ...payment, amountInCents: 100 }, 'POST', 409)
await call(8081, '/reservations/' + reservationId + '/confirm', {}, 'PATCH')
const ticket = await call(8081, '/tickets', {
  reservationId,
  ticketId,
  eventStart: r.eventStart,
  paymentStatus: paid.status,
})
assert.equal(ticket.status, 'VALID')
const ticketPath = '/tickets/' + ticketId
const suspend = await call(8081, ticketPath + '/suspend', { refundId }, 'PATCH')
assert.equal(suspend.status, 'REFUND_PENDING')
await call(8081, ticketPath + '/use', {}, 'PATCH', 409)
const refund = {
  refundId,
  paymentId,
  amountInCents: paid.amountInCents,
  currency: paid.currency,
  ticketStatus: suspend.status,
}
const result = await call(8082, '/refunds', refund)
assert.equal(result.status, 'REFUNDED')
assert.equal(result.amountInCents, 15000)
assert.deepEqual(await call(8082, '/refunds', refund), result)
await call(8081, ticketPath + '/refund', { refundId }, 'PATCH')
assert.equal((await call(8081, ticketPath)).status, 'REFUNDED')
assert.equal(
  (await call(8081, '/reservations/' + reservationId + '/cancel', {}, 'PATCH'))
    .status,
  'CANCELLED',
)
console.log(
  'Passed purchase, suspension, refund retry, cancellation and 404/409 checks',
)
