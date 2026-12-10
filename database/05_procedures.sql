-- =====================================================================
--  BOLBET  |  05_procedures.sql  |  Stored procedures
--  Shows: IN / OUT parameters, transactions (START TRANSACTION, COMMIT,
--  ROLLBACK), SELECT ... FOR UPDATE, cursors, EXIT / CONTINUE handlers,
--  SIGNAL / RESIGNAL, IF / ELSEIF / CASE, WHILE and LOOP.
--
--  Custom error numbers (MYSQL_ERRNO) let the API pick an HTTP status:
--    4000 bad input -> 400   4030 not allowed -> 403
--    4040 not found -> 404   4090 conflict    -> 409
-- =====================================================================
USE bolbet;

DROP PROCEDURE IF EXISTS sp_register_user;
DROP PROCEDURE IF EXISTS sp_create_bet;
DROP PROCEDURE IF EXISTS sp_place_vote;
DROP PROCEDURE IF EXISTS sp_toggle_reaction;
DROP PROCEDURE IF EXISTS sp_resolve_bet;
DROP PROCEDURE IF EXISTS sp_resolve_expired_bets;
DROP PROCEDURE IF EXISTS sp_delete_bet;
DROP PROCEDURE IF EXISTS sp_get_leaderboard;
DROP PROCEDURE IF EXISTS sp_generate_bots;
DROP PROCEDURE IF EXISTS sp_seed_bot_votes;
DROP PROCEDURE IF EXISTS sp_cleanup_sessions;

DELIMITER $$

-- ---------------------------------------------------------------------
-- UC-1  Register a student.
-- One transaction: insert the user, split the comma-separated interests
-- with a WHILE loop, then credit the +100 welcome bonus. Any failure
-- rolls the whole thing back, so there is never a half-created account.
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_register_user(
  IN  p_username      VARCHAR(30),
  IN  p_full_name     VARCHAR(60),
  IN  p_email         VARCHAR(100),
  IN  p_phone         VARCHAR(10),
  IN  p_password_hash CHAR(60),
  IN  p_avatar        VARCHAR(30),
  IN  p_college_id    INT,
  IN  p_year          TINYINT,
  IN  p_interests     VARCHAR(255),        -- e.g. 'Sports,Love Life'
  OUT p_user_id       INT
)
BEGIN
  DECLARE v_rest      VARCHAR(255);
  DECLARE v_item      VARCHAR(255);
  DECLARE v_comma     INT;
  DECLARE v_interests INT DEFAULT 0;

  DECLARE EXIT HANDLER FOR 1062                    -- duplicate key
  BEGIN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'That username or email is already registered.', MYSQL_ERRNO = 4090;
  END;
  DECLARE EXIT HANDLER FOR 3819                    -- CHECK constraint failed
  BEGIN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Some of your details are in the wrong format.', MYSQL_ERRNO = 4000;
  END;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION            -- anything else
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SET p_user_id = NULL;

  IF EXISTS (SELECT 1 FROM users WHERE username = LOWER(TRIM(p_username))) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Someone already has that username.', MYSQL_ERRNO = 4090;
  ELSEIF EXISTS (SELECT 1 FROM users WHERE email = LOWER(TRIM(p_email))) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'That email is already registered.', MYSQL_ERRNO = 4090;
  END IF;

  START TRANSACTION;

  INSERT INTO users (username, full_name, email, phone, password_hash, avatar_seed, college_id, year_of_study)
  VALUES (p_username, p_full_name, p_email, NULLIF(TRIM(p_phone), ''), p_password_hash,
          COALESCE(p_avatar, 'you'), p_college_id, p_year);
  SET p_user_id = LAST_INSERT_ID();

  -- Split 'Sports,Love Life,Random' one item at a time
  SET v_rest = TRIM(COALESCE(p_interests, ''));
  WHILE CHAR_LENGTH(v_rest) > 0 DO
    SET v_comma = LOCATE(',', v_rest);
    IF v_comma = 0 THEN
      SET v_item = TRIM(v_rest);
      SET v_rest = '';
    ELSE
      SET v_item = TRIM(LEFT(v_rest, v_comma - 1));
      SET v_rest = TRIM(SUBSTRING(v_rest, v_comma + 1));
    END IF;

    INSERT IGNORE INTO user_interests (user_id, category_id)
      SELECT p_user_id, category_id FROM categories WHERE name = v_item;
    SET v_interests = v_interests + ROW_COUNT();
  END WHILE;

  IF v_interests < 2 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pick at least two vibes.', MYSQL_ERRNO = 4000;
  END IF;

  INSERT INTO clout_ledger (user_id, amount, reason) VALUES (p_user_id, 100, 'WELCOME');

  COMMIT;
END $$

