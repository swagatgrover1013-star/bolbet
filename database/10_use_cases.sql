-- =====================================================================
--  BOLBET  |  10_use_cases.sql  |  Use cases for the report / viva
--
--  Run these ONE STATEMENT AT A TIME (Workbench: Ctrl+Enter) after
--  install.sql, and screenshot each output for section 4 of the report.
--  Lines marked  -- EXPECTED ERROR  are meant to fail: the error message
--  is the thing to show.
--
--  Demo accounts: admin, meera, arjun, simran, kabir, nisha, rohan,
--  priya, yash, ananya  (user_id 1-10, password Password@123)
-- =====================================================================
USE bolbet;


-- =====================================================================
-- UC-1  A new student registers.
--       sp_register_user: transaction + WHILE loop + error handlers.
--       Concepts: stored procedure (IN/OUT), transaction, loop, handler
-- =====================================================================
CALL sp_register_user('riya_07', 'Riya Verma', 'riya@chitkara.edu.in', '9812345678',
                      '$2a$10$yqtvNI1FQPHzpsej7iEjp.jfCnyRpGlXG/Wn7FduSOQtKLtLn7C/a',
                      'nova', 1, 2, 'Sports,Love Life,Pop Culture', @riya);
SELECT @riya AS new_user_id;

SELECT u.user_id, u.username, u.clout, c.name AS college,
       GROUP_CONCAT(cat.name ORDER BY cat.name) AS interests
  FROM users u
  JOIN colleges c          ON c.college_id = u.college_id
  JOIN user_interests ui   ON ui.user_id = u.user_id
  JOIN categories cat      ON cat.category_id = ui.category_id
 WHERE u.user_id = @riya
 GROUP BY u.user_id, u.username, u.clout, c.name;

-- The welcome bonus came from the ledger trigger:
SELECT * FROM clout_ledger WHERE user_id = @riya;

-- EXPECTED ERROR: username already taken (handler + SIGNAL)
CALL sp_register_user('riya_07', 'Riya Two', 'riya2@chitkara.edu.in', NULL, NULL, 'nova', 1, 2, 'Sports,Random', @x);

-- EXPECTED ERROR: only one interest -> whole transaction is rolled back
CALL sp_register_user('solo_kid', 'Solo Kid', 'solo@chitkara.edu.in', NULL, NULL, 'nova', 1, 1, 'Sports', @x);
SELECT COUNT(*) AS solo_kid_rows FROM users WHERE username = 'solo_kid';   -- 0: atomicity

-- EXPECTED ERROR: CHECK constraint on phone number
CALL sp_register_user('bad_phone', 'Bad Phone', 'bad@chitkara.edu.in', '12345', NULL, 'nova', 1, 1, 'Sports,Random', @x);


-- =====================================================================
-- UC-2  A student logs in.
--       The API fetches the hash and compares it with bcrypt.
--       Concepts: SELECT ... WHERE on a UNIQUE key
-- =====================================================================
SELECT user_id, username, password_hash, role
  FROM users
 WHERE username = 'meera';


-- =====================================================================
-- UC-3  A student posts a new bet.
--       Concepts: procedure validation with IF/ELSEIF, SIGNAL, business rule
-- =====================================================================
CALL sp_create_bet(@riya, 'Sports', 'Will the basketball court get new hoops this year?',
                   'New hoops', 'Same old rims', 24, @new_bet);
SELECT @new_bet AS new_bet_id;
SELECT bet_id, question, category, status, time_left FROM v_bet_summary WHERE bet_id = @new_bet;

-- EXPECTED ERROR: not a question
CALL sp_create_bet(@riya, 'Sports', 'The basketball court is fine', 'Yes', 'No', 24, @x);
-- EXPECTED ERROR: both sides identical
CALL sp_create_bet(@riya, 'Sports', 'Is the court fine?', 'Yes', 'yes', 24, @x);
-- EXPECTED ERROR: unknown category
CALL sp_create_bet(@riya, 'Cooking', 'Will anyone cook in the hostel?', 'Yes', 'No', 24, @x);


