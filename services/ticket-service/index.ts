import { cutoff, id, record, requireThat, type Routes } from '../common.ts'

export const tickets: Routes = (app, db) => {
  db.exec(`CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, reservationId TEXT UNIQUE,
    eventStart TEXT, status TEXT, refundId TEXT)`)
  function read(key: string) {
    const { id: ticketId, ...row } = record(db, key)
    return { ticketId, ...row }
  }
  app.post('/tickets', (req, res) => {
    const key = id(req.body.ticketId),
      reservation = id(req.body.reservationId)
    const start = req.body.eventStart
    requireThat(typeof start === 'string' && Number.isFinite(Date.parse(start)))
    requireThat(
      req.body.paymentStatus === 'CONFIRMED',
      409,
      'Payment not confirmed',
    )
    db.prepare("INSERT OR IGNORE INTO records VALUES(?,?,?,'VALID',NULL)").run(
      key,
      reservation,
      start,
    )
    const row = db
      .prepare('SELECT id,eventStart FROM records WHERE reservationId=?')
      .get(reservation)
    requireThat(row && row.eventStart === start, 409, 'Ticket conflict')
    res.json(read(id(row.id)))
  })
  app.get('/tickets/:id', (req, res) => {
    res.json(read(id(req.params.id)))
  })
  app.patch('/tickets/:id/:action', (req, res) => {
    const key = id(req.params.id),
      action = req.params.action
    const row = record(db, key)
    // Admission and suspension compete for the same VALID state.
    if (action === 'use') {
      const result = db
        .prepare(
          "UPDATE records SET status='USED' WHERE id=? AND status='VALID'",
        )
        .run(key)
      requireThat(result.changes, 409, 'Ticket cannot be used')
    } else {
      const refund = id(req.body.refundId)
      if (action === 'suspend') {
        if (row.status === 'REFUND_PENDING' && row.refundId === refund)
          return res.json(read(key))
        requireThat(
          Date.parse(String(row.eventStart)) - Date.now() >= cutoff,
          409,
          'Inside 48-hour cutoff',
        )
        const result = db
          .prepare(
            "UPDATE records SET status='REFUND_PENDING', refundId=? WHERE id=? AND status='VALID'",
          )
          .run(refund, key)
        requireThat(result.changes, 409, 'Ticket unavailable')
      } else {
        requireThat(action === 'reactivate' || action === 'refund')
        const status = action === 'refund' ? 'REFUNDED' : 'VALID'
        if (row.status === status && row.refundId === refund)
          return res.json(read(key))
        const result = db
          .prepare(
            "UPDATE records SET status=? WHERE id=? AND status='REFUND_PENDING' AND refundId=?",
          )
          .run(status, key, refund)
        requireThat(result.changes, 409, 'No matching pending refund')
      }
    }
    return res.json(read(key))
  })
}
