// ─────────────────────────────────────────────────────────────
// A minimal express-session store backed by our WASM SQLite db.
// Keeps owner logins alive across restarts without any native deps.
// ─────────────────────────────────────────────────────────────
import session from 'express-session';
import db from '../db/index.js';

const Store = session.Store;

db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    sid     TEXT PRIMARY KEY,
    expires INTEGER NOT NULL,
    data    TEXT NOT NULL
  );
`);

export default class SqliteSessionStore extends Store {
  constructor() {
    super();
    // Sweep expired sessions hourly
    setInterval(() => {
      try {
        db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
      } catch (_) {}
    }, 60 * 60 * 1000).unref?.();
  }

  get(sid, cb) {
    try {
      const row = db.prepare('SELECT data, expires FROM sessions WHERE sid = ?').get(sid);
      if (!row) return cb(null, null);
      if (row.expires < Date.now()) {
        db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
        return cb(null, null);
      }
      return cb(null, JSON.parse(row.data));
    } catch (e) {
      return cb(e);
    }
  }

  set(sid, sess, cb) {
    try {
      const maxAge = sess.cookie && sess.cookie.maxAge ? sess.cookie.maxAge : 8 * 60 * 60 * 1000;
      const expires = Date.now() + maxAge;
      db.prepare(
        `INSERT INTO sessions (sid, expires, data) VALUES (?, ?, ?)
         ON CONFLICT(sid) DO UPDATE SET expires = excluded.expires, data = excluded.data`
      ).run(sid, expires, JSON.stringify(sess));
      cb && cb(null);
    } catch (e) {
      cb && cb(e);
    }
  }

  destroy(sid, cb) {
    try {
      db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
      cb && cb(null);
    } catch (e) {
      cb && cb(e);
    }
  }

  touch(sid, sess, cb) {
    try {
      const maxAge = sess.cookie && sess.cookie.maxAge ? sess.cookie.maxAge : 8 * 60 * 60 * 1000;
      db.prepare('UPDATE sessions SET expires = ? WHERE sid = ?').run(Date.now() + maxAge, sid);
      cb && cb(null);
    } catch (e) {
      cb && cb(e);
    }
  }
}
