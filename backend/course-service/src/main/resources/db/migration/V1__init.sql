CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500),
    created_at DATETIME,
    updated_at DATETIME
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sub_categories (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    category_id VARCHAR(36) NOT NULL,
    created_at DATETIME,
    updated_at DATETIME,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS courses (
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

CREATE TABLE IF NOT EXISTS course_tags (
    course_id VARCHAR(36) NOT NULL,
    tag VARCHAR(50) NOT NULL,
    PRIMARY KEY (course_id, tag),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chapters (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description VARCHAR(1000),
    order_index INT NOT NULL DEFAULT 0,
    course_id VARCHAR(36) NOT NULL,
    created_at DATETIME,
    updated_at DATETIME,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lessons (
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

CREATE TABLE IF NOT EXISTS course_enrollments (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    course_id VARCHAR(36) NOT NULL,
    active TINYINT(1) DEFAULT 1,
    enrolled_at DATETIME,
    unenrolled_at DATETIME,
    UNIQUE KEY uk_enrollment (learner_id, course_id),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lesson_progress (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    lesson_id VARCHAR(36) NOT NULL,
    completed TINYINT(1) DEFAULT 0,
    completed_at DATETIME,
    updated_at DATETIME,
    UNIQUE KEY uk_lesson_progress (learner_id, lesson_id),
    FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS course_reviews (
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

CREATE TABLE IF NOT EXISTS course_favorites (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    learner_id VARCHAR(36) NOT NULL,
    course_id VARCHAR(36) NOT NULL,
    created_at DATETIME,
    UNIQUE KEY uk_favorite (learner_id, course_id),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pomodoro_sessions (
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

CREATE TABLE IF NOT EXISTS chat_history (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36) NOT NULL,
    role ENUM('user','assistant') NOT NULL,
    message TEXT NOT NULL,
    created_at DATETIME,
    INDEX idx_chat_user (user_id),
    INDEX idx_chat_session (session_id)
) ENGINE=InnoDB;
