-- =====================================================================
--  BOLBET  |  07_seed.sql  |  DML: sample data
--  Every demo account's password is  Password@123
--  (the hash below is bcrypt, the same thing the API stores)
-- =====================================================================
USE bolbet;

SET @pw = '$2a$10$yqtvNI1FQPHzpsej7iEjp.jfCnyRpGlXG/Wn7FduSOQtKLtLn7C/a';

-- ---------------------------------------------------------------------
-- Lookup tables
-- ---------------------------------------------------------------------
INSERT INTO colleges (college_id, name, city) VALUES
  (1, 'Chitkara University',          'Rajpura'),
  (2, 'Thapar Institute',             'Patiala'),
  (3, 'Punjab Engineering College',   'Chandigarh'),
  (4, 'Lovely Professional University','Phagwara'),
  (5, 'Other',                        '-');

INSERT INTO categories (category_id, name, description) VALUES
  (1, 'Campus Drama', 'Gossip, rivalries and fest chaos'),
  (2, 'Sports',       'Matches, grudge games and tournaments'),
  (3, 'Academics',    'Quizzes, exams, profs and placements'),
  (4, 'Love Life',    'Situationships and hostel romances'),
  (5, 'Pop Culture',  'Shows, music, memes and celebrities'),
  (6, 'Random',       'Everything else');

INSERT INTO badges (title, required_bets, icon) VALUES
  ('Rookie Bettor',        1,  'aim'),
  ('Board Regular',        3,  'flame'),
  ('Certified Degenerate', 6,  'skull'),
  ('Campus Oracle',        10, 'star');

INSERT INTO tags (tag_id, name) VALUES
  (1, 'campus'), (2, 'food'), (3, 'hostel'), (4, 'exams'), (5, 'fest'),
  (6, 'sports'), (7, 'wifi'), (8, 'library'), (9, 'placements'), (10, 'music');

-- ---------------------------------------------------------------------
-- Students (+ one admin). user_id is fixed so the rows below can refer to it.
-- ---------------------------------------------------------------------
INSERT INTO users (user_id, username, full_name, email, phone, password_hash, avatar_seed, college_id, year_of_study, role, created_at) VALUES
  (1,  'admin',  'Bolbet Admin',   'admin@bolbet.in',          NULL,         @pw, 'admin',  1, NULL, 'admin',   NOW() - INTERVAL 60 DAY),
  (2,  'meera',  'Meera Kapoor',   'meera@chitkara.edu.in',    '9876500001', @pw, 'meera',  1, 2,    'student', NOW() - INTERVAL 40 DAY),
  (3,  'arjun',  'Arjun Patel',    'arjun@chitkara.edu.in',    '9876500002', @pw, 'arjun',  1, 3,    'student', NOW() - INTERVAL 38 DAY),
  (4,  'simran', 'Simran Gill',    'simran@thapar.edu',        '9876500003', @pw, 'simran', 2, 4,    'student', NOW() - INTERVAL 50 DAY),
  (5,  'kabir',  'Kabir Singh',    'kabir@pec.edu.in',         NULL,         @pw, 'kabir',  3, 2,    'student', NOW() - INTERVAL 33 DAY),
  (6,  'nisha',  'Nisha Thakur',   'nisha@chitkara.edu.in',    '9876500005', @pw, 'nisha',  1, 1,    'student', NOW() - INTERVAL 30 DAY),
  (7,  'rohan',  'Rohan Dhillon',  'rohan@lpu.in',             NULL,         @pw, 'rohan',  4, 4,    'student', NOW() - INTERVAL 45 DAY),
  (8,  'priya',  'Priya Sharma',   'priya@chitkara.edu.in',    '9876500007', @pw, 'priya',  1, 2,    'student', NOW() - INTERVAL 20 DAY),
  (9,  'yash',   'Yash Rana',      'yash@thapar.edu',          NULL,         @pw, 'yash',   2, 3,    'student', NOW() - INTERVAL 18 DAY),
  (10, 'ananya', 'Ananya Mehra',   'ananya@chitkara.edu.in',   '9876500009', @pw, 'ananya', 1, 1,    'student', NOW() - INTERVAL 12 DAY);

