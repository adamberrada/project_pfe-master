CREATE TABLE IF NOT EXISTS quizzes (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    course_id VARCHAR(36) NOT NULL,
    chapter_id VARCHAR(36),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    time_limit_in_minutes INT DEFAULT 0,
    passing_score INT DEFAULT 70,
    total_points INT DEFAULT 0,
    status ENUM('DRAFT','PUBLISHED','VALIDATED','ARCHIVED') DEFAULT 'DRAFT',
    created_by VARCHAR(36),
    created_at DATETIME,
    updated_at DATETIME
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS questions (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    quiz_id VARCHAR(36) NOT NULL,
    text TEXT NOT NULL,
    points INT DEFAULT 10,
    order_index INT DEFAULT 0,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS answer_options (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    question_id VARCHAR(36) NOT NULL,
    text TEXT NOT NULL,
    correct TINYINT(1) DEFAULT 0,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS quiz_submissions (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    quiz_id VARCHAR(36) NOT NULL,
    learner_id VARCHAR(36) NOT NULL,
    score_obtained DECIMAL(5,2) DEFAULT 0,
    max_score DECIMAL(5,2) DEFAULT 0,
    passed TINYINT(1) DEFAULT 0,
    started_at DATETIME,
    submitted_at DATETIME,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS submission_answers (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    submission_id VARCHAR(36) NOT NULL,
    question_id VARCHAR(36) NOT NULL,
    selected_option_id VARCHAR(36),
    correct TINYINT(1) DEFAULT 0,
    points_awarded DECIMAL(5,2) DEFAULT 0,
    FOREIGN KEY (submission_id) REFERENCES quiz_submissions(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS learner_scores (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    quiz_id VARCHAR(36) NOT NULL,
    best_score DECIMAL(5,2) DEFAULT 0,
    attempts INT DEFAULT 1,
    passed TINYINT(1) DEFAULT 0,
    last_submitted_at DATETIME,
    UNIQUE KEY uk_learner_score (learner_id, quiz_id),
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ai_recommendations (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    quiz_id VARCHAR(36) NOT NULL,
    detected_difficulties TEXT,
    created_at DATETIME,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ai_recommendations_recommended_lessons (
    ai_recommendations_id VARCHAR(36) NOT NULL,
    recommended_lessons VARCHAR(255),
    FOREIGN KEY (ai_recommendations_id) REFERENCES ai_recommendations(id) ON DELETE CASCADE
) ENGINE=InnoDB;