-- =====================================================================
-- UC-4  A student votes on a bet (+10 clout).
--       Concepts: transaction, SELECT ... FOR UPDATE (isolation),
--       UNIQUE constraint + handler for error 1062
-- =====================================================================
SELECT clout AS clout_before FROM users WHERE user_id = @riya;
CALL sp_place_vote(@riya, 1, 'A', @clout_after);
SELECT @clout_after AS clout_after;

-- EXPECTED ERROR: voting twice on the same bet
CALL sp_place_vote(@riya, 1, 'B', @x);
-- EXPECTED ERROR: voting on a closed bet
CALL sp_place_vote(@riya, 10, 'A', @x);

-- Trigger trg_votes_after_insert wrote to the feed and awarded a badge:
SELECT message, highlight FROM activity_feed ORDER BY feed_id DESC LIMIT 3;
SELECT b.title, ub.earned_at FROM user_badges ub JOIN badges b ON b.badge_id = ub.badge_id WHERE ub.user_id = @riya;


-- =====================================================================
-- UC-5  A student reacts to a bet (click again to undo).
--       Concepts: IF EXISTS ... ELSE control flow, OUT parameter
-- =====================================================================
CALL sp_toggle_reaction(@riya, 4, 'hype', @on);   SELECT @on AS reaction_active;   -- 1
CALL sp_toggle_reaction(@riya, 4, 'hype', @on);   SELECT @on AS reaction_active;   -- 0


-- =====================================================================
-- UC-6  A bet closes and everybody who voted gets paid.
--       Concepts: CURSOR, NOT FOUND handler, LOOP/LEAVE, transaction
-- =====================================================================
CALL sp_place_vote(2, @new_bet, 'A', @x);     -- meera
CALL sp_place_vote(3, @new_bet, 'B', @x);     -- arjun
CALL sp_resolve_bet(@new_bet, @winner);
SELECT @winner AS winning_option;

SELECT u.username, v.chosen_option, v.payout
  FROM votes v JOIN users u ON u.user_id = v.user_id
 WHERE v.bet_id = @new_bet;

-- EXPECTED ERROR: trigger refuses to reopen a resolved bet
UPDATE bets SET status = 'OPEN', winning_option = NULL WHERE bet_id = @new_bet;


-- =====================================================================
-- UC-7  Close every bet whose timer has run out.
--       Concepts: cursor calling another procedure, CONTINUE handler,
--       scheduled EVENT (09_events.sql runs this every minute)
-- =====================================================================
CALL sp_resolve_expired_bets(@n);
SELECT @n AS bets_resolved_now;
SHOW EVENTS FROM bolbet;


-- =====================================================================
-- UC-8  A student deletes a bet they posted.
--       Concepts: authorisation check in a procedure, ON DELETE CASCADE,
--       AFTER DELETE trigger writing the audit log
-- =====================================================================
CALL sp_create_bet(@riya, 'Random', 'Will it rain during the fest?', 'Rain', 'Sunshine', 6, @temp_bet);
-- EXPECTED ERROR: arjun did not post it
CALL sp_delete_bet(3, @temp_bet);
CALL sp_delete_bet(@riya, @temp_bet);
SELECT * FROM audit_log WHERE table_name = 'bets' AND action = 'DELETE' ORDER BY log_id DESC LIMIT 1;


-- =====================================================================
-- UC-9  Show the weekly and all-time leaderboards.
--       Concepts: CASE in a procedure, views, window function RANK(),
--       GROUP BY + HAVING
-- =====================================================================
CALL sp_get_leaderboard('weekly', 5);
CALL sp_get_leaderboard('alltime', 5);
-- EXPECTED ERROR
CALL sp_get_leaderboard('monthly', 5);