INSERT INTO user_interests (user_id, category_id) VALUES
  (2,1),(2,4),(2,5), (3,2),(3,3), (4,1),(4,4),(4,6), (5,2),(5,6),
  (6,3),(6,5), (7,1),(7,2),(7,3), (8,3),(8,4), (9,2),(9,5), (10,4),(10,5),(10,6);

-- Clout history. The ledger trigger adds each amount to users.clout.
-- Rows older than 7 days only count on the all-time board.
INSERT INTO clout_ledger (user_id, amount, reason, created_at) VALUES
  (2, 100, 'WELCOME', NOW() - INTERVAL 40 DAY), (2, 15000, 'ADJUSTMENT', NOW() - INTERVAL 20 DAY), (2, 4800, 'BET_WIN', NOW() - INTERVAL 2 DAY),
  (3, 100, 'WELCOME', NOW() - INTERVAL 38 DAY), (3, 11000, 'ADJUSTMENT', NOW() - INTERVAL 20 DAY), (3, 3900, 'BET_WIN', NOW() - INTERVAL 3 DAY),
  (4, 100, 'WELCOME', NOW() - INTERVAL 50 DAY), (4, 18000, 'ADJUSTMENT', NOW() - INTERVAL 25 DAY), (4, 3500, 'BET_WIN', NOW() - INTERVAL 1 DAY),
  (5, 100, 'WELCOME', NOW() - INTERVAL 33 DAY), (5, 9500,  'ADJUSTMENT', NOW() - INTERVAL 15 DAY), (5, 2900, 'BET_WIN', NOW() - INTERVAL 4 DAY),
  (6, 100, 'WELCOME', NOW() - INTERVAL 30 DAY), (6, 6000,  'ADJUSTMENT', NOW() - INTERVAL 14 DAY), (6, 2100, 'BET_WIN', NOW() - INTERVAL 2 DAY),
  (7, 100, 'WELCOME', NOW() - INTERVAL 45 DAY), (7, 12500, 'ADJUSTMENT', NOW() - INTERVAL 21 DAY),
  (8, 100, 'WELCOME', NOW() - INTERVAL 20 DAY), (8, 3000,  'ADJUSTMENT', NOW() - INTERVAL 10 DAY), (8, 900,  'BET_WIN', NOW() - INTERVAL 1 DAY),
  (9, 100, 'WELCOME', NOW() - INTERVAL 18 DAY), (9, 2500,  'ADJUSTMENT', NOW() - INTERVAL 9 DAY),  (9, 700,  'BET_WIN', NOW() - INTERVAL 5 DAY),
  (10,100, 'WELCOME', NOW() - INTERVAL 12 DAY), (10,1500,  'ADJUSTMENT', NOW() - INTERVAL 8 DAY),  (10,500,  'BET_WIN', NOW() - INTERVAL 3 DAY);

-- 300 bot accounts so the board has realistic vote counts
CALL sp_generate_bots(300);

-- ---------------------------------------------------------------------
-- Bets. 1-9 are live (two close within minutes so you can watch one
-- resolve), 10-12 already expired and get resolved at the end.
-- ---------------------------------------------------------------------
INSERT INTO bets (bet_id, creator_id, category_id, question, option_a, option_b, created_at, closes_at) VALUES
  (1,  NULL, 1, 'Will the canteen''s mystery curry survive another semester?', 'It''s a legend now', 'Someone will complain', NOW() - INTERVAL 1 MINUTE, NOW() + INTERVAL 60 MINUTE),
  (2,  NULL, 3, 'Does our hostel WiFi survive placement season?', 'It holds up', 'Dead by week 2', NOW() - INTERVAL 2 MINUTE, NOW() + INTERVAL 20 MINUTE),
  (3,  2,    4, 'Will Aisha and Dev finally admit they''re dating?', 'Official by Friday', 'Denial till graduation', NOW() - INTERVAL 3 MINUTE, NOW() + INTERVAL 6 MINUTE),
  (4,  5,    2, 'Cricket society vs Football society, who takes the grudge match?', 'Cricket', 'Football', NOW() - INTERVAL 4 MINUTE, NOW() + INTERVAL 90 MINUTE),
  (5,  NULL, 3, 'Will anyone read the group project brief before the meeting?', 'One person will', 'Nobody, as always', NOW() - INTERVAL 5 MINUTE, NOW() + INTERVAL 150 MINUTE),
  (6,  NULL, 6, 'Is the vending machine on floor 3 ever getting fixed?', 'Yes, eventually', 'It''s a shrine now', NOW() - INTERVAL 6 MINUTE, NOW() + INTERVAL 240 MINUTE),
  (7,  6,    3, 'Will Professor Mehta''s pop quiz actually happen tomorrow?', 'He''s bluffing', 'It''s really happening', NOW() - INTERVAL 7 MINUTE, NOW() + INTERVAL 12 MINUTE),
  (8,  4,    1, 'Who wins best dressed at the fest, Block A or Block B?', 'Block A', 'Block B', NOW() - INTERVAL 8 MINUTE, NOW() + INTERVAL 300 MINUTE),
  (9,  NULL, 5, 'Will the fest DJ play the same five songs as last year?', 'Same playlist, obviously', 'He''ll surprise us', NOW() - INTERVAL 9 MINUTE, NOW() + INTERVAL 420 MINUTE),
  (10, NULL, 3, 'Will the library stay open till midnight during finals?', 'Yes, finally', 'Lights out at 10', NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 1 DAY),
  (11, 3,    6, 'Will the mess serve paneer twice this week?', 'Paneer twice', 'Dal forever', NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 6 HOUR),
  (12, 7,    1, 'Will the inter-college hackathon get postponed again?', 'Postponed, obviously', 'It happens on time', NOW() - INTERVAL 4 DAY, NOW() - INTERVAL 2 DAY);

