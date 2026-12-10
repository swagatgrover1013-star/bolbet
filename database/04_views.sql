-- =====================================================================
--  BOLBET  |  04_views.sql  |  Views
--  The API reads most data through these views, so the joins and
--  aggregates live in one place.
-- =====================================================================
USE bolbet;

-- ---------------------------------------------------------------------
-- v_bet_summary: one row per bet with category, creator and live counts
-- (INNER JOIN + LEFT JOINs to grouped derived tables)
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_bet_summary AS
SELECT b.bet_id,
       b.question,
       b.option_a,
       b.option_b,
       c.name                    AS category,
       b.creator_id,
       u.username                AS creator_username,
       b.status,
       b.winning_option,
       b.created_at,
       b.closes_at,
       b.resolved_at,
       fn_time_left(b.closes_at) AS time_left,
       COALESCE(vc.votes_a, 0)   AS votes_a,
       COALESCE(vc.votes_b, 0)   AS votes_b,
       COALESCE(rc.doubt, 0)     AS doubt,
       COALESCE(rc.hype, 0)      AS hype,
       COALESCE(rc.shook, 0)     AS shook
  FROM bets b
  JOIN categories c ON c.category_id = b.category_id
  LEFT JOIN users u ON u.user_id     = b.creator_id
  LEFT JOIN (SELECT bet_id,
                    COUNT(CASE WHEN chosen_option = 'A' THEN 1 END) AS votes_a,
                    COUNT(CASE WHEN chosen_option = 'B' THEN 1 END) AS votes_b
               FROM votes
              GROUP BY bet_id) vc ON vc.bet_id = b.bet_id
  LEFT JOIN (SELECT bet_id,
                    COUNT(CASE WHEN reaction_type = 'doubt' THEN 1 END) AS doubt,
                    COUNT(CASE WHEN reaction_type = 'hype'  THEN 1 END) AS hype,
                    COUNT(CASE WHEN reaction_type = 'shook' THEN 1 END) AS shook
               FROM reactions
              GROUP BY bet_id) rc ON rc.bet_id = b.bet_id;

-- ---------------------------------------------------------------------
-- v_open_bets: simple, UPDATABLE view. WITH CHECK OPTION stops anyone
-- from using the view to close a bet (the row would leave the view).
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_open_bets AS
SELECT bet_id, creator_id, category_id, question, option_a, option_b, status, closes_at
  FROM bets
 WHERE status = 'OPEN'
WITH CHECK OPTION;

-- ---------------------------------------------------------------------
-- Leaderboards (window function RANK, GROUP BY + HAVING)
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_leaderboard_alltime AS
SELECT u.user_id,
       u.username,
       u.full_name,
       u.avatar_seed,
       u.clout                              AS score,
       fn_rank_title(u.clout)               AS title,
       RANK() OVER (ORDER BY u.clout DESC)  AS position
  FROM users u
 WHERE u.role = 'student';

CREATE OR REPLACE VIEW v_leaderboard_weekly AS
SELECT u.user_id,
       u.username,
       u.full_name,
       u.avatar_seed,
       SUM(l.amount)                              AS score,
       fn_rank_title(u.clout)                     AS title,
       RANK() OVER (ORDER BY SUM(l.amount) DESC)  AS position
  FROM users u
  JOIN clout_ledger l ON l.user_id = u.user_id
 WHERE u.role = 'student'
   AND l.created_at >= NOW() - INTERVAL 7 DAY
 GROUP BY u.user_id, u.username, u.full_name, u.avatar_seed, u.clout
HAVING SUM(l.amount) > 0;

-- ---------------------------------------------------------------------
-- v_user_stats: profile numbers (aggregates + stored functions)
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_user_stats AS
SELECT u.user_id,
       u.username,
       u.clout,
       COUNT(v.vote_id)                                AS bets_placed,
       COUNT(CASE WHEN v.payout > 0  THEN 1 END)       AS wins,
       COUNT(CASE WHEN v.payout <= 0 THEN 1 END)       AS losses,
       COUNT(CASE WHEN v.vote_id IS NOT NULL AND v.payout IS NULL THEN 1 END) AS open_calls,
       fn_user_accuracy(u.user_id)                     AS accuracy,
       fn_win_streak(u.user_id)                        AS streak,
       fn_rank_title(u.clout)                          AS rank_title
  FROM users u
  LEFT JOIN votes v ON v.user_id = u.user_id
 GROUP BY u.user_id, u.username, u.clout;

-- ---------------------------------------------------------------------
-- v_wall_posts: posts with author, like count and tags (scalar subqueries)
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_wall_posts AS
SELECT p.post_id,
       p.user_id,
       u.username,
       u.avatar_seed,
       p.title,
       p.body,
       p.is_edited,
       p.created_at,
       p.updated_at,
       (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.post_id) AS likes,
       (SELECT GROUP_CONCAT(t.name ORDER BY t.name SEPARATOR ',')
          FROM post_tags pt JOIN tags t ON t.tag_id = pt.tag_id
         WHERE pt.post_id = p.post_id)                                   AS tags
  FROM posts p
  JOIN users u ON u.user_id = p.user_id;

-- ---------------------------------------------------------------------
-- v_category_stats: live bets and votes per category
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_category_stats AS
SELECT c.category_id,
       c.name,
       COUNT(DISTINCT CASE WHEN b.status = 'OPEN' THEN b.bet_id END) AS live_bets,
       COUNT(DISTINCT b.bet_id)                                       AS total_bets,
       COUNT(v.vote_id)                                               AS total_votes
  FROM categories c
  LEFT JOIN bets  b ON b.category_id = c.category_id
  LEFT JOIN votes v ON v.bet_id      = b.bet_id
 GROUP BY c.category_id, c.name;

-- ---------------------------------------------------------------------
-- v_public_profiles: security view. Hides email, phone and password hash
-- so a reporting account can read users without seeing private data.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_public_profiles AS
SELECT u.user_id, u.username, u.full_name, u.avatar_seed, c.name AS college,
       u.year_of_study, u.clout, u.created_at
  FROM users u
  LEFT JOIN colleges c ON c.college_id = u.college_id
 WHERE u.role <> 'bot';

-- ---------------------------------------------------------------------
-- v_db_overview: row count of every table (UNION ALL)
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_db_overview AS
          SELECT 'users'          AS table_name, COUNT(*) AS row_count FROM users
UNION ALL SELECT 'colleges',       COUNT(*) FROM colleges
UNION ALL SELECT 'categories',     COUNT(*) FROM categories
UNION ALL SELECT 'user_interests', COUNT(*) FROM user_interests
UNION ALL SELECT 'sessions',       COUNT(*) FROM sessions
UNION ALL SELECT 'bets',           COUNT(*) FROM bets
UNION ALL SELECT 'votes',          COUNT(*) FROM votes
UNION ALL SELECT 'reactions',      COUNT(*) FROM reactions
UNION ALL SELECT 'clout_ledger',   COUNT(*) FROM clout_ledger
UNION ALL SELECT 'badges',         COUNT(*) FROM badges
UNION ALL SELECT 'user_badges',    COUNT(*) FROM user_badges
UNION ALL SELECT 'posts',          COUNT(*) FROM posts
UNION ALL SELECT 'tags',           COUNT(*) FROM tags
UNION ALL SELECT 'post_tags',      COUNT(*) FROM post_tags
UNION ALL SELECT 'post_likes',     COUNT(*) FROM post_likes
UNION ALL SELECT 'activity_feed',  COUNT(*) FROM activity_feed
UNION ALL SELECT 'audit_log',      COUNT(*) FROM audit_log;
