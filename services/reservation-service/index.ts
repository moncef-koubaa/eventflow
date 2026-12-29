import { id, record, requireThat, type Routes } from '../common.ts'

// Fixed prices in euros, as supplied by the Sales application.
const prices = new Map([
  ['standard', 150],
  ['premium', 500],
  ['vip', 600],
  ['late', 150],
])
export const reservations: Routes = (app, db) => {
  db.exec(`CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, customerId TEXT,
    eventId TEXT, eventStart TEXT, price INTEGER, currency TEXT, status TEXT)`)
  function read(key: string): Record<string, unknown> {
    const { id: reservationId, ...row } = record(db, key)
    return { reservationId, ...row }
  }
  app.post('/reservations', (req, res) => {
    const key = id(req.body.reservationId),
      customer = id(req.body.customerId),
      event = id(req.body.eventId)
    const price = prices.get(event)
    requireThat(price)
    const start = new Date(
      Date.now() + (event === 'late' ? 24 : 96) * 3600000,
    ).toISOString()
    db.prepare(
      "INSERT OR IGNORE INTO records VALUES(?,?,?,?,?,'EUR','PENDING')",
    ).run(key, customer, event, start, price)
    const row = read(key)
    requireThat(
      row['customerId'] === customer && row['eventId'] === event,
      409,
      'Reservation ID already used',
    )
    res.json(row)
  })
  app.get('/reservations/:id', (req, res) => {
    res.json(read(id(req.params.id)))
  })
  app.patch('/reservations/:id/:action', (req, res) => {
    const key = id(req.params.id),
      action = req.params.action
    requireThat(action === 'confirm' || action === 'cancel')
    const target = action === 'confirm' ? 'CONFIRMED' : 'CANCELLED'
    requireThat(
      read(key)['status'] !== 'CANCELLED' || target === 'CANCELLED',
      409,
      'Cancelled reservation',
    )
    db.prepare('UPDATE records SET status=? WHERE id=?').run(target, key)
    res.json(read(key))
  })
}