CALL sp_seed_bot_votes(1,  106, 48);
CALL sp_seed_bot_votes(2,  44, 150);
CALL sp_seed_bot_votes(3,  205, 94);
CALL sp_seed_bot_votes(4,  133, 127);
CALL sp_seed_bot_votes(5,  22, 189);
CALL sp_seed_bot_votes(6,  65, 110);
CALL sp_seed_bot_votes(7,  150, 95);
CALL sp_seed_bot_votes(8,  99, 102);
CALL sp_seed_bot_votes(9,  122, 35);
CALL sp_seed_bot_votes(10, 80, 60);
CALL sp_seed_bot_votes(11, 40, 90);
CALL sp_seed_bot_votes(12, 120, 30);

-- Demo students' own calls (some on finished bets, so profiles have history)
INSERT INTO votes (user_id, bet_id, chosen_option, voted_at) VALUES
  (2, 10, 'A', NOW() - INTERVAL 2 DAY), (2, 11, 'B', NOW() - INTERVAL 1 DAY), (2, 12, 'A', NOW() - INTERVAL 3 DAY), (2, 4, 'A', NOW()),
  (3, 10, 'B', NOW() - INTERVAL 2 DAY), (3, 12, 'A', NOW() - INTERVAL 3 DAY), (3, 2, 'B', NOW()),
  (4, 10, 'A', NOW() - INTERVAL 2 DAY), (4, 11, 'A', NOW() - INTERVAL 1 DAY), (4, 1, 'A', NOW()),
  (5, 12, 'B', NOW() - INTERVAL 3 DAY), (5, 4, 'A', NOW()),
  (6, 11, 'B', NOW() - INTERVAL 1 DAY), (6, 7, 'B', NOW()),
  (8, 10, 'A', NOW() - INTERVAL 2 DAY), (8, 5, 'B', NOW());

-- Reactions from random bots (each statement uses one reaction type,
-- so the composite primary key never clashes)
INSERT INTO reactions (user_id, bet_id, reaction_type)
SELECT u.user_id, b.bet_id, 'hype'  FROM users u CROSS JOIN bets b WHERE u.role = 'bot' AND RAND() < 0.06;
INSERT INTO reactions (user_id, bet_id, reaction_type)
SELECT u.user_id, b.bet_id, 'doubt' FROM users u CROSS JOIN bets b WHERE u.role = 'bot' AND RAND() < 0.03;
INSERT INTO reactions (user_id, bet_id, reaction_type)
SELECT u.user_id, b.bet_id, 'shook' FROM users u CROSS JOIN bets b WHERE u.role = 'bot' AND RAND() < 0.02;