-- ---------------------------------------------------------------------
-- UC-3  Post a new bet (validation with IF / ELSEIF, business rule:
-- at most 5 open bets per student).
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_create_bet(
  IN  p_user_id   INT,
  IN  p_category  VARCHAR(30),
  IN  p_question  VARCHAR(255),
  IN  p_option_a  VARCHAR(255),
  IN  p_option_b  VARCHAR(255),
  IN  p_hours     INT,
  OUT p_bet_id    INT
)
BEGIN
  DECLARE v_category_id INT DEFAULT NULL;
  DECLARE v_open_bets   INT DEFAULT 0;
  DECLARE v_question    VARCHAR(255);
  DECLARE v_a           VARCHAR(255);
  DECLARE v_b           VARCHAR(255);

  SET p_bet_id   = NULL;
  SET v_question = TRIM(p_question);
  SET v_a        = TRIM(p_option_a);
  SET v_b        = TRIM(p_option_b);

  SELECT category_id INTO v_category_id FROM categories WHERE name = p_category;

  IF v_category_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unknown category.', MYSQL_ERRNO = 4000;
  ELSEIF CHAR_LENGTH(v_question) < 10 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Too short, use at least 10 characters.', MYSQL_ERRNO = 4000;
  ELSEIF CHAR_LENGTH(v_question) > 120 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Keep the question under 120 characters.', MYSQL_ERRNO = 4000;
  ELSEIF RIGHT(v_question, 1) <> '?' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Make it a question (end it with ?).', MYSQL_ERRNO = 4000;
  ELSEIF v_a = '' OR v_b = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Both options are needed.', MYSQL_ERRNO = 4000;
  ELSEIF CHAR_LENGTH(v_a) > 40 OR CHAR_LENGTH(v_b) > 40 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Options can be at most 40 characters.', MYSQL_ERRNO = 4000;
  ELSEIF LOWER(v_a) = LOWER(v_b) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Both sides can''t say the same thing.', MYSQL_ERRNO = 4000;
  ELSEIF p_hours NOT IN (1, 6, 24, 72) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Closing time must be 1, 6, 24 or 72 hours.', MYSQL_ERRNO = 4000;
  END IF;

  SELECT COUNT(*) INTO v_open_bets
    FROM bets
   WHERE creator_id = p_user_id AND status = 'OPEN';

  IF v_open_bets >= 5 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'You already have 5 open bets. Wait for one to close.', MYSQL_ERRNO = 4090;
  END IF;

  INSERT INTO bets (creator_id, category_id, question, option_a, option_b, closes_at)
  VALUES (p_user_id, v_category_id, v_question, v_a, v_b, NOW() + INTERVAL p_hours HOUR);

  SET p_bet_id = LAST_INSERT_ID();
END $$

-- ---------------------------------------------------------------------
-- UC-4  Vote on a bet.
-- Locks the bet row (FOR UPDATE) so it cannot close half-way through,
-- inserts the vote and the +10 bonus in ONE transaction.
-- Error 1062 (UNIQUE user_id+bet_id) means "already voted".
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_place_vote(
  IN  p_user_id    INT,
  IN  p_bet_id     INT,
  IN  p_option     CHAR(1),
  OUT p_new_clout  INT
)
BEGIN
  DECLARE v_status    VARCHAR(10) DEFAULT NULL;
  DECLARE v_closes_at DATETIME;

  DECLARE EXIT HANDLER FOR 1062
  BEGIN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'You already voted on this bet.', MYSQL_ERRNO = 4090;
  END;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  IF p_option IS NULL OR p_option NOT IN ('A', 'B') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pick option A or option B.', MYSQL_ERRNO = 4000;
  END IF;

  START TRANSACTION;

  SELECT status, closes_at INTO v_status, v_closes_at
    FROM bets
   WHERE bet_id = p_bet_id
     FOR UPDATE;

  IF v_status IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'That bet doesn''t exist.', MYSQL_ERRNO = 4040;
  ELSEIF v_status = 'CLOSED' OR v_closes_at <= NOW() THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Voting on this bet has closed.', MYSQL_ERRNO = 4090;
  END IF;

  INSERT INTO votes (user_id, bet_id, chosen_option) VALUES (p_user_id, p_bet_id, p_option);
  INSERT INTO clout_ledger (user_id, bet_id, amount, reason) VALUES (p_user_id, p_bet_id, 10, 'VOTE_BONUS');

  COMMIT;

  SELECT clout INTO p_new_clout FROM users WHERE user_id = p_user_id;
END $$

