CREATE TABLE IF NOT EXISTS platform_configurations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    singleton_key VARCHAR(50) NOT NULL UNIQUE,
    site_name VARCHAR(255) DEFAULT 'EduPlatform',
    support_email VARCHAR(255),
    maintenance_mode TINYINT(1) DEFAULT 0,
    allow_registration TINYINT(1) DEFAULT 1,
    max_upload_size_in_mb INT DEFAULT 10,
    updated_at DATETIME
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS legal_contents (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    content_type ENUM('ABOUT','PRIVACY','TERMS') NOT NULL,
    html_content TEXT NOT NULL,
    version INT DEFAULT 1,
    is_active TINYINT(1) DEFAULT 1,
    updated_at DATETIME
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS faqs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    category ENUM('GENERAL','ACCOUNT','COURSES','PAYMENT') DEFAULT 'GENERAL',
    display_order INT DEFAULT 0,
    is_published TINYINT(1) DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contact_messages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sender_name VARCHAR(120) NOT NULL,
    sender_email VARCHAR(180) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    status ENUM('NEW','RESOLVED') DEFAULT 'NEW',
    admin_notes TEXT,
    created_at DATETIME
) ENGINE=InnoDB;

INSERT INTO platform_configurations (singleton_key, site_name, support_email, maintenance_mode, allow_registration)
VALUES ('default', 'EduPlatform', 'support@eduplatform.ma', 0, 1);

INSERT INTO legal_contents (content_type, html_content) VALUES
('ABOUT', '<h1>A propos d EduPlatform</h1><p>Plateforme d apprentissage en ligne.</p>'),
('PRIVACY', '<h1>Politique de confidentialite</h1><p>Nous respectons votre vie privee.</p>'),
('TERMS', '<h1>Conditions generales</h1><p>En utilisant EduPlatform, vous acceptez nos conditions.</p>');
