import type { Express } from 'express'
import type { DatabaseSync } from 'node:sqlite'

export type Routes = (app: Express, db: DatabaseSync) => void

export function requireThat(
  ok: unknown,
  status = 400,
  message = 'Invalid request',
): asserts ok {
  if (!ok) throw Object.assign(new Error(message), { status })
}

export function id(value: unknown): string {
  requireThat(typeof value === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(value))
  return value
}

export function cents(value: unknown): number {
  requireThat(
    typeof value === 'number' && Number.isSafeInteger(value) && value > 0,
  )
  return value
}

export function record(db: DatabaseSync, key: string) {
  // Each service has a separate database with its own records table.
  const row = db.prepare('SELECT * FROM records WHERE id=?').get(key)
  requireThat(row, 404, 'Record not found')
  return row
}

export const cutoff = 48 * 60 * 60 * 1000
