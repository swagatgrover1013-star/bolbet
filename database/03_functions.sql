-- =====================================================================
--  BOLBET  |  03_functions.sql  |  Stored functions
--  Shows: variables + scope, data types, IF / CASE, cursors with a
--  NOT FOUND handler, LOOP / LEAVE, RETURN.
-- =====================================================================
USE bolbet;

DROP FUNCTION IF EXISTS fn_time_left;
DROP FUNCTION IF EXISTS fn_vote_share;
DROP FUNCTION IF EXISTS fn_user_accuracy;
DROP FUNCTION IF EXISTS fn_win_streak;
DROP FUNCTION IF EXISTS fn_rank_title;

DELIMITER $$

-- ---------------------------------------------------------------------
-- fn_time_left('2026-12-14 18:00:00')  ->  '3h 12m left'
-- Same rules as the countdown on the bet cards.
-- ---------------------------------------------------------------------
CREATE FUNCTION fn_time_left(p_closes_at DATETIME)
RETURNS VARCHAR(30)
NOT DETERMINISTIC NO SQL
BEGIN
  DECLARE v_seconds BIGINT;
  DECLARE v_minutes BIGINT;
  DECLARE v_hours   BIGINT;

  SET v_seconds = TIMESTAMPDIFF(SECOND, NOW(), p_closes_at);
  IF v_seconds <= 0 THEN
    RETURN 'closed';
  END IF;

  SET v_minutes = v_seconds DIV 60;
  SET v_hours   = v_minutes DIV 60;

  RETURN CASE
    WHEN v_hours >= 24 THEN CONCAT(v_hours DIV 24, 'd ', v_hours MOD 24, 'h left')
    WHEN v_hours > 0   THEN CONCAT(v_hours, 'h ', v_minutes MOD 60, 'm left')
    WHEN v_minutes > 0 THEN CONCAT(v_minutes, 'm left')
    ELSE CONCAT(v_seconds, 's left')
  END;
END $$

-- ---------------------------------------------------------------------
-- fn_vote_share(bet, 'A')  ->  percentage of votes on side A (50 if none)
-- ---------------------------------------------------------------------
CREATE FUNCTION fn_vote_share(p_bet_id INT, p_option CHAR(1))
RETURNS DECIMAL(5,1)
READS SQL DATA
BEGIN
  DECLARE v_total INT DEFAULT 0;
  DECLARE v_side  INT DEFAULT 0;

  SELECT COUNT(*), COUNT(CASE WHEN chosen_option = p_option THEN 1 END)
    INTO v_total, v_side
    FROM votes
   WHERE bet_id = p_bet_id;

  IF v_total = 0 THEN
    RETURN 50.0;
  END IF;
  RETURN ROUND(v_side * 100 / v_total, 1);
END $$

-- ---------------------------------------------------------------------
-- fn_user_accuracy(user)  ->  % of resolved calls that won, NULL if none
-- ---------------------------------------------------------------------
CREATE FUNCTION fn_user_accuracy(p_user_id INT)
RETURNS DECIMAL(5,1)
READS SQL DATA
BEGIN
  DECLARE v_finished INT DEFAULT 0;
  DECLARE v_wins     INT DEFAULT 0;

  SELECT COUNT(*), COUNT(CASE WHEN payout > 0 THEN 1 END)
    INTO v_finished, v_wins
    FROM votes
   WHERE user_id = p_user_id
     AND payout IS NOT NULL;

  IF v_finished = 0 THEN
    RETURN NULL;
  END IF;
  RETURN ROUND(v_wins * 100 / v_finished, 1);
END $$

-- ---------------------------------------------------------------------
-- fn_win_streak(user)  ->  wins in a row, counting back from the most
-- recently resolved bet.  Walks the results with a CURSOR.
-- ---------------------------------------------------------------------
CREATE FUNCTION fn_win_streak(p_user_id INT)
RETURNS INT
READS SQL DATA
BEGIN
  DECLARE v_done   INT DEFAULT 0;
  DECLARE v_payout INT;
  DECLARE v_streak INT DEFAULT 0;

  DECLARE cur_results CURSOR FOR
    SELECT v.payout
      FROM votes v
      JOIN bets  b ON b.bet_id = v.bet_id
     WHERE v.user_id = p_user_id
       AND b.status  = 'CLOSED'
     ORDER BY b.resolved_at DESC, b.bet_id DESC;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

  OPEN cur_results;
  read_loop: LOOP
    FETCH cur_results INTO v_payout;
    IF v_done = 1 OR v_payout IS NULL OR v_payout <= 0 THEN
      LEAVE read_loop;                    -- first loss ends the streak
    END IF;
    SET v_streak = v_streak + 1;
  END LOOP;
  CLOSE cur_results;

  RETURN v_streak;
END $$

-- ---------------------------------------------------------------------
-- fn_rank_title(clout)  ->  a title for the leaderboard
-- ---------------------------------------------------------------------
CREATE FUNCTION fn_rank_title(p_clout INT)
RETURNS VARCHAR(30)
DETERMINISTIC NO SQL
BEGIN
  RETURN CASE
    WHEN p_clout >= 10000 THEN 'Campus legend'
    WHEN p_clout >= 3000  THEN 'Certified oracle'
    WHEN p_clout >= 1000  THEN 'Board regular'
    WHEN p_clout >= 200   THEN 'Rising bettor'
    ELSE 'Fresher'
  END;
END $$

DELIMITER ;
