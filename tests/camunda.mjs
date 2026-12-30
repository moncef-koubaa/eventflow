// These checks start real BPMN instances. Only the manager's decision is automated.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'

const root = process.env.CAMUNDA_REST || 'http://127.0.0.1:8080/v2'
const sales = 'http://127.0.0.1:8081'
async function request(
  url,
  data,
  method = data ? 'POST' : 'GET',
  expected = 200,
) {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(30000),
  })
  const text = await response.text()
  assert.equal(response.status, expected, url + ' ' + text.slice(0, 400))
  return text ? JSON.parse(text) : null
}
async function start(name, variables) {
  const result = await request(root + '/process-instances', {
    processDefinitionId: 'eventflow_' + name,
    variables,
  })
  return result.processInstanceKey
}
async function waitFor(processInstanceKey, task = false) {
  const filter = {
    processInstanceKey,
    ...(task
      ? { state: 'CREATED' }
      : { type: 'END_EVENT', state: 'COMPLETED' }),
  }
  const until = Date.now() + 60000
  while (Date.now() < until) {
    const { items } = await request(
      root + (task ? '/user-tasks' : '/element-instances') + '/search',
      { filter },
    )
    if (items.length) return items[0]
    await sleep(400)
  }
  const errors = await request(root + '/incidents/search', {
    filter: { processInstanceKey },
  })
  throw Error(
    'Timed out for ' + processInstanceKey + ' ' + JSON.stringify(errors.items),
  )
}
async function finish(key, end) {
  const event = await waitFor(key)
  assert.equal(event.elementId, end)
}
async function scenario(
  eventId,
  expected,
  { decision, simulateFailure = false, use = false } = {},
) {
  const reservationId = randomUUID(),
    ticketId = 'T-' + reservationId,
    refundId = 'F-' + reservationId
  const t = sales + '/tickets/' + ticketId
  const b = sales + '/reservations/' + reservationId
  const buy = await start('purchase', {
    customerId: 'C-1',
    reservationId,
    eventId,
    simulateDecline: expected === 'Declined',
  })
  if (expected === 'Declined') {
    await finish(buy, 'Declined')
    await request(t, undefined, 'GET', 404)
    assert.equal((await request(b)).status, 'CANCELLED')
    return console.log(eventId, expected, buy)
  }
  await finish(buy, 'Issued')
  assert.equal((await request(t)).status, 'VALID')
  const key = await start('refund', { ticketId, refundId, simulateFailure })
  if (decision) {
    const task = await waitFor(key, true)
    assert.equal(task.elementId, 'Manager')
    assert.ok(task.formKey)
    assert.equal((await request(t)).status, 'VALID')
    if (use) await request(t + '/use', {}, 'PATCH')
    await request(
      root + '/user-tasks/' + task.userTaskKey + '/completion',
      { variables: { decision } },
      'POST',
      204,
    )
  }
  await finish(key, expected)
  const status = expected === 'Refunded' ? 'REFUNDED' : use ? 'USED' : 'VALID'
  assert.equal((await request(t)).status, status)
  assert.equal(
    (await request(b)).status,
    expected === 'Refunded' ? 'CANCELLED' : 'CONFIRMED',
  )
  if (expected === 'Refunded') {
    await finish(
      await start('refund', { ticketId, refundId: 'again-' + reservationId }),
      'Invalid',
    )
  }
  console.log(eventId, expected, key)
}
await scenario('standard', 'Declined')
await scenario('premium', 'Refunded')
await scenario('vip', 'Refunded', { decision: 'approve' })
await scenario('vip', 'Denied', { decision: 'reject' })
await scenario('standard', 'Failed', { simulateFailure: true })
await scenario('late', 'Invalid')
await scenario('vip', 'Race', { decision: 'approve', use: true })
await finish(
  await start('refund', {
    ticketId: 'missing-' + randomUUID(),
    refundId: randomUUID(),
  }),
  'Missing',
)
console.log('All eight workflow scenarios passed')