-- =====================================================================
-- UC-10  A student opens their profile.
--        Concepts: stored functions (one uses a cursor), view with aggregates
-- =====================================================================
SELECT * FROM v_user_stats WHERE user_id = 2;
SELECT fn_user_accuracy(2) AS accuracy, fn_win_streak(2) AS streak,
       fn_rank_title(clout) AS title, fn_vote_share(4, 'A') AS bet4_percent_a
  FROM users WHERE user_id = 2;


-- =====================================================================
-- UC-11  Views: read, update through a view, WITH CHECK OPTION.
-- =====================================================================
SELECT * FROM v_open_bets ORDER BY closes_at LIMIT 5;

-- Extend a bet by one hour THROUGH the view (simple views are updatable)
UPDATE v_open_bets SET closes_at = closes_at + INTERVAL 1 HOUR WHERE bet_id = 9;
SELECT bet_id, closes_at FROM bets WHERE bet_id = 9;

-- EXPECTED ERROR: CHECK OPTION failed (the row would leave the view)
UPDATE v_open_bets SET status = 'CLOSED' WHERE bet_id = 9;

-- Security view: no email / phone / password columns
SELECT * FROM v_public_profiles LIMIT 5;


-- =====================================================================
-- UC-12  Joins
-- =====================================================================
-- INNER JOIN: who voted for what on bet 4
SELECT u.username, b.question, IF(v.chosen_option = 'A', b.option_a, b.option_b) AS picked
  FROM votes v
  INNER JOIN users u ON u.user_id = v.user_id
  INNER JOIN bets  b ON b.bet_id  = v.bet_id
 WHERE b.bet_id = 4 AND u.role = 'student';

-- LEFT JOIN: every college, even those with no students yet
SELECT c.name, COUNT(u.user_id) AS students
  FROM colleges c
  LEFT JOIN users u ON u.college_id = c.college_id AND u.role = 'student'
 GROUP BY c.college_id, c.name;

-- RIGHT JOIN: every badge and who has it (badges nobody has show NULL)
SELECT b.title, u.username
  FROM user_badges ub
  JOIN users u        ON u.user_id = ub.user_id
  RIGHT JOIN badges b ON b.badge_id = ub.badge_id
 ORDER BY b.required_bets;

-- FULL OUTER JOIN (MySQL has none, so LEFT JOIN  UNION  RIGHT JOIN):
-- students and the categories they are interested in, including
-- students with no interests and categories nobody picked
SELECT u.username, c.name AS category
  FROM users u
  LEFT JOIN user_interests ui ON ui.user_id = u.user_id
  LEFT JOIN categories c      ON c.category_id = ui.category_id
 WHERE u.role = 'student'
UNION
SELECT u.username, c.name
  FROM user_interests ui
  JOIN users u ON u.user_id = ui.user_id AND u.role = 'student'
  RIGHT JOIN categories c ON c.category_id = ui.category_id;

-- SELF JOIN: pairs of students from the same college
SELECT a.username AS student, b.username AS classmate, c.name AS college
  FROM users a
  JOIN users b    ON a.college_id = b.college_id AND a.user_id < b.user_id
  JOIN colleges c ON c.college_id = a.college_id
 WHERE a.role = 'student' AND b.role = 'student';


-- =====================================================================
-- UC-13  Nested queries and subqueries
-- =====================================================================
-- Students with more clout than the average student
SELECT username, clout FROM users
 WHERE role = 'student'
   AND clout > (SELECT AVG(clout) FROM users WHERE role = 'student')
 ORDER BY clout DESC;

-- Correlated subquery: bets with more votes than the average bet in THEIR category
SELECT s.bet_id, s.category, s.votes_a + s.votes_b AS total_votes
  FROM v_bet_summary s
 WHERE s.votes_a + s.votes_b > (SELECT AVG(s2.votes_a + s2.votes_b)
                                  FROM v_bet_summary s2
                                 WHERE s2.category = s.category);

-- EXISTS: students who have posted on the Wall
SELECT username FROM users u
 WHERE EXISTS (SELECT 1 FROM posts p WHERE p.user_id = u.user_id);

