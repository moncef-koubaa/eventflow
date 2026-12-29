import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'

const dir = mkdtempSync(join(tmpdir(), 'eventflow-'))
const base = 18000 + Math.floor(Math.random() * 10000)
let child: ChildProcess
async function start() {
  child = spawn(process.execPath, ['services/start.ts'], {
    env: {
      ...process.env,
      SERVICE: '',
      HOST: '127.0.0.1',
      BASE_PORT: String(base),
      DATA_DIR: dir,
    },
    stdio: 'inherit',
  })
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw Error('Service startup failed')
    try {
      await Promise.all([1, 2, 3, 4, 5].map((n) => call(n, '/health')))
      return
    } catch {
      await delay(60)
    }
  }
  throw Error('Services did not become ready')
}
async function stop() {
  if (child.exitCode === null && !child.signalCode) {
    const done = once(child, 'exit')
    child.kill()
    await done
  }
}
before(start)
after(async () => {
  await stop()
  rmSync(dir, { recursive: true, force: true })
})
async function call(
  n: number,
  path: string,
  data?: object,
  status = 200,
  method = data ? 'POST' : 'GET',
) {
  const r = await fetch('http://127.0.0.1:' + (base + n - 1) + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const result = await r.json()
  assert.equal(r.status, status, path + ' ' + JSON.stringify(result))
  return result
}
const ticket = (key: string, hours = 96) => ({
  ticketId: key,
  reservationId: key,
  eventStart: new Date(Date.now() + hours * 3600000).toISOString(),
  paymentStatus: 'CONFIRMED',
})
const patch = (key: string, action: string, refundId = 'F1', status = 200) =>
  call(3, '/tickets/' + key + '/' + action, { refundId }, status, 'PATCH')
const refund = {
  refundId: 'F1',
  paymentId: 'P1',
  amount: 60000,
  currencyCode: 'EUR',
  ticketStatus: 'REFUND_PENDING',
}
test('Sales reservation, Finance confirmation and one ticket per reservation', async () => {
  const { customerId } = await call(1, '/customers/C-1')
  const r = await call(2, '/reservations', {
    reservationId: 'R1',
    customerId,
    eventId: 'vip',
  })
  assert.equal(r.price, 600)
  // The test supplies the mapping that Mule will later perform.
  const p = await call(4, '/payments', {
    reference: r.reservationId,
    paymentId: 'P1',
    amount: r.price * 100,
    currencyCode: r.currency,
  })
  assert.equal(p.status, 'CONFIRMED')
  assert.deepEqual(await call(4, '/payments/by-reservation/R1'), p)
  await call(2, '/reservations/R1/confirm', {}, 200, 'PATCH')
  const body = {
    ticketId: 'T1',
    reservationId: p.reference,
    eventStart: r.eventStart,
    paymentStatus: p.status,
  }
  await call(3, '/tickets', body)
  assert.equal(
    (await call(3, '/tickets', { ...body, ticketId: 'T2' })).ticketId,
    'T1',
  )
})
test('an approved refund survives a restart and a lost reply', async () => {
  await call(3, '/tickets', ticket('approved'))
  await patch('approved', 'suspend')
  await patch('approved', 'use', 'F1', 409)
  await call(5, '/refunds', refund, 409)
  const approved = { ...refund, managerApproved: true }
  await call(5, '/refunds', approved)
  await stop()
  await start()
  assert.equal(
    (await call(5, '/refunds', { ...approved, simulateFailure: true })).status,
    'REFUNDED',
  )
  await call(5, '/refunds', { ...approved, refundId: 'duplicate' }, 409)
  await patch('approved', 'refund', 'wrong', 409)
  assert.equal((await patch('approved', 'refund')).status, 'REFUNDED')
  await patch('approved', 'use', 'F1', 409)
})
test('€500 needs no approval and definitive failure permits recovery', async () => {
  await call(3, '/tickets', ticket('failed'))
  await patch('failed', 'suspend', 'F2')
  const result = await call(5, '/refunds', {
    ...refund,
    refundId: 'F2',
    paymentId: 'P2',
    amount: 50000,
    simulateFailure: true,
  })
  assert.equal(result.status, 'FAILED')
  assert.equal((await patch('failed', 'reactivate', 'F2')).status, 'VALID')
})
test('a declined payment cannot issue a ticket', async () => {
  const p = await call(4, '/payments', {
    reference: 'R2',
    amount: 15000,
    currencyCode: 'EUR',
    paymentId: 'P3',
    simulateDecline: true,
  })
  await call(
    3,
    '/tickets',
    { ...ticket('decline'), paymentStatus: p.status },
    409,
  )
})
test('the cutoff blocks a late refund', async () => {
  await call(3, '/tickets', ticket('late', 47))
  await patch('late', 'suspend', 'F3', 409)
})
test('admission and suspension cannot both win', async () => {
  await call(3, '/tickets', ticket('race'))
  const results = await Promise.all(
    ['use', 'suspend'].map((action) =>
      fetch('http://127.0.0.1:' + (base + 2) + '/tickets/race/' + action, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refundId: 'F4' }),
      }),
    ),
  )
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
})
