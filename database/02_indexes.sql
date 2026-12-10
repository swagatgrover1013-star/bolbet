-- =====================================================================
--  BOLBET  |  02_indexes.sql  |  Secondary indexes
--
--  Primary index  : every PRIMARY KEY. InnoDB stores the table rows in
--                   PK order, so the PK is also the CLUSTERED index.
--  Unique index   : created automatically for each UNIQUE constraint.
--  FK index       : InnoDB indexes every foreign-key column automatically.
--  The indexes below are SECONDARY (non-clustered) B+Tree indexes added
--  for the queries the app runs most often. Check them with EXPLAIN
--  (see 09_use_cases.sql, UC-19).
-- =====================================================================
USE bolbet;

-- "Which open bets have already expired?"  (resolver runs every minute)
CREATE INDEX idx_bets_status_closes ON bets (status, closes_at);

-- Vote counts per bet and side (view v_bet_summary)
CREATE INDEX idx_votes_bet_option ON votes (bet_id, chosen_option);

-- Weekly leaderboard: ledger rows for a user in the last 7 days
CREATE INDEX idx_ledger_user_time ON clout_ledger (user_id, created_at);

-- Newest-first lists
CREATE INDEX idx_feed_created  ON activity_feed (created_at);
CREATE INDEX idx_posts_created ON posts (created_at);

-- Removing expired logins
CREATE INDEX idx_sessions_expiry ON sessions (expires_at);

-- Users listed by role (leaderboards skip bots)
CREATE INDEX idx_users_role_clout ON users (role, clout);

-- Full-text search on the Wall (MATCH ... AGAINST)
CREATE FULLTEXT INDEX ft_posts_text ON posts (title, body);
