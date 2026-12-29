import express, { type ErrorRequestHandler } from 'express'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { customers } from './customer-service/index.ts'
import { reservations } from './reservation-service/index.ts'
import { tickets } from './ticket-service/index.ts'
import { payments } from './payment-service/index.ts'
import { refunds } from './refund-service/index.ts'
import { type Routes } from './common.ts'

const services: Record<string, Routes> = {
  customers,
  reservations,
  tickets,
  payments,
  refunds,
}
const dir = process.env.DATA_DIR || 'data'
mkdirSync(dir, { recursive: true })
if (process.env.SERVICE && !Object.hasOwn(services, process.env.SERVICE))
  throw Error('Unknown SERVICE')
Object.entries(services).forEach(([name, routes], index) => {
  if (process.env.SERVICE && process.env.SERVICE !== name) return
  const app = express()
  app.use(express.json({ limit: '16kb' }))
  app.use((req, res, next) => {
    req.body ??= {}
    next()
  })
  app.get('/health', (_, res) => {
    res.json({ service: name })
  })
  routes(app, new DatabaseSync(dir + '/' + name + '.sqlite'))
  const errors: ErrorRequestHandler = (err, req, res, next) => {
    const code = err.status || 500
    if (code >= 500) console.error(err)
    res
      .status(code)
      .json({ error: code >= 500 ? 'Internal error' : err.message })
  }
  app.use(errors)
  const port = Number(process.env.BASE_PORT || 3101) + index
  const server = app.listen(port, process.env.HOST || '127.0.0.1')
  server.once('listening', () => console.log(name, port))
})