-- ---------------------------------------------------------------------
-- The Wall
-- ---------------------------------------------------------------------
INSERT INTO posts (post_id, user_id, title, body, created_at) VALUES
  (1,  2,  'The library is the new club',            'Third floor at 11pm has better vibes than any party this semester. Fight me.', NOW() - INTERVAL 30 MINUTE),
  (2,  3,  'Mess food tier list',                    'Rajma chawal is S tier. Thursday mystery sabzi is not even on the list.', NOW() - INTERVAL 2 HOUR),
  (3,  4,  'Fest committee needs to hear this',      'Stop booking the same DJ every year. We know all five songs by heart now.', NOW() - INTERVAL 5 HOUR),
  (4,  5,  'Football will win the grudge match',     'Cricket society has been practising for two weeks. Football has been practising since birth.', NOW() - INTERVAL 8 HOUR),
  (5,  6,  'Pop quiz conspiracy',                    'Prof Mehta announces a pop quiz every Monday and it never happens. It is psychological warfare.', NOW() - INTERVAL 12 HOUR),
  (6,  7,  'Hostel WiFi is a social experiment',     'It works perfectly at 4am and dies the moment anyone has a deadline. Coincidence? No.', NOW() - INTERVAL 1 DAY),
  (7,  8,  'Placement season survival tip',          'Practise DSA in the morning, panic in the evening. Works every time.', NOW() - INTERVAL 1 DAY),
  (8,  9,  'Unpopular opinion about 8am lectures',   'They are fine if you sleep in your clothes and treat attendance as a sport.', NOW() - INTERVAL 2 DAY),
  (9,  10, 'Vending machine shrine update',          'Someone left flowers and a coin on the floor 3 vending machine. It has become a place of worship.', NOW() - INTERVAL 2 DAY),
  (10, 2,  'Group project roles, explained',         'One person does everything, one person makes the slides, three people ask what the topic is.', NOW() - INTERVAL 3 DAY),
  (11, 4,  'Block B best dressed, no contest',       'Block A peaked at orientation. Block B has been planning fits since August.', NOW() - INTERVAL 3 DAY),
  (12, 3,  'The canteen curry deserves respect',     'Nobody knows what is in it. Nobody wants to know. It has survived four principals.', NOW() - INTERVAL 4 DAY),
  (13, 6,  'Exam timetable dropped',                 'Two papers on the same day and then a five day gap. Whoever made this enjoys chaos.', NOW() - INTERVAL 5 DAY),
  (14, 5,  'Inter-college sports week when?',        'Every year they promise it and every year it becomes a WhatsApp poll that nobody answers.', NOW() - INTERVAL 6 DAY);

INSERT INTO post_tags (post_id, tag_id) VALUES
  (1,8),(1,1), (2,2),(2,3), (3,5),(3,10), (4,6), (5,4), (6,7),(6,3), (7,9),(7,4),
  (8,1), (9,1), (10,1),(10,4), (11,5), (12,2), (13,4), (14,6);

INSERT INTO post_likes (user_id, post_id)
SELECT u.user_id, p.post_id FROM users u CROSS JOIN posts p WHERE u.role = 'bot' AND RAND() < 0.08;

-- ---------------------------------------------------------------------
-- Close the expired bets (10-12) and pay everyone who voted on them
-- ---------------------------------------------------------------------
CALL sp_resolve_expired_bets(@resolved);
SELECT @resolved AS bets_resolved_during_seed;

-- Start the activity feed clean, with a few recent headlines
DELETE FROM activity_feed;
INSERT INTO activity_feed (user_id, message, highlight, created_at) VALUES
  (5,    'Kabir S. climbed to #4 on the leaderboard', NULL,             NOW() - INTERVAL 50 MINUTE),
  (NULL, 'Block A vs Block B heating up',             NULL,             NOW() - INTERVAL 40 MINUTE),
  (NULL, 'WiFi bet closing soon',                     NULL,             NOW() - INTERVAL 30 MINUTE),
  (3,    'Arjun P. is on a',                          '12 win streak',  NOW() - INTERVAL 20 MINUTE),
  (NULL, 'New bet dropped in Love Life',              NULL,             NOW() - INTERVAL 10 MINUTE),
  (2,    'Meera K. called the curry bet correctly',   '+80 clout',      NOW() - INTERVAL 5 MINUTE);

-- Sanity check: cached clout must equal the ledger total for every user
SELECT COUNT(*) AS users_with_wrong_clout
  FROM users u
 WHERE u.clout <> (SELECT COALESCE(SUM(l.amount), 0) FROM clout_ledger l WHERE l.user_id = u.user_id);
