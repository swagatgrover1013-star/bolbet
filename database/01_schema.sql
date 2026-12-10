-- =====================================================================
--  BOLBET  |  01_schema.sql  |  DDL: CREATE DATABASE + CREATE TABLE
--  17 tables, all in 3NF / BCNF (see docs/DBMS_PROJECT.md, section 4)
-- =====================================================================

DROP DATABASE IF EXISTS bolbet;
CREATE DATABASE bolbet CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE bolbet;

-- ---------------------------------------------------------------------
-- Lookup (master) tables
-- ---------------------------------------------------------------------
CREATE TABLE colleges (
  college_id   INT          AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(80)  NOT NULL,
  city         VARCHAR(40)  NOT NULL,
  CONSTRAINT uq_colleges_name UNIQUE (name)
);

CREATE TABLE categories (
  category_id  INT          AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(30)  NOT NULL,
  description  VARCHAR(120) NULL,
  CONSTRAINT uq_categories_name UNIQUE (name)
);

CREATE TABLE badges (
  badge_id      INT          AUTO_INCREMENT PRIMARY KEY,
  title         VARCHAR(40)  NOT NULL,
  required_bets INT          NOT NULL,
  icon          VARCHAR(20)  NOT NULL,
  CONSTRAINT uq_badges_title    UNIQUE (title),
  CONSTRAINT chk_badges_required CHECK (required_bets > 0)
);

CREATE TABLE tags (
  tag_id  INT         AUTO_INCREMENT PRIMARY KEY,
  name    VARCHAR(30) NOT NULL,
  CONSTRAINT uq_tags_name UNIQUE (name)
);

