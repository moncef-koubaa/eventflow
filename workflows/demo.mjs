// Start a live demonstration. The manager's decision stays in Tasklist.
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
const root = process.env.CAMUNDA_REST || 'http://127.0.0.1:8080/v2'
const reservationId = 'R-' + randomUUID().slice(0, 8)
const ticketId = 'T-' + reservationId
const asyncStart = async (name, variables) => {
  const res = await fetch(root + '/process-instances', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      processDefinitionId: 'eventflow_' + name,
      variables,
    }),
  })
  if (!res.ok) throw Error(await res.text())
  const { processInstanceKey } = await res.json()
  console.log(name, processInstanceKey)
  return processInstanceKey
}
await asyncStart('purchase', {
  reservationId,
  customerId: 'C-1',
  eventId: 'vip',
})
async function status() {
  const res = await fetch('http://127.0.0.1:8081/tickets/' + ticketId)
  if (res.status === 404) return 'NOT_ISSUED'
  if (!res.ok) throw Error(await res.text())
  return (await res.json()).status
}
const limit = Date.now() + 60000
while ((await status()) !== 'VALID') {
  if (Date.now() > limit)
    throw Error('Ticket not issued. Check the instance in Operate.')
  await delay(500)
}
console.log('€600 ticket issued:', ticketId)
const refundKey = await asyncStart('refund', { ticketId, refundId: 'F-' + reservationId })
const taskLimit = Date.now() + 90000
while (true) {
  const res = await fetch(root + '/user-tasks/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filter: { state: 'CREATED', processInstanceKey: refundKey },
    }),
    signal: AbortSignal.timeout(5000),
  })
  if (!res.ok) throw Error(await res.text())
  const { items } = await res.json()
  if (items.some(task => task.elementId === 'Manager' && task.formKey)) break
  if (Date.now() > taskLimit)
    throw Error('Approval task missing. Check the refund in Operate.')
  await delay(1000)
}
console.log('Review this ticket in http://localhost:8080/tasklist')
console.log('Track both processes in http://localhost:8080/operate')
console.log('After the decision, check the result with:')
console.log('curl http://127.0.0.1:8081/tickets/' + ticketId)