-- NOT IN: students who have never voted
SELECT username FROM users
 WHERE role = 'student'
   AND user_id NOT IN (SELECT user_id FROM votes);

-- ALL: the bet(s) with the most votes
SELECT bet_id, question FROM v_bet_summary
 WHERE votes_a + votes_b >= ALL (SELECT votes_a + votes_b FROM v_bet_summary);


-- =====================================================================
-- UC-14  Set operations: UNION, INTERSECT, EXCEPT (MINUS)
--        INTERSECT and EXCEPT need MySQL 8.0.31 or newer; the IN / NOT IN
--        version under each gives the same answer on older servers.
-- =====================================================================
-- Students who voted OR posted
SELECT user_id FROM votes  JOIN users USING (user_id) WHERE role = 'student'
UNION
SELECT user_id FROM posts;

-- Students who voted AND posted
SELECT user_id FROM votes JOIN users USING (user_id) WHERE role = 'student'
INTERSECT
SELECT user_id FROM posts;
--   same on older MySQL:
SELECT DISTINCT v.user_id FROM votes v JOIN users u USING (user_id)
 WHERE u.role = 'student' AND v.user_id IN (SELECT user_id FROM posts);

-- Students who posted but never voted (posts MINUS votes)
SELECT user_id FROM posts
EXCEPT
SELECT user_id FROM votes;
--   same on older MySQL:
SELECT DISTINCT user_id FROM posts WHERE user_id NOT IN (SELECT user_id FROM votes);


-- =====================================================================
-- UC-15  Aggregates, GROUP BY, HAVING, ORDER BY
-- =====================================================================
-- Categories where the average bet has more than 200 votes
SELECT c.name, COUNT(DISTINCT b.bet_id) AS bets, COUNT(v.vote_id) AS votes,
       ROUND(COUNT(v.vote_id) / COUNT(DISTINCT b.bet_id), 1) AS avg_votes_per_bet
  FROM categories c
  JOIN bets b       ON b.category_id = c.category_id
  LEFT JOIN votes v ON v.bet_id = b.bet_id
 GROUP BY c.category_id, c.name
HAVING avg_votes_per_bet > 200
 ORDER BY avg_votes_per_bet DESC;

-- Where clout comes from
SELECT reason, COUNT(*) AS entries, SUM(amount) AS total, MIN(amount) AS smallest, MAX(amount) AS largest
  FROM clout_ledger
 GROUP BY reason
 ORDER BY total DESC;

-- Most liked posts
SELECT title, username, likes FROM v_wall_posts ORDER BY likes DESC LIMIT 5;


-- =====================================================================
-- UC-16  Relational algebra, written as SQL
-- =====================================================================
-- Selection   σ status='OPEN' (bets)
SELECT * FROM bets WHERE status = 'OPEN';
-- Projection  π username, clout (users)
SELECT DISTINCT username, clout FROM users WHERE role = 'student';
-- Cartesian product  colleges × categories
SELECT c.name AS college, k.name AS category FROM colleges c CROSS JOIN categories k;
-- Natural join  votes ⋈ bets
SELECT * FROM votes NATURAL JOIN bets LIMIT 5;
-- Rename  ρ
SELECT u.username AS student_handle FROM users AS u WHERE u.role = 'student';


-- =====================================================================
-- UC-17  Triggers at work
-- =====================================================================
-- users.clout always equals the ledger total (trg_ledger_after_insert)
SELECT u.username, u.clout, SUM(l.amount) AS ledger_total
  FROM users u JOIN clout_ledger l ON l.user_id = u.user_id
 WHERE u.role = 'student'
 GROUP BY u.user_id, u.username, u.clout;

-- trg_ledger_before_insert stops clout going below zero
INSERT INTO clout_ledger (user_id, amount, reason) VALUES (@riya, -999999, 'ADJUSTMENT');
SELECT clout FROM users WHERE user_id = @riya;                     -- 0, not negative
SELECT amount FROM clout_ledger WHERE user_id = @riya ORDER BY txn_id DESC LIMIT 1;

