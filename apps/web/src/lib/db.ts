import Database from "better-sqlite3";
import path from "node:path";

let _db: Database.Database | null = null;

export function getDb() {
  if (_db) return _db;
  const file = path.join(process.cwd(), "data", "app.db");
  _db = new Database(file);
  _db.pragma("journal_mode = WAL");

  _db.exec(`
    create table if not exists credit_balance (
      user_id text primary key,
      balance integer not null default 0,
      updated_at text not null
    );

    create table if not exists credit_ledger (
      id integer primary key autoincrement,
      user_id text not null,
      provider text not null,
      provider_payment_id text not null,
      amount integer not null,
      meta_json text,
      created_at text not null,
      unique(provider, provider_payment_id)
    );
  `);

  return _db;
}





