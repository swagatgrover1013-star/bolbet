-- =====================================================================
--  BOLBET  |  09_events.sql  |  Scheduled events
--  MySQL runs these itself, so bets resolve even when no one has the
--  website open. (The API also resolves expired bets whenever the bet
--  list is requested, so the app works with or without these.)
-- =====================================================================
USE bolbet;

SET GLOBAL event_scheduler = ON;

DROP EVENT IF EXISTS ev_resolve_expired_bets;
DROP EVENT IF EXISTS ev_cleanup_sessions;

CREATE EVENT ev_resolve_expired_bets
  ON SCHEDULE EVERY 1 MINUTE
  DO CALL sp_resolve_expired_bets(@resolved_by_event);

CREATE EVENT ev_cleanup_sessions
  ON SCHEDULE EVERY 1 DAY
  DO CALL sp_cleanup_sessions(@removed_sessions);
