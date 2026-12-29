import { id, record, type Routes } from '../common.ts'

export const customers: Routes = (app, db) => {
  db.exec(`CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, name TEXT);
    INSERT OR IGNORE INTO records VALUES ('C-1','Sam Demo')`)
  app.get('/customers/:id', (req, res) => {
    const row = record(db, id(req.params.id))
    res.json({ customerId: row.id, name: row.name })
  })
}
