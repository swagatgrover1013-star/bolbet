-- =====================================================================
--  BOLBET  |  06_triggers.sql  |  Triggers
--  BEFORE triggers clean and check data (NEW.x can be changed).
--  AFTER triggers keep other tables in step: clout totals, the activity
--  feed, badges and the audit log.
-- =====================================================================
USE bolbet;

DROP TRIGGER IF EXISTS trg_users_before_insert;
DROP TRIGGER IF EXISTS trg_users_after_insert;
DROP TRIGGER IF EXISTS trg_ledger_before_insert;
DROP TRIGGER IF EXISTS trg_ledger_after_insert;
DROP TRIGGER IF EXISTS trg_bets_before_insert;
DROP TRIGGER IF EXISTS trg_bets_after_insert;
DROP TRIGGER IF EXISTS trg_bets_before_update;
DROP TRIGGER IF EXISTS trg_bets_after_update;
DROP TRIGGER IF EXISTS trg_bets_after_delete;
DROP TRIGGER IF EXISTS trg_votes_after_insert;
DROP TRIGGER IF EXISTS trg_posts_after_insert;
DROP TRIGGER IF EXISTS trg_posts_before_update;
DROP TRIGGER IF EXISTS trg_posts_after_update;
DROP TRIGGER IF EXISTS trg_posts_after_delete;

DELIMITER $$

-- ---------------------------------------------------------------------
-- USERS
-- ---------------------------------------------------------------------
-- Tidy the data before the CHECK constraints look at it
CREATE TRIGGER trg_users_before_insert
BEFORE INSERT ON users
FOR EACH ROW
BEGIN
  SET NEW.username  = LOWER(TRIM(NEW.username));
  SET NEW.email     = LOWER(TRIM(NEW.email));
  SET NEW.full_name = TRIM(NEW.full_name);
  IF NEW.phone = '' THEN
    SET NEW.phone = NULL;
  END IF;
END $$

-- "@meera just joined" in the activity feed (bots stay quiet)
CREATE TRIGGER trg_users_after_insert
AFTER INSERT ON users
FOR EACH ROW
BEGIN
  IF NEW.role = 'student' THEN
    INSERT INTO activity_feed (user_id, message, highlight)
    VALUES (NEW.user_id, CONCAT('@', NEW.username, ' just joined'), '+100 welcome clout');
  END IF;
END $$

-- ---------------------------------------------------------------------
-- CLOUT LEDGER  ->  users.clout
-- ---------------------------------------------------------------------
-- Clout can never go below zero: shrink a loss that would overdraw it
CREATE TRIGGER trg_ledger_before_insert
BEFORE INSERT ON clout_ledger
FOR EACH ROW
BEGIN
  DECLARE v_balance INT;
  SELECT clout INTO v_balance FROM users WHERE user_id = NEW.user_id;
  IF v_balance + NEW.amount < 0 THEN
    SET NEW.amount = -v_balance;
  END IF;
END $$

-- Keep the cached total in users.clout equal to SUM(ledger.amount)
CREATE TRIGGER trg_ledger_after_insert
AFTER INSERT ON clout_ledger
FOR EACH ROW
BEGIN
  UPDATE users SET clout = clout + NEW.amount WHERE user_id = NEW.user_id;
END $$

-- ---------------------------------------------------------------------
-- BETS
-- ---------------------------------------------------------------------
CREATE TRIGGER trg_bets_before_insert
BEFORE INSERT ON bets
FOR EACH ROW
BEGIN
  SET NEW.question = TRIM(NEW.question);
  SET NEW.option_a = TRIM(NEW.option_a);
  SET NEW.option_b = TRIM(NEW.option_b);
  IF RIGHT(NEW.question, 1) <> '?' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A bet must be a question (end it with ?).', MYSQL_ERRNO = 4000;
  END IF;
END $$

CREATE TRIGGER trg_bets_after_insert
AFTER INSERT ON bets
FOR EACH ROW
BEGIN
  INSERT INTO activity_feed (user_id, message)
  VALUES (NEW.creator_id,
          CONCAT('New bet dropped: "', LEFT(NEW.question, 40),
                 IF(CHAR_LENGTH(NEW.question) > 40, '..."', '"')));
END $$