-- ---------------------------------------------------------------------
-- USERS  (students, admins and "bot" accounts that make the board busy)
-- clout is a cached total of clout_ledger, kept in sync by a trigger.
-- ---------------------------------------------------------------------
CREATE TABLE users (
  user_id        INT           AUTO_INCREMENT PRIMARY KEY,
  username       VARCHAR(15)   NOT NULL,
  full_name      VARCHAR(60)   NOT NULL,
  email          VARCHAR(100)  NOT NULL,
  phone          CHAR(10)      NULL,
  password_hash  CHAR(60)      NULL,                 -- bcrypt hash, NULL for bots
  avatar_seed    VARCHAR(30)   NOT NULL DEFAULT 'you',
  college_id     INT           NULL,
  year_of_study  TINYINT       NULL,
  github_login   VARCHAR(39)   NULL,
  role           ENUM('student','admin','bot') NOT NULL DEFAULT 'student',
  clout          INT           NOT NULL DEFAULT 0,
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_users_username UNIQUE (username),
  CONSTRAINT uq_users_email    UNIQUE (email),
  CONSTRAINT fk_users_college  FOREIGN KEY (college_id) REFERENCES colleges (college_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_users_username CHECK (username REGEXP '^[a-z0-9_]{3,15}$'),
  CONSTRAINT chk_users_email    CHECK (email LIKE '%_@_%._%'),
  CONSTRAINT chk_users_phone    CHECK (phone IS NULL OR phone REGEXP '^[6-9][0-9]{9}$'),
  CONSTRAINT chk_users_year     CHECK (year_of_study IS NULL OR year_of_study BETWEEN 1 AND 4),
  CONSTRAINT chk_users_clout    CHECK (clout >= 0)
);

-- M:N  users <-> categories  (the "vibes" a student picked at sign-up)
CREATE TABLE user_interests (
  user_id     INT NOT NULL,
  category_id INT NOT NULL,
  PRIMARY KEY (user_id, category_id),
  CONSTRAINT fk_interests_user     FOREIGN KEY (user_id)     REFERENCES users (user_id)          ON DELETE CASCADE,
  CONSTRAINT fk_interests_category FOREIGN KEY (category_id) REFERENCES categories (category_id) ON DELETE CASCADE
);

-- Login sessions (bearer tokens)
CREATE TABLE sessions (
  token       CHAR(64)  PRIMARY KEY,
  user_id     INT       NOT NULL,
  created_at  DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at  DATETIME  NOT NULL,
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- BETS and everything that hangs off a bet
-- ---------------------------------------------------------------------
CREATE TABLE bets (
  bet_id          INT           AUTO_INCREMENT PRIMARY KEY,
  creator_id      INT           NULL,                -- NULL = posted by the house
  category_id     INT           NOT NULL,
  question        VARCHAR(120)  NOT NULL,
  option_a        VARCHAR(40)   NOT NULL,
  option_b        VARCHAR(40)   NOT NULL,
  status          ENUM('OPEN','CLOSED') NOT NULL DEFAULT 'OPEN',
  winning_option  ENUM('A','B') NULL,
  created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  closes_at       DATETIME      NOT NULL,
  resolved_at     DATETIME      NULL,
  CONSTRAINT fk_bets_creator  FOREIGN KEY (creator_id)  REFERENCES users (user_id)          ON DELETE SET NULL,
  CONSTRAINT fk_bets_category FOREIGN KEY (category_id) REFERENCES categories (category_id) ON DELETE RESTRICT,
  CONSTRAINT chk_bets_window   CHECK (closes_at > created_at),
  CONSTRAINT chk_bets_options  CHECK (option_a <> option_b),
  CONSTRAINT chk_bets_question CHECK (CHAR_LENGTH(question) >= 10),
  CONSTRAINT chk_bets_winner   CHECK ((status = 'OPEN'   AND winning_option IS NULL)
                                   OR (status = 'CLOSED' AND winning_option IS NOT NULL))
);

-- A user votes at most once per bet  ->  UNIQUE (user_id, bet_id)
CREATE TABLE votes (
  vote_id        INT           AUTO_INCREMENT PRIMARY KEY,
  user_id        INT           NOT NULL,
  bet_id         INT           NOT NULL,
  chosen_option  ENUM('A','B') NOT NULL,
  payout         INT           NULL,                  -- filled in when the bet resolves
  voted_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_votes_user_bet UNIQUE (user_id, bet_id),
  CONSTRAINT fk_votes_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_votes_bet  FOREIGN KEY (bet_id)  REFERENCES bets (bet_id)   ON DELETE CASCADE
);

CREATE TABLE reactions (
  user_id        INT  NOT NULL,
  bet_id         INT  NOT NULL,
  reaction_type  ENUM('doubt','hype','shook') NOT NULL,
  reacted_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, bet_id, reaction_type),
  CONSTRAINT fk_reactions_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_reactions_bet  FOREIGN KEY (bet_id)  REFERENCES bets (bet_id)   ON DELETE CASCADE
);

-- Every clout change is one row here (append-only). users.clout = SUM(amount).
CREATE TABLE clout_ledger (
  txn_id      BIGINT       AUTO_INCREMENT PRIMARY KEY,
  user_id     INT          NOT NULL,
  bet_id      INT          NULL,
  amount      INT          NOT NULL,
  reason      ENUM('WELCOME','VOTE_BONUS','BET_WIN','BET_LOSS','ADJUSTMENT') NOT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ledger_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_ledger_bet  FOREIGN KEY (bet_id)  REFERENCES bets (bet_id)   ON DELETE SET NULL
);

CREATE TABLE user_badges (
  user_id    INT      NOT NULL,
  badge_id   INT      NOT NULL,
  earned_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, badge_id),
  CONSTRAINT fk_ub_user  FOREIGN KEY (user_id)  REFERENCES users (user_id)   ON DELETE CASCADE,
  CONSTRAINT fk_ub_badge FOREIGN KEY (badge_id) REFERENCES badges (badge_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- THE WALL (posts, tags, likes)
-- ---------------------------------------------------------------------
CREATE TABLE posts (
  post_id     INT           AUTO_INCREMENT PRIMARY KEY,
  user_id     INT           NOT NULL,
  title       VARCHAR(80)   NOT NULL,
  body        VARCHAR(280)  NOT NULL,
  is_edited   BOOLEAN       NOT NULL DEFAULT FALSE,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME      NULL,
  CONSTRAINT fk_posts_user    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT chk_posts_title  CHECK (CHAR_LENGTH(title) >= 5),
  CONSTRAINT chk_posts_body   CHECK (CHAR_LENGTH(body) >= 10)
);

CREATE TABLE post_tags (
  post_id  INT NOT NULL,
  tag_id   INT NOT NULL,
  PRIMARY KEY (post_id, tag_id),
  CONSTRAINT fk_pt_post FOREIGN KEY (post_id) REFERENCES posts (post_id) ON DELETE CASCADE,
  CONSTRAINT fk_pt_tag  FOREIGN KEY (tag_id)  REFERENCES tags (tag_id)   ON DELETE CASCADE
);

CREATE TABLE post_likes (
  user_id   INT      NOT NULL,
  post_id   INT      NOT NULL,
  liked_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, post_id),
  CONSTRAINT fk_likes_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_likes_post FOREIGN KEY (post_id) REFERENCES posts (post_id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------
-- Written only by triggers
-- ---------------------------------------------------------------------
CREATE TABLE activity_feed (
  feed_id     INT           AUTO_INCREMENT PRIMARY KEY,
  user_id     INT           NULL,
  message     VARCHAR(160)  NOT NULL,
  highlight   VARCHAR(40)   NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_feed_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE SET NULL
);

CREATE TABLE audit_log (
  log_id      INT           AUTO_INCREMENT PRIMARY KEY,
  table_name  VARCHAR(30)   NOT NULL,
  action      ENUM('INSERT','UPDATE','DELETE') NOT NULL,
  record_id   INT           NOT NULL,
  details     VARCHAR(255)  NULL,
  changed_by  VARCHAR(100)  NULL,
  changed_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
);
