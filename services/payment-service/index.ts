import { cents, id, record, requireThat, type Routes } from '../common.ts'

export const payments: Routes = (app, db) => {
  db.exec(`CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, reference TEXT UNIQUE,
    amount INTEGER, currencyCode TEXT, status TEXT)`)
  app.post('/payments', (req, res) => {
    // Finance uses a local reference and integer cents. One payment per reservation.
    const reference = id(req.body.reference),
      amount = cents(req.body.amount)
    requireThat(req.body.currencyCode === 'EUR')
    const key = id(req.body.paymentId)
    const status = req.body.simulateDecline === true ? 'DECLINED' : 'CONFIRMED'
    db.prepare("INSERT OR IGNORE INTO records VALUES(?,?,?,'EUR',?)").run(
      key,
      reference,
      amount,
      status,
    )
    const row = db
      .prepare('SELECT * FROM records WHERE reference=?')
      .get(reference)
    requireThat(
      row && row.id === key && row.amount === amount,
      409,
      'Payment conflict',
    )
    res.json({
      paymentId: key,
      reference,
      amount,
      currencyCode: 'EUR',
      status: row.status,
    })
  })
  app.get('/payments/by-reservation/:reference', (req, res) => {
    const row = db
      .prepare('SELECT id FROM records WHERE reference=?')
      .get(id(req.params.reference))
    requireThat(row, 404, 'Payment not found')
    const { id: paymentId, ...rest } = record(db, id(row.id))
    res.json({ paymentId, ...rest })
  })
}