-- trg_posts_before_update marks a post as edited; the AFTER trigger audits it
UPDATE posts SET title = 'The library is the new club (updated)' WHERE post_id = 1;
SELECT post_id, title, is_edited, updated_at FROM posts WHERE post_id = 1;
SELECT * FROM audit_log WHERE table_name = 'posts' ORDER BY log_id DESC LIMIT 1;

SHOW TRIGGERS FROM bolbet;


-- =====================================================================
-- UC-18  Transactions and ACID
-- =====================================================================
SELECT clout AS start_clout FROM users WHERE user_id = 2;

START TRANSACTION;
  INSERT INTO clout_ledger (user_id, amount, reason) VALUES (2, 500, 'ADJUSTMENT');
  SELECT clout AS after_bonus FROM users WHERE user_id = 2;            -- +500
  SAVEPOINT after_bonus;
  INSERT INTO clout_ledger (user_id, amount, reason) VALUES (2, -200, 'ADJUSTMENT');
  SELECT clout AS after_penalty FROM users WHERE user_id = 2;          -- +300
  ROLLBACK TO SAVEPOINT after_bonus;
  SELECT clout AS after_partial_rollback FROM users WHERE user_id = 2; -- +500
ROLLBACK;

SELECT clout AS end_clout FROM users WHERE user_id = 2;              -- back to start_clout
-- Atomicity   : the ROLLBACK undid the ledger rows AND the trigger's update together.
-- Consistency : CHECK / FK / UNIQUE constraints + triggers keep clout = SUM(ledger).
-- Isolation   : sp_place_vote locks the bet row with FOR UPDATE (default level REPEATABLE READ).
SELECT @@transaction_isolation;
-- Durability  : after COMMIT InnoDB has written the change to its redo log.


-- =====================================================================
-- UC-19  Indexes, B+Tree and EXPLAIN
-- =====================================================================
SHOW INDEX FROM bets;
-- Uses idx_bets_status_closes (look at the "key" column)
EXPLAIN SELECT bet_id FROM bets WHERE status = 'OPEN' AND closes_at <= NOW();
-- Uses the clustered primary key
EXPLAIN SELECT * FROM bets WHERE bet_id = 4;
-- Full-text index on the Wall
SELECT post_id, title, MATCH(title, body) AGAINST ('library club') AS relevance
  FROM posts
 WHERE MATCH(title, body) AGAINST ('library club' IN NATURAL LANGUAGE MODE);


-- =====================================================================
-- UC-20  DDL: ALTER, RENAME, TRUNCATE, DROP
-- =====================================================================
ALTER TABLE posts ADD COLUMN mood ENUM('hot','cold','neutral') NOT NULL DEFAULT 'neutral';
DESCRIBE posts;
ALTER TABLE posts MODIFY COLUMN mood ENUM('hot','cold','neutral','spicy') NOT NULL DEFAULT 'neutral';
ALTER TABLE posts DROP COLUMN mood;

CREATE TABLE scratch_notes (id INT PRIMARY KEY, note VARCHAR(50));
INSERT INTO scratch_notes VALUES (1, 'temporary');
ALTER TABLE scratch_notes RENAME TO scratch_pad;
TRUNCATE TABLE scratch_pad;
DROP TABLE scratch_pad;


-- =====================================================================
-- UC-21  DCL: what each database account may do (see 08_dcl.sql)
-- =====================================================================
SHOW GRANTS FOR 'bolbet_app'@'localhost';
SHOW GRANTS FOR 'bolbet_analyst'@'localhost';
-- Log in as bolbet_analyst and try:  SELECT * FROM bolbet.users;
-- -> ERROR 1142: SELECT command denied (it was REVOKEd)
-- while                              SELECT * FROM bolbet.v_public_profiles;  works.


-- =====================================================================
-- Clean up the demo student (cascades to votes, ledger, badges ...)
-- =====================================================================
DELETE FROM users WHERE username = 'riya_07';