-- A resolved bet is final: it can't reopen and its winner can't change
CREATE TRIGGER trg_bets_before_update
BEFORE UPDATE ON bets
FOR EACH ROW
BEGIN
  IF OLD.status = 'CLOSED' AND NEW.status = 'OPEN' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A resolved bet cannot be reopened.', MYSQL_ERRNO = 4090;
  END IF;
  IF OLD.status = 'CLOSED' AND NOT (NEW.winning_option <=> OLD.winning_option) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The result of a resolved bet cannot change.', MYSQL_ERRNO = 4090;
  END IF;
  IF OLD.status = 'OPEN' AND NEW.status = 'CLOSED' THEN
    SET NEW.resolved_at = NOW();
  END IF;
END $$

CREATE TRIGGER trg_bets_after_update
AFTER UPDATE ON bets
FOR EACH ROW
BEGIN
  IF OLD.status = 'OPEN' AND NEW.status = 'CLOSED' THEN
    INSERT INTO activity_feed (message, highlight)
    VALUES (CONCAT('"', LEFT(NEW.question, 40), IF(CHAR_LENGTH(NEW.question) > 40, '..."', '"'), ' resolved'),
            LEFT(CONCAT(IF(NEW.winning_option = 'A', NEW.option_a, NEW.option_b), ' won'), 40));

    INSERT INTO audit_log (table_name, action, record_id, details, changed_by)
    VALUES ('bets', 'UPDATE', NEW.bet_id, CONCAT('resolved, winner = ', NEW.winning_option), USER());
  END IF;
END $$

CREATE TRIGGER trg_bets_after_delete
AFTER DELETE ON bets
FOR EACH ROW
BEGIN
  INSERT INTO audit_log (table_name, action, record_id, details, changed_by)
  VALUES ('bets', 'DELETE', OLD.bet_id, CONCAT('question: ', LEFT(OLD.question, 200)), USER());
END $$

-- ---------------------------------------------------------------------
-- VOTES: feed entry + award any badges the student has now earned
-- ---------------------------------------------------------------------
CREATE TRIGGER trg_votes_after_insert
AFTER INSERT ON votes
FOR EACH ROW
BEGIN
  DECLARE v_role     VARCHAR(10);
  DECLARE v_username VARCHAR(15);
  DECLARE v_question VARCHAR(120);

  SELECT role, username INTO v_role, v_username FROM users WHERE user_id = NEW.user_id;

  IF v_role <> 'bot' THEN
    SELECT question INTO v_question FROM bets WHERE bet_id = NEW.bet_id;

    INSERT INTO activity_feed (user_id, message, highlight)
    VALUES (NEW.user_id,
            CONCAT('@', v_username, ' backed "', LEFT(v_question, 40),
                   IF(CHAR_LENGTH(v_question) > 40, '..."', '"')),
            '+10 clout');

    INSERT IGNORE INTO user_badges (user_id, badge_id)
    SELECT NEW.user_id, b.badge_id
      FROM badges b
     WHERE b.required_bets <= (SELECT COUNT(*) FROM votes WHERE user_id = NEW.user_id);
  END IF;
END $$

-- ---------------------------------------------------------------------
-- POSTS
-- ---------------------------------------------------------------------
CREATE TRIGGER trg_posts_after_insert
AFTER INSERT ON posts
FOR EACH ROW
BEGIN
  INSERT INTO activity_feed (user_id, message)
  SELECT NEW.user_id, CONCAT('@', username, ' dropped a hot take on the Wall')
    FROM users WHERE user_id = NEW.user_id;
END $$

-- Mark a post as edited only when its text really changed
CREATE TRIGGER trg_posts_before_update
BEFORE UPDATE ON posts
FOR EACH ROW
BEGIN
  IF NEW.title <> OLD.title OR NEW.body <> OLD.body THEN
    SET NEW.is_edited  = TRUE;
    SET NEW.updated_at = NOW();
  END IF;
END $$

CREATE TRIGGER trg_posts_after_update
AFTER UPDATE ON posts
FOR EACH ROW
BEGIN
  IF NEW.title <> OLD.title OR NEW.body <> OLD.body THEN
    INSERT INTO audit_log (table_name, action, record_id, details, changed_by)
    VALUES ('posts', 'UPDATE', NEW.post_id, CONCAT('old title: ', LEFT(OLD.title, 80)), USER());
  END IF;
END $$

CREATE TRIGGER trg_posts_after_delete
AFTER DELETE ON posts
FOR EACH ROW
BEGIN
  INSERT INTO audit_log (table_name, action, record_id, details, changed_by)
  VALUES ('posts', 'DELETE', OLD.post_id, CONCAT('title: ', LEFT(OLD.title, 80)), USER());
END $$

DELIMITER ;
