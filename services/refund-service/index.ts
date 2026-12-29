import { cents, id, requireThat, type Routes } from '../common.ts'

export const refunds: Routes = (app, db) => {
  db.exec(`CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, paymentId TEXT, amount INTEGER, status TEXT);
    CREATE UNIQUE INDEX IF NOT EXISTS one_success ON records(paymentId) WHERE status='REFUNDED'`)
  app.post('/refunds', (req, res) => {
    const key = id(req.body.refundId),
      payment = id(req.body.paymentId),
      amount = cents(req.body.amount)
    requireThat(req.body.currencyCode === 'EUR')
    requireThat(
      req.body.ticketStatus === 'REFUND_PENDING',
      409,
      'Ticket must be suspended',
    )
    requireThat(
      amount <= 50000 || req.body.managerApproved === true,
      409,
      'Manager approval required',
    )
    // Persist the simulated result before responding. A retry returns this same result.
    const status = req.body.simulateFailure === true ? 'FAILED' : 'REFUNDED'
    db.prepare('INSERT OR IGNORE INTO records VALUES(?,?,?,?)').run(
      key,
      payment,
      amount,
      status,
    )
    const row = db.prepare('SELECT * FROM records WHERE id=?').get(key)
    requireThat(
      row && row.paymentId === payment && row.amount === amount,
      409,
      'Refund conflict',
    )
    res.json({
      refundId: key,
      paymentId: payment,
      amount,
      currencyCode: 'EUR',
      status: row.status,
    })
  })
}
