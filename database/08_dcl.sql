-- =====================================================================
--  BOLBET  |  08_dcl.sql  |  DCL: users, GRANT and REVOKE
--  Run as root. Least privilege: the API account can read everything,
--  but most writes (votes, bets, clout) only happen through stored
--  procedures, which run with their creator's rights (SQL SECURITY DEFINER).
-- =====================================================================
USE bolbet;

DROP USER IF EXISTS 'bolbet_app'@'localhost';
DROP USER IF EXISTS 'bolbet_analyst'@'localhost';

-- ---------------------------------------------------------------------
-- 1. The account the Node.js API logs in with
-- ---------------------------------------------------------------------
CREATE USER 'bolbet_app'@'localhost' IDENTIFIED BY 'BolbetApp@2026';

GRANT SELECT  ON bolbet.* TO 'bolbet_app'@'localhost';    -- tables + views
GRANT EXECUTE ON bolbet.* TO 'bolbet_app'@'localhost';    -- procedures + functions

-- Direct writes only where no procedure is involved
GRANT INSERT, DELETE         ON bolbet.sessions   TO 'bolbet_app'@'localhost';
GRANT INSERT, UPDATE, DELETE ON bolbet.posts      TO 'bolbet_app'@'localhost';
GRANT INSERT, DELETE         ON bolbet.post_tags  TO 'bolbet_app'@'localhost';
GRANT INSERT, DELETE         ON bolbet.post_likes TO 'bolbet_app'@'localhost';
GRANT INSERT                 ON bolbet.tags       TO 'bolbet_app'@'localhost';

-- Column-level privilege: the API may change only these two user columns
GRANT UPDATE (github_login, avatar_seed) ON bolbet.users TO 'bolbet_app'@'localhost';

-- NOT granted on purpose: INSERT/UPDATE/DELETE on votes, bets, clout_ledger,
-- audit_log. A bug or SQL injection in the API can't rewrite anyone's clout.

-- ---------------------------------------------------------------------
-- 2. A read-only reporting account (e.g. for a faculty dashboard)
-- ---------------------------------------------------------------------
CREATE USER 'bolbet_analyst'@'localhost' IDENTIFIED BY 'BolbetAnalyst@2026';

GRANT SELECT ON bolbet.v_leaderboard_alltime TO 'bolbet_analyst'@'localhost';
GRANT SELECT ON bolbet.v_leaderboard_weekly  TO 'bolbet_analyst'@'localhost';
GRANT SELECT ON bolbet.v_category_stats      TO 'bolbet_analyst'@'localhost';
GRANT SELECT ON bolbet.v_public_profiles     TO 'bolbet_analyst'@'localhost';
GRANT SELECT ON bolbet.v_bet_summary         TO 'bolbet_analyst'@'localhost';

-- Someone grants the raw users table by mistake ...
GRANT SELECT ON bolbet.users TO 'bolbet_analyst'@'localhost';
-- ... which exposes emails, phone numbers and password hashes, so take it back.
-- v_public_profiles already gives the analyst everything they need.
REVOKE SELECT ON bolbet.users FROM 'bolbet_analyst'@'localhost';

FLUSH PRIVILEGES;

SHOW GRANTS FOR 'bolbet_app'@'localhost';
SHOW GRANTS FOR 'bolbet_analyst'@'localhost';
