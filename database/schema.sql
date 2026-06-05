-- ===================================================================
-- EduPlatform – MySQL Schema (matches JPA entities exactly)
-- Run: mysql -u root -p < schema.sql
-- ===================================================================

CREATE DATABASE IF NOT EXISTS elearning_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE elearning_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS sub_categories;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS course_tags;
DROP TABLE IF EXISTS chapters;
DROP TABLE IF EXISTS lessons;
DROP TABLE IF EXISTS course_enrollments;
DROP TABLE IF EXISTS lesson_progress;
DROP TABLE IF EXISTS course_reviews;
DROP TABLE IF EXISTS course_favorites;
DROP TABLE IF EXISTS pomodoro_sessions;
DROP TABLE IF EXISTS chat_history;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS notification_settings;
DROP TABLE IF EXISTS platform_configurations;
DROP TABLE IF EXISTS legal_contents;
DROP TABLE IF EXISTS faqs;
DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS quizzes;
DROP TABLE IF EXISTS questions;
DROP TABLE IF EXISTS answer_options;
DROP TABLE IF EXISTS quiz_submissions;
DROP TABLE IF EXISTS submission_answers;
DROP TABLE IF EXISTS learner_scores;
DROP TABLE IF EXISTS ai_recommendations;
DROP TABLE IF EXISTS admin_broadcasts;
DROP TABLE IF EXISTS course_metrics;
DROP TABLE IF EXISTS learner_daily_activity;
DROP TABLE IF EXISTS quiz_performance_summary;
SET FOREIGN_KEY_CHECKS = 1;

-- ===================================================================
-- AUTH SERVICE: USERS
-- ===================================================================
CREATE TABLE users (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    firstname VARCHAR(120) NOT NULL,
    lastname VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('ROLE_STUDENT','ROLE_INSTRUCTOR','ROLE_ADMIN') DEFAULT 'ROLE_STUDENT',
    status ENUM('ACTIVE','PENDING','SUSPENDED') DEFAULT 'ACTIVE',
    avatar_url VARCHAR(500),
    bio TEXT,
    phone VARCHAR(20),
    email_verified TINYINT(1) DEFAULT 0,
    phone_verified TINYINT(1) DEFAULT 0,
    language VARCHAR(10) DEFAULT 'fr',
    socials_github VARCHAR(255),
    socials_linkedin VARCHAR(255),
    socials_twitter VARCHAR(255),
    socials_website VARCHAR(255),
    created_at DATETIME,
    updated_at DATETIME
) ENGINE=InnoDB;

-- ===================================================================
-- COURSE SERVICE: CATEGORIES
-- ===================================================================
CREATE TABLE categories (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500),
    created_at DATETIME,
    updated_at DATETIME
) ENGINE=InnoDB;

