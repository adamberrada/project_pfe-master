-- =============================================================
-- Seed data: course-service
-- Instructor: a0000000-0000-0000-0000-000000000002
-- Learner:   a0000000-0000-0000-0000-000000000003
-- =============================================================

-- -----------------------------------------------------------
-- CATEGORIES
-- -----------------------------------------------------------
INSERT INTO CATEGORIES (ID, NAME, DESCRIPTION, CREATED_AT, UPDATED_AT)
VALUES
('c0000000-0000-0000-0000-000000000001', 'Développement Web',   'Cours sur le développement de sites et applications web',       '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('c0000000-0000-0000-0000-000000000002', 'Data Science',        'Analyse de données, machine learning et intelligence artificielle', '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('c0000000-0000-0000-0000-000000000003', 'Design',              'Design graphique, UI/UX et expérience utilisateur',             '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('c0000000-0000-0000-0000-000000000004', 'Business',            'Marketing, entrepreneuriat et gestion',                          '2024-01-01T00:00:00', '2024-01-01T00:00:00');

-- -----------------------------------------------------------
-- SUB_CATEGORIES
-- -----------------------------------------------------------
INSERT INTO SUB_CATEGORIES (ID, NAME, DESCRIPTION, CATEGORY_ID, CREATED_AT, UPDATED_AT)
VALUES
('s0000000-0000-0000-0000-000000000001', 'Frontend',     'Frameworks et bibliothèques frontend (React, Angular, Vue)',    'c0000000-0000-0000-0000-000000000001', '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('s0000000-0000-0000-0000-000000000002', 'Backend',      'Technologies serveur (Spring Boot, Node.js, Django)',           'c0000000-0000-0000-0000-000000000001', '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('s0000000-0000-0000-0000-000000000003', 'Python',       'Programmation Python et ses écosystèmes',                      'c0000000-0000-0000-0000-000000000002', '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('s0000000-0000-0000-0000-000000000004', 'Machine Learning', 'Algorithmes et modèles de machine learning',                'c0000000-0000-0000-0000-000000000002', '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('s0000000-0000-0000-0000-000000000005', 'UI/UX',        'Conception d''interfaces et expérience utilisateur',           'c0000000-0000-0000-0000-000000000003', '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('s0000000-0000-0000-0000-000000000006', 'Marketing Digital', 'Stratégies marketing et publicité en ligne',               'c0000000-0000-0000-0000-000000000004', '2024-01-01T00:00:00', '2024-01-01T00:00:00');

-- -----------------------------------------------------------
-- COURSES
-- -----------------------------------------------------------
INSERT INTO COURSES (ID, TITLE, DESCRIPTION, CATEGORY_ID, SUB_CATEGORY_ID, INSTRUCTOR_ID, THUMBNAIL_URL, LEVEL, STATUS, PRICE, DURATION_IN_MINUTES, CREATED_AT, UPDATED_AT)
VALUES
(
  'course-0000-0000-0000-000000000001',
  'React.js Moderne',
  'Apprenez React.js avec les hooks, le contexte et les dernières pratiques. Ce cours vous guide du débutant au niveau avancé avec des projets concrets.',
  'c0000000-0000-0000-0000-000000000001',
  's0000000-0000-0000-0000-000000000001',
  'a0000000-0000-0000-0000-000000000002',
  '/images/react-course.jpg',
  'BEGINNER',
  'PUBLISHED',
  49.99,
  480,
  '2024-02-01T00:00:00',
  '2024-02-10T00:00:00'
),
(
  'course-0000-0000-0000-000000000002',
  'Spring Boot Avancé',
  'Maîtrisez Spring Boot, Spring Security, JPA et la création d''APIs RESTful. Projet complet de microservices inclus.',
  'c0000000-0000-0000-0000-000000000001',
  's0000000-0000-0000-0000-000000000002',
  'a0000000-0000-0000-0000-000000000002',
  '/images/spring-course.jpg',
  'ADVANCED',
  'PUBLISHED',
  79.99,
  720,
  '2024-03-01T00:00:00',
  '2024-03-15T00:00:00'
),
(
  'course-0000-0000-0000-000000000003',
  'Python pour la Data Science',
  'Introduction à Python pour l''analyse de données avec Pandas, NumPy, Matplotlib et les bases du machine learning.',
  'c0000000-0000-0000-0000-000000000002',
  's0000000-0000-0000-0000-000000000003',
  'a0000000-0000-0000-0000-000000000002',
  '/images/python-course.jpg',
  'BEGINNER',
  'PUBLISHED',
  39.99,
  360,
  '2024-03-10T00:00:00',
  '2024-03-20T00:00:00'
),
(
  'course-0000-0000-0000-000000000004',
  'Fondamentaux UI/UX Design',
  'Apprenez les principes du design d''interface et d''expérience utilisateur. Wireframing, prototypage et tests utilisateur.',
  'c0000000-0000-0000-0000-000000000003',
  's0000000-0000-0000-0000-000000000005',
  'a0000000-0000-0000-0000-000000000002',
  '/images/uix-course.jpg',
  'BEGINNER',
  'PUBLISHED',
  44.99,
  300,
  '2024-04-01T00:00:00',
  '2024-04-10T00:00:00'
),
(
  'course-0000-0000-0000-000000000005',
  'Docker & Kubernetes',
  'Conteneurisation avec Docker et orchestration avec Kubernetes. Déploiement, scaling et gestion de clusters.',
  'c0000000-0000-0000-0000-000000000001',
  's0000000-0000-0000-0000-000000000002',
  'a0000000-0000-0000-0000-000000000002',
  '/images/docker-course.jpg',
  'INTERMEDIATE',
  'PUBLISHED',
  69.99,
  540,
  '2024-04-15T00:00:00',
  '2024-04-25T00:00:00'
),
(
  'course-0000-0000-0000-000000000006',
  'Marketing Digital 360',
  'Stratégies complètes de marketing digital : SEO, SEA, social media, email marketing et analytics.',
  'c0000000-0000-0000-0000-000000000004',
  's0000000-0000-0000-0000-000000000006',
  'a0000000-0000-0000-0000-000000000002',
  '/images/marketing-course.jpg',
  'BEGINNER',
  'PUBLISHED',
  34.99,
  240,
  '2024-05-01T00:00:00',
  '2024-05-10T00:00:00'
);

-- -----------------------------------------------------------
-- COURSE TAGS
-- -----------------------------------------------------------
INSERT INTO COURSE_TAGS (COURSE_ID, TAG)
VALUES
('course-0000-0000-0000-000000000001', 'react'),    ('course-0000-0000-0000-000000000001', 'javascript'),
('course-0000-0000-0000-000000000001', 'frontend'),  ('course-0000-0000-0000-000000000001', 'hooks'),
('course-0000-0000-0000-000000000002', 'spring'),    ('course-0000-0000-0000-000000000002', 'java'),
('course-0000-0000-0000-000000000002', 'backend'),   ('course-0000-0000-0000-000000000002', 'microservices'),
('course-0000-0000-0000-000000000003', 'python'),    ('course-0000-0000-0000-000000000003', 'data-science'),
('course-0000-0000-0000-000000000003', 'pandas'),    ('course-0000-0000-0000-000000000003', 'numpy'),
('course-0000-0000-0000-000000000004', 'design'),    ('course-0000-0000-0000-000000000004', 'ui'),
('course-0000-0000-0000-000000000004', 'ux'),        ('course-0000-0000-0000-000000000004', 'figma'),
('course-0000-0000-0000-000000000005', 'docker'),    ('course-0000-0000-0000-000000000005', 'kubernetes'),
('course-0000-0000-0000-000000000005', 'devops'),    ('course-0000-0000-0000-000000000005', 'containers'),
('course-0000-0000-0000-000000000006', 'marketing'), ('course-0000-0000-0000-000000000006', 'seo'),
('course-0000-0000-0000-000000000006', 'social-media');

-- -----------------------------------------------------------
-- CHAPTERS (Course 1 - React)
-- -----------------------------------------------------------
INSERT INTO CHAPTERS (ID, TITLE, DESCRIPTION, ORDER_INDEX, COURSE_ID, CREATED_AT, UPDATED_AT)
VALUES
('ch-0000-0000-0000-000000000001', 'Introduction à React',     'Découvrez React et son écosystème',                       1, 'course-0000-0000-0000-000000000001', '2024-02-01T00:00:00', '2024-02-01T00:00:00'),
('ch-0000-0000-0000-000000000002', 'Composants et Props',      'Créez des composants réutilisables avec les props',       2, 'course-0000-0000-0000-000000000001', '2024-02-01T00:00:00', '2024-02-01T00:00:00'),
('ch-0000-0000-0000-000000000003', 'Hooks et State',           'Maîtrisez useState, useEffect et les hooks personnalisés', 3, 'course-0000-0000-0000-000000000001', '2024-02-01T00:00:00', '2024-02-01T00:00:00');

-- Chapters (Course 2 - Spring Boot)
INSERT INTO CHAPTERS (ID, TITLE, DESCRIPTION, ORDER_INDEX, COURSE_ID, CREATED_AT, UPDATED_AT)
VALUES
('ch-0000-0000-0000-000000000004', 'Fondamentaux Spring',      'Base de Spring Boot et l''inversion de contrôle',          1, 'course-0000-0000-0000-000000000002', '2024-03-01T00:00:00', '2024-03-01T00:00:00'),
('ch-0000-0000-0000-000000000005', 'Spring Data JPA',          'Accès aux données avec JPA et Hibernate',                  2, 'course-0000-0000-0000-000000000002', '2024-03-01T00:00:00', '2024-03-01T00:00:00'),
('ch-0000-0000-0000-000000000006', 'Spring Security',          'Authentification et autorisation avec JWT',                3, 'course-0000-0000-0000-000000000002', '2024-03-01T00:00:00', '2024-03-01T00:00:00');

-- Chapters (Course 3 - Python)
INSERT INTO CHAPTERS (ID, TITLE, DESCRIPTION, ORDER_INDEX, COURSE_ID, CREATED_AT, UPDATED_AT)
VALUES
('ch-0000-0000-0000-000000000007', 'Introduction à Python',    'Les bases de Python pour la data science',                 1, 'course-0000-0000-0000-000000000003', '2024-03-10T00:00:00', '2024-03-10T00:00:00'),
('ch-0000-0000-0000-000000000008', 'Manipulation avec Pandas', 'Analyse et transformation de données',                     2, 'course-0000-0000-0000-000000000003', '2024-03-10T00:00:00', '2024-03-10T00:00:00');

-- -----------------------------------------------------------
-- LESSONS (Chapter 1 - React)
-- -----------------------------------------------------------
INSERT INTO LESSONS (ID, TITLE, TYPE, VIDEO_URL, EXTERNAL_URL, TEXT_CONTENT, ORDER_INDEX, CHAPTER_ID, CREATED_AT, UPDATED_AT)
VALUES
('les-0000-0000-0000-000000000001', 'Qu''est-ce que React ?',           'VIDEO', 'https://www.youtube.com/watch?v=example1', NULL, NULL, 1, 'ch-0000-0000-0000-000000000001', '2024-02-01T00:00:00', '2024-02-01T00:00:00'),
('les-0000-0000-0000-000000000002', 'Configuration de l''environnement','TEXT',  NULL, NULL, 'Pour configurer votre environnement React, vous aurez besoin de Node.js (version 18 ou supérieure) et d''un éditeur de code comme VS Code. Créez votre projet avec `npx create-react-app mon-app` ou `npm create vite@latest`.', 2, 'ch-0000-0000-0000-000000000001', '2024-02-01T00:00:00', '2024-02-01T00:00:00'),
('les-0000-0000-0000-000000000003', 'Votre premier composant',          'VIDEO', 'https://www.youtube.com/watch?v=example2', NULL, NULL, 3, 'ch-0000-0000-0000-000000000001', '2024-02-01T00:00:00', '2024-02-01T00:00:00');

-- Lessons (Chapter 2 - React)
INSERT INTO LESSONS (ID, TITLE, TYPE, VIDEO_URL, EXTERNAL_URL, TEXT_CONTENT, ORDER_INDEX, CHAPTER_ID, CREATED_AT, UPDATED_AT)
VALUES
('les-0000-0000-0000-000000000004', 'Les Props',              'VIDEO', 'https://www.youtube.com/watch?v=example3', NULL, NULL, 1, 'ch-0000-0000-0000-000000000002', '2024-02-01T00:00:00', '2024-02-01T00:00:00'),
('les-0000-0000-0000-000000000005', 'Composition vs Héritage', 'TEXT', NULL, 'https://react.dev/docs/composition-vs-inheritance', 'En React, la composition est privilégiée sur l''héritage. Utilisez `children` et les props pour composer vos composants.', 2, 'ch-0000-0000-0000-000000000002', '2024-02-01T00:00:00', '2024-02-01T00:00:00');

-- Lessons (Chapter 3 - React)
INSERT INTO LESSONS (ID, TITLE, TYPE, VIDEO_URL, EXTERNAL_URL, TEXT_CONTENT, ORDER_INDEX, CHAPTER_ID, CREATED_AT, UPDATED_AT)
VALUES
('les-0000-0000-0000-000000000006', 'useState',               'VIDEO', 'https://www.youtube.com/watch?v=example4', NULL, NULL, 1, 'ch-0000-0000-0000-000000000003', '2024-02-01T00:00:00', '2024-02-01T00:00:00'),
('les-0000-0000-0000-000000000007', 'useEffect et cycle de vie', 'VIDEO', 'https://www.youtube.com/watch?v=example5', NULL, NULL, 2, 'ch-0000-0000-0000-000000000003', '2024-02-01T00:00:00', '2024-02-01T00:00:00');

-- -----------------------------------------------------------
-- COURSE_ENROLLMENTS
-- -----------------------------------------------------------
INSERT INTO COURSE_ENROLLMENTS (ID, LEARNER_ID, COURSE_ID, ACTIVE, ENROLLED_AT)
VALUES
('enr-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'course-0000-0000-0000-000000000001', TRUE,  '2024-02-15T00:00:00'),
('enr-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 'course-0000-0000-0000-000000000003', TRUE,  '2024-03-20T00:00:00'),
('enr-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000003', 'course-0000-0000-0000-000000000004', FALSE, '2024-04-05T00:00:00');

-- -----------------------------------------------------------
-- LESSON_PROGRESS
-- -----------------------------------------------------------
INSERT INTO LESSON_PROGRESS (ID, LEARNER_ID, LESSON_ID, COMPLETED, COMPLETED_AT, UPDATED_AT)
VALUES
('lp-0000000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'les-0000-0000-0000-000000000001', TRUE,  '2024-02-16T00:00:00', '2024-02-16T00:00:00'),
('lp-0000000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 'les-0000-0000-0000-000000000002', TRUE,  '2024-02-17T00:00:00', '2024-02-17T00:00:00'),
('lp-0000000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000003', 'les-0000-0000-0000-000000000003', FALSE, NULL,                     '2024-02-18T00:00:00');

-- -----------------------------------------------------------
-- COURSE_REVIEWS
-- -----------------------------------------------------------
INSERT INTO COURSE_REVIEWS (ID, LEARNER_ID, COURSE_ID, RATING, COMMENT, CREATED_AT, UPDATED_AT)
VALUES
('rev-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'course-0000-0000-0000-000000000001', 5, 'Excellent cours ! Les explications sont claires et les exercices pratiques sont très utiles.', '2024-03-01T00:00:00', '2024-03-01T00:00:00'),
('rev-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 'course-0000-0000-0000-000000000003', 4, 'Bon cours d''introduction, mais j''aurais aimé plus de projets concrets.',                        '2024-04-01T00:00:00', '2024-04-01T00:00:00');

-- -----------------------------------------------------------
-- COURSE_FAVORITES
-- -----------------------------------------------------------
INSERT INTO COURSE_FAVORITES (ID, LEARNER_ID, COURSE_ID, CREATED_AT)
VALUES
('fav-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'course-0000-0000-0000-000000000001', '2024-02-20T00:00:00'),
('fav-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 'course-0000-0000-0000-000000000005', '2024-05-01T00:00:00');
