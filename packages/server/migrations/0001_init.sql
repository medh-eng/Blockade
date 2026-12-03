CREATE TABLE players (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  country TEXT,
  google_sub TEXT UNIQUE,
  rating REAL NOT NULL DEFAULT 1500,
  rd REAL NOT NULL DEFAULT 350,
  vol REAL NOT NULL DEFAULT 0.06,
  games INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  plus INTEGER NOT NULL DEFAULT 0,
  banned INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE matches (
  id TEXT PRIMARY KEY NOT NULL,
  mode TEXT NOT NULL,
  rule_set TEXT NOT NULL,
  rules_version INTEGER NOT NULL,
  time_control TEXT,
  p0 TEXT NOT NULL REFERENCES players(id),
  p1 TEXT NOT NULL REFERENCES players(id),
  first INTEGER NOT NULL,
  record TEXT,
  result TEXT,
  reason TEXT,
  rated INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  ended_at INTEGER
);

CREATE TABLE rating_history (
  player_id TEXT NOT NULL REFERENCES players(id),
  match_id TEXT NOT NULL REFERENCES matches(id),
  before REAL NOT NULL,
  after REAL NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (player_id, match_id)
);

CREATE TABLE friend_links (
  code TEXT PRIMARY KEY NOT NULL,
  creator TEXT NOT NULL REFERENCES players(id),
  match_id TEXT REFERENCES matches(id),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE reports (
  id INTEGER PRIMARY KEY,
  reporter TEXT NOT NULL REFERENCES players(id),
  reported TEXT NOT NULL REFERENCES players(id),
  match_id TEXT REFERENCES matches(id),
  reason TEXT NOT NULL,
  at INTEGER NOT NULL
);