CREATE TABLE sub_categories (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    category_id VARCHAR(36) NOT NULL,
    created_at DATETIME,
    updated_at DATETIME,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ===================================================================
-- COURSE SERVICE: COURSES
-- ===================================================================
CREATE TABLE courses (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(2000) NOT NULL,
    category_id VARCHAR(36) NOT NULL,
    sub_category_id VARCHAR(36),
    instructor_id VARCHAR(36) NOT NULL,
    thumbnail_url VARCHAR(500),
    level ENUM('BEGINNER','INTERMEDIATE','ADVANCED') NOT NULL DEFAULT 'BEGINNER',
    status ENUM('DRAFT','SUBMITTED','PUBLISHED','ARCHIVED','REJECTED') NOT NULL DEFAULT 'DRAFT',
    price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    duration_in_minutes INT,
    created_at DATETIME,
    updated_at DATETIME,
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (sub_category_id) REFERENCES sub_categories(id)
) ENGINE=InnoDB;

CREATE TABLE course_tags (
    course_id VARCHAR(36) NOT NULL,
    tag VARCHAR(50) NOT NULL,
    PRIMARY KEY (course_id, tag),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ===================================================================
-- COURSE SERVICE: CHAPTERS
-- ===================================================================
CREATE TABLE chapters (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(1000),
    order_index INT NOT NULL DEFAULT 0,
    course_id VARCHAR(36) NOT NULL,
    created_at DATETIME,
    updated_at DATETIME,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ===================================================================
-- COURSE SERVICE: LESSONS
-- ===================================================================
CREATE TABLE lessons (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    type ENUM('VIDEO','EXTERNAL_LINK','TEXT') NOT NULL DEFAULT 'TEXT',
    video_url VARCHAR(500),
    external_url VARCHAR(500),
    text_content VARCHAR(10000),
    order_index INT NOT NULL DEFAULT 0,
    chapter_id VARCHAR(36) NOT NULL,
    created_at DATETIME,
    updated_at DATETIME,
    FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ===================================================================
-- COURSE SERVICE: ENROLLMENTS
-- ===================================================================
CREATE TABLE course_enrollments (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    course_id VARCHAR(36) NOT NULL,
    active TINYINT(1) DEFAULT 1,
    enrolled_at DATETIME,
    unenrolled_at DATETIME,
    UNIQUE KEY uk_enrollment (learner_id, course_id),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ===================================================================
-- COURSE SERVICE: LESSON PROGRESS
-- ===================================================================
CREATE TABLE lesson_progress (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    lesson_id VARCHAR(36) NOT NULL,
    completed TINYINT(1) DEFAULT 0,
    completed_at DATETIME,
    updated_at DATETIME,
    UNIQUE KEY uk_lesson_progress (learner_id, lesson_id),
    FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ===================================================================
-- COURSE SERVICE: REVIEWS & FAVORITES
-- ===================================================================
CREATE TABLE course_reviews (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    course_id VARCHAR(36) NOT NULL,
    rating INT NOT NULL,
    comment VARCHAR(2000),
    created_at DATETIME,
    updated_at DATETIME,
    UNIQUE KEY uk_review (learner_id, course_id),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE course_favorites (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    course_id VARCHAR(36) NOT NULL,
    created_at DATETIME,
    UNIQUE KEY uk_favorite (learner_id, course_id),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ===================================================================
-- COURSE SERVICE: POMODORO SESSIONS
-- ===================================================================
CREATE TABLE pomodoro_sessions (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    course_id VARCHAR(36),
    session_type ENUM('WORK','SHORT_BREAK','LONG_BREAK') NOT NULL DEFAULT 'WORK',
    cycle_count INT DEFAULT 1,
    work_duration_minutes INT DEFAULT 25,
    break_duration_minutes INT DEFAULT 5,
    started_at DATETIME,
    ended_at DATETIME,
    completed TINYINT(1) DEFAULT 0,
    INDEX idx_pomodoro_learner (learner_id),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ===================================================================
-- COURSE SERVICE: CHAT HISTORY
-- ===================================================================
CREATE TABLE chat_history (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36) NOT NULL,
    role ENUM('user','assistant') NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME,
    INDEX idx_chat_user (user_id),
    INDEX idx_chat_session (session_id)
) ENGINE=InnoDB;

-- ===================================================================
-- QUIZ SERVICE: QUIZZES
-- ===================================================================
CREATE TABLE quizzes (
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

CREATE TABLE questions (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    quiz_id VARCHAR(36) NOT NULL,
    text TEXT NOT NULL,
    points INT DEFAULT 10,
    order_index INT DEFAULT 0,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE answer_options (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    question_id VARCHAR(36) NOT NULL,
    text TEXT NOT NULL,
    correct TINYINT(1) DEFAULT 0,
    FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE quiz_submissions (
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

CREATE TABLE submission_answers (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    submission_id VARCHAR(36) NOT NULL,
    question_id VARCHAR(36) NOT NULL,
    selected_option_id VARCHAR(36),
    correct TINYINT(1) DEFAULT 0,
    points_awarded DECIMAL(5,2) DEFAULT 0,
    FOREIGN KEY (submission_id) REFERENCES quiz_submissions(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES questions(id)
) ENGINE=InnoDB;

CREATE TABLE learner_scores (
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

CREATE TABLE ai_recommendations (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    quiz_id VARCHAR(36) NOT NULL,
    detected_difficulties TEXT,
    created_at DATETIME,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ai_recommendations_recommended_lessons (
    ai_recommendations_id VARCHAR(36) NOT NULL,
    recommended_lessons VARCHAR(255),
    FOREIGN KEY (ai_recommendations_id) REFERENCES ai_recommendations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ===================================================================
-- NOTIFICATION SERVICE
-- ===================================================================
CREATE TABLE notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('INFO','SUCCESS','WARNING','COURSE_PUBLISHED','QUIZ_FAILED','NEW_RECOMMENDATION','ENROLLMENT_CONFIRMED','REMINDER') DEFAULT 'INFO',
    status ENUM('UNREAD','READ') DEFAULT 'UNREAD',
    created_at DATETIME,
    INDEX idx_notifications_recipient (recipient_id)
) ENGINE=InnoDB;

CREATE TABLE notification_settings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    enable_email TINYINT(1) DEFAULT 1,
    enable_in_app TINYINT(1) DEFAULT 1,
    channel_type ENUM('EMAIL','PUSH','SYSTEM') DEFAULT 'SYSTEM',
    updated_at DATETIME
) ENGINE=InnoDB;

CREATE TABLE admin_broadcasts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('INFO','SUCCESS','WARNING','COURSE_PUBLISHED','QUIZ_FAILED','NEW_RECOMMENDATION','ENROLLMENT_CONFIRMED','REMINDER') DEFAULT 'INFO',
    audience ENUM('ALL','LEARNER','TEACHER','SUBADMIN') DEFAULT 'ALL',
    recipients INT DEFAULT 0,
    created_at DATETIME
) ENGINE=InnoDB;

-- ===================================================================
-- PLATFORM SERVICE
-- ===================================================================
CREATE TABLE platform_configurations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    singleton_key VARCHAR(50) NOT NULL UNIQUE,
    site_name VARCHAR(255) DEFAULT 'EduPlatform',
    support_email VARCHAR(255),
    maintenance_mode TINYINT(1) DEFAULT 0,
    allow_registration TINYINT(1) DEFAULT 1,
    max_upload_size_in_mb INT DEFAULT 10,
    updated_at DATETIME
) ENGINE=InnoDB;

CREATE TABLE legal_contents (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    content_type ENUM('ABOUT','PRIVACY','TERMS') NOT NULL,
    html_content TEXT NOT NULL,
    version INT DEFAULT 1,
    is_active TINYINT(1) DEFAULT 1,
    updated_at DATETIME
) ENGINE=InnoDB;

CREATE TABLE faqs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    category ENUM('GENERAL','ACCOUNT','COURSES','PAYMENT') DEFAULT 'GENERAL',
    display_order INT DEFAULT 0,
    is_published TINYINT(1) DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE contact_messages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sender_name VARCHAR(120) NOT NULL,
    sender_email VARCHAR(180) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    status ENUM('NEW','RESOLVED') DEFAULT 'NEW',
    admin_notes TEXT,
    created_at DATETIME
) ENGINE=InnoDB;

-- ===================================================================
-- ANALYTICS SERVICE
-- ===================================================================
CREATE TABLE course_metrics (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    course_id VARCHAR(36) NOT NULL UNIQUE,
    teacher_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    total_enrollments INT DEFAULT 0,
    completion_rate DECIMAL(5,2) DEFAULT 0.00,
    average_rating DECIMAL(2,1) DEFAULT 0.0,
    total_revenue DECIMAL(12,2) DEFAULT 0.00
) ENGINE=InnoDB;

CREATE TABLE learner_daily_activity (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    activity_date DATE NOT NULL,
    time_spent_in_minutes INT DEFAULT 0,
    lessons_completed_count INT DEFAULT 0,
    quiz_taken_count INT DEFAULT 0,
    UNIQUE KEY uk_daily_activity (learner_id, activity_date)
) ENGINE=InnoDB;

CREATE TABLE quiz_performance_summary (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    quiz_id VARCHAR(36) NOT NULL UNIQUE,
    course_id VARCHAR(36) NOT NULL,
    total_attempts INT DEFAULT 0,
    global_success_rate DECIMAL(5,2) DEFAULT 0.00,
    hardest_question_id VARCHAR(36)
) ENGINE=InnoDB;

-- ===================================================================
-- SEED: PLATFORM CONFIG
-- ===================================================================
INSERT INTO platform_configurations (singleton_key, site_name, support_email, maintenance_mode, allow_registration)
VALUES ('default', 'EduPlatform', 'support@eduplatform.ma', 0, 1);

INSERT INTO legal_contents (content_type, html_content) VALUES
('ABOUT', '<h1>A propos d EduPlatform</h1><p>Plateforme d apprentissage en ligne.</p>'),
('PRIVACY', '<h1>Politique de confidentialite</h1><p>Nous respectons votre vie privee.</p>'),
('TERMS', '<h1>Conditions generales</h1><p>En utilisant EduPlatform, vous acceptez nos conditions.</p>');
