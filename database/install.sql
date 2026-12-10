-- =====================================================================
--  BOLBET  |  install.sql  |  Builds the whole database in order.
--
--  From a terminal, inside this "database" folder:
--      mysql -u root -p < install.sql
--  (MySQL Workbench does not understand SOURCE: open and run the files
--   01 to 09 one after another instead.)
--
--  10_use_cases.sql is NOT run here. It is the report's demo script:
--  run it statement by statement and screenshot the output.
-- =====================================================================
SOURCE 01_schema.sql;
SOURCE 02_indexes.sql;
SOURCE 03_functions.sql;
SOURCE 04_views.sql;
SOURCE 05_procedures.sql;
SOURCE 06_triggers.sql;
SOURCE 07_seed.sql;
SOURCE 08_dcl.sql;
SOURCE 09_events.sql;

SELECT 'BOLBET database installed' AS status;
SELECT * FROM bolbet.v_db_overview;