-- ---------------------------------------------------------------------
-- UC-5  React to a bet (toggle): IF EXISTS -> DELETE, ELSE -> INSERT.
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_toggle_reaction(
  IN  p_user_id INT,
  IN  p_bet_id  INT,
  IN  p_type    VARCHAR(10),
  OUT p_active  BOOLEAN
)
BEGIN
  IF p_type NOT IN ('doubt', 'hype', 'shook') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unknown reaction.', MYSQL_ERRNO = 4000;
  ELSEIF NOT EXISTS (SELECT 1 FROM bets WHERE bet_id = p_bet_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'That bet doesn''t exist.', MYSQL_ERRNO = 4040;
  END IF;

  IF EXISTS (SELECT 1 FROM reactions
              WHERE user_id = p_user_id AND bet_id = p_bet_id AND reaction_type = p_type) THEN
    DELETE FROM reactions
     WHERE user_id = p_user_id AND bet_id = p_bet_id AND reaction_type = p_type;
    SET p_active = FALSE;
  ELSE
    INSERT INTO reactions (user_id, bet_id, reaction_type) VALUES (p_user_id, p_bet_id, p_type);
    SET p_active = TRUE;
  END IF;
END $$

-- ---------------------------------------------------------------------
-- UC-6  Resolve one bet and pay everybody.
-- The popular side usually wins; 30% of the time it is an upset.
-- A CURSOR walks every vote and writes a ledger row + the payout.
-- Calling it on an already-closed bet is safe (it just returns).
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_resolve_bet(
  IN  p_bet_id  INT,
  OUT p_winner  CHAR(1)
)
BEGIN
  DECLARE v_status      VARCHAR(10) DEFAULT NULL;
  DECLARE v_winner      CHAR(1)     DEFAULT NULL;
  DECLARE v_votes_a     INT DEFAULT 0;
  DECLARE v_votes_b     INT DEFAULT 0;
  DECLARE v_popular     CHAR(1);
  DECLARE v_win_amount  INT;
  DECLARE v_loss_amount INT;
  DECLARE v_done        INT DEFAULT 0;
  DECLARE v_vote_id     INT;
  DECLARE v_user_id     INT;
  DECLARE v_choice      CHAR(1);
  DECLARE v_payout      INT;

  DECLARE cur_votes CURSOR FOR
    SELECT vote_id, user_id, chosen_option FROM votes WHERE bet_id = p_bet_id;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT status, winning_option INTO v_status, v_winner
    FROM bets
   WHERE bet_id = p_bet_id
     FOR UPDATE;

  IF v_status IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'That bet doesn''t exist.', MYSQL_ERRNO = 4040;
  END IF;

  IF v_status = 'CLOSED' THEN
    COMMIT;                                   -- someone else already resolved it
  ELSE
    SELECT COUNT(CASE WHEN chosen_option = 'A' THEN 1 END),
           COUNT(CASE WHEN chosen_option = 'B' THEN 1 END)
      INTO v_votes_a, v_votes_b
      FROM votes
     WHERE bet_id = p_bet_id;

    SET v_popular     = IF(v_votes_a >= v_votes_b, 'A', 'B');
    SET v_winner      = IF(RAND() < 0.3, IF(v_popular = 'A', 'B', 'A'), v_popular);
    SET v_win_amount  = 20 + FLOOR(RAND() * 40);
    SET v_loss_amount = 10 + FLOOR(RAND() * 15);

    UPDATE bets SET status = 'CLOSED', winning_option = v_winner WHERE bet_id = p_bet_id;

    SET v_done = 0;
    OPEN cur_votes;
    vote_loop: LOOP
      FETCH cur_votes INTO v_vote_id, v_user_id, v_choice;
      IF v_done = 1 THEN
        LEAVE vote_loop;
      END IF;

      IF v_choice = v_winner THEN
        SET v_payout = v_win_amount;
        INSERT INTO clout_ledger (user_id, bet_id, amount, reason)
        VALUES (v_user_id, p_bet_id, v_payout, 'BET_WIN');
      ELSE
        SET v_payout = -v_loss_amount;
        INSERT INTO clout_ledger (user_id, bet_id, amount, reason)
        VALUES (v_user_id, p_bet_id, v_payout, 'BET_LOSS');
      END IF;

      UPDATE votes SET payout = v_payout WHERE vote_id = v_vote_id;
    END LOOP;
    CLOSE cur_votes;

    COMMIT;
  END IF;

  SET p_winner = v_winner;
END $$

-- ---------------------------------------------------------------------
-- UC-7  Resolve every bet whose timer has run out.
-- Cursor over expired bets, calling sp_resolve_bet for each. A CONTINUE
-- handler means one bad bet does not stop the others.
-- Run by the API and by the event ev_resolve_expired_bets.
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_resolve_expired_bets(OUT p_resolved INT)
BEGIN
  DECLARE v_done   INT DEFAULT 0;
  DECLARE v_failed INT DEFAULT 0;
  DECLARE v_bet_id INT;
  DECLARE v_winner CHAR(1);

  DECLARE cur_expired CURSOR FOR
    SELECT bet_id FROM bets
     WHERE status = 'OPEN' AND closes_at <= NOW()
     ORDER BY closes_at;

  DECLARE CONTINUE HANDLER FOR NOT FOUND    SET v_done = 1;
  DECLARE CONTINUE HANDLER FOR SQLEXCEPTION SET v_failed = v_failed + 1;

  SET p_resolved = 0;

  OPEN cur_expired;
  bet_loop: LOOP
    FETCH cur_expired INTO v_bet_id;
    IF v_done = 1 THEN
      LEAVE bet_loop;
    END IF;

    SET v_winner = NULL;
    CALL sp_resolve_bet(v_bet_id, v_winner);
    IF v_winner IS NOT NULL THEN
      SET p_resolved = p_resolved + 1;
    END IF;
  END LOOP;
  CLOSE cur_expired;
END $$

-- ---------------------------------------------------------------------
-- UC-8  Delete a bet. Only its creator (or an admin) may do it.
-- Votes and reactions go with it (ON DELETE CASCADE); a trigger writes
-- the deletion to audit_log.
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_delete_bet(IN p_user_id INT, IN p_bet_id INT)
BEGIN
  DECLARE v_found   INT DEFAULT 0;
  DECLARE v_creator INT;
  DECLARE v_role    VARCHAR(10);

  SELECT COUNT(*), MAX(creator_id) INTO v_found, v_creator FROM bets WHERE bet_id = p_bet_id;
  SELECT role INTO v_role FROM users WHERE user_id = p_user_id;

  IF v_found = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'That bet doesn''t exist.', MYSQL_ERRNO = 4040;
  ELSEIF COALESCE(v_role, '') <> 'admin' AND (v_creator IS NULL OR v_creator <> p_user_id) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'You can only delete bets you created.', MYSQL_ERRNO = 4030;
  END IF;

  DELETE FROM bets WHERE bet_id = p_bet_id;
END $$

-- ---------------------------------------------------------------------
-- UC-9  Leaderboard for 'weekly' or 'alltime' (returns a result set)
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_get_leaderboard(IN p_period VARCHAR(10), IN p_limit INT)
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 100 THEN
    SET p_limit = 10;
  END IF;

  CASE p_period
    WHEN 'weekly' THEN
      SELECT user_id, username, full_name, avatar_seed, score, title, position
        FROM v_leaderboard_weekly
       ORDER BY position, username
       LIMIT p_limit;
    WHEN 'alltime' THEN
      SELECT user_id, username, full_name, avatar_seed, score, title, position
        FROM v_leaderboard_alltime
       ORDER BY position, username
       LIMIT p_limit;
    ELSE
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Period must be weekly or alltime.', MYSQL_ERRNO = 4000;
  END CASE;
END $$

-- ---------------------------------------------------------------------
-- Seed helper: create N bot accounts with a WHILE loop
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_generate_bots(IN p_count INT)
BEGIN
  DECLARE i       INT DEFAULT 0;
  DECLARE v_start INT DEFAULT 0;

  SELECT COUNT(*) + 1 INTO v_start FROM users WHERE role = 'bot';
  SET i = v_start;

  WHILE i < v_start + p_count DO
    INSERT INTO users (username, full_name, email, avatar_seed, role)
    VALUES (CONCAT('bot_', LPAD(i, 4, '0')), CONCAT('Campus Bot ', i),
            CONCAT('bot', i, '@bots.bolbet.in'), CONCAT('bot', i), 'bot');
    SET i = i + 1;
  END WHILE;
END $$

-- ---------------------------------------------------------------------
-- Seed helper: random bots vote on a bet (cursor over bots in random order)
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_seed_bot_votes(IN p_bet_id INT, IN p_votes_a INT, IN p_votes_b INT)
BEGIN
  DECLARE v_done    INT DEFAULT 0;
  DECLARE v_count   INT DEFAULT 0;
  DECLARE v_user_id INT;

  DECLARE cur_bots CURSOR FOR
    SELECT user_id FROM users WHERE role = 'bot' ORDER BY RAND();
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

  OPEN cur_bots;
  bot_loop: LOOP
    FETCH cur_bots INTO v_user_id;
    IF v_done = 1 OR v_count >= p_votes_a + p_votes_b THEN
      LEAVE bot_loop;
    END IF;

    INSERT IGNORE INTO votes (user_id, bet_id, chosen_option)
    VALUES (v_user_id, p_bet_id, IF(v_count < p_votes_a, 'A', 'B'));
    SET v_count = v_count + 1;
  END LOOP;
  CLOSE cur_bots;
END $$

-- ---------------------------------------------------------------------
-- Housekeeping: delete expired logins, report how many were removed
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_cleanup_sessions(OUT p_removed INT)
BEGIN
  DELETE FROM sessions WHERE expires_at < NOW();
  SET p_removed = ROW_COUNT();
END $$

DELIMITER ;
