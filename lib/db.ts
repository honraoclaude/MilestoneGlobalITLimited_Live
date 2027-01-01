import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const DB_PATH = process.env.DB_PATH ?? path.join(process.cwd(), 'data', 'leads.db')
const DB_DIR = path.dirname(DB_PATH)

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true })

const db = new Database(DB_PATH)
db.exec(`
  CREATE TABLE IF NOT EXISTS leads (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    phone      TEXT,
    company    TEXT,
    service    TEXT NOT NULL,
    message    TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    status     TEXT DEFAULT 'new'
  );
  CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);
  CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
  CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
`)

export type Lead = {
  id: number
  name: string
  email: string
  phone: string | null
  company: string | null
  service: string
  message: string
  created_at: string
  status: 'new' | 'contacted' | 'won' | 'lost'
}

export type NewLead = Omit<Lead, 'id' | 'created_at' | 'status'>

export function insertLead(data: NewLead) {
  db.prepare(
    'INSERT INTO leads (name, email, phone, company, service, message) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(data.name, data.email, data.phone, data.company, data.service, data.message)
}

export function getLeads(): Lead[] {
  return db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all() as Lead[]
}

export function updateStatus(id: number, status: string) {
  db.prepare('UPDATE leads SET status = ? WHERE id = ?').run(status, id)
}

/* ── New milestones on the public map. Nothing is shown until it is approved in /admin/stones. ── */
db.exec(`
  CREATE TABLE IF NOT EXISTS stones (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    business   TEXT NOT NULL,
    area       TEXT NOT NULL,
    town       TEXT,
    x          REAL NOT NULL,
    y          REAL NOT NULL,
    email      TEXT NOT NULL,
    website    TEXT,
    consent_at TEXT DEFAULT (datetime('now')),
    status     TEXT DEFAULT 'pending'
  );
`)

export type Stone = {
  id: number
  business: string
  area: string
  town: string | null
  x: number
  y: number
  email: string
  website: string | null
  consent_at: string
  status: 'pending' | 'approved'
}
export type PublicStone = Pick<Stone, 'id' | 'business' | 'area' | 'town' | 'x' | 'y'>

export function insertStone(s: Omit<Stone, 'id' | 'consent_at' | 'status'>) {
  db.prepare('INSERT INTO stones (business, area, town, x, y, email, website) VALUES (?, ?, ?, ?, ?, ?, ?)').run(s.business, s.area, s.town, s.x, s.y, s.email, s.website)
}
export const hasStone = (business: string, email: string) => !!db.prepare('SELECT 1 FROM stones WHERE lower(business) = lower(?) AND email = ?').get(business, email)
export const getStones = () => db.prepare("SELECT * FROM stones ORDER BY status = 'approved', consent_at DESC").all() as Stone[]
export const getPublicStones = () => db.prepare("SELECT id, business, area, town, x, y FROM stones WHERE status = 'approved' ORDER BY id DESC").all() as PublicStone[]
export const setStoneStatus = (id: number, status: Stone['status']) => db.prepare('UPDATE stones SET status = ? WHERE id = ?').run(status, id)
export const deleteStone = (id: number) => db.prepare('DELETE FROM stones WHERE id = ?').run(id)
