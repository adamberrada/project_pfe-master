-- ===================================================================
-- Test Data Seed for E-Learning Platform
-- Run after the app starts (DataInitializer creates users)
-- Run: mysql -u root -p < database/test-data.sql
-- ===================================================================

USE elearning_db;

SET FOREIGN_KEY_CHECKS = 0;

-- Clean previous test data
DELETE FROM quiz_submissions WHERE quiz_id LIKE 'a1000000%';
DELETE FROM answer_options WHERE question_id LIKE 'a1000000%';
DELETE FROM questions WHERE quiz_id LIKE 'a1000000%';
DELETE FROM quizzes WHERE course_id LIKE 'a1000000%';
DELETE FROM lesson_progress WHERE course_id LIKE 'a1000000%';
DELETE FROM course_reviews WHERE course_id LIKE 'a1000000%';
DELETE FROM course_favorites WHERE course_id LIKE 'a1000000%';
DELETE FROM course_enrollments WHERE course_id LIKE 'a1000000%';
DELETE FROM lessons WHERE chapter_id LIKE 'a1000000%';
DELETE FROM chapters WHERE course_id LIKE 'a1000000%';
DELETE FROM courses WHERE id LIKE 'a1000000%';

-- Known user IDs (set by DataInitializer / JPA)
SET @instructor_id = '4ab83aaf-b647-4c90-a3da-a36221004148';
SET @learner_id    = 'bd6c5f3d-6161-4ccf-b8b8-7cf6478fa734';
SET @category_id   = '9fc05e63-5542-4d83-95cb-c2cc69c1244e'; -- Tech

-- ===================================================================
-- 1. Course
-- ===================================================================
INSERT INTO courses (id, title, description, category_id, instructor_id, level, status, price, duration_in_minutes, created_at, updated_at)
VALUES (
    'a1000000-0000-0000-0000-000000000001',
    'Introduction au Développement Web',
    'Apprenez les bases du développement web : HTML, CSS et JavaScript. Ce cours complet vous guidera de zéro à la création de sites web interactifs.',
    @category_id,
    @instructor_id,
    'BEGINNER',
    'PUBLISHED',
    49.99,
    480,
    NOW(), NOW()
);

-- ===================================================================
-- 2. Chapters
-- ===================================================================
INSERT INTO chapters (id, title, description, order_index, course_id, created_at, updated_at) VALUES
('a1000000-0000-0000-0000-000000000010', 'Fondamentaux du HTML', 'Structurez vos pages web avec HTML5', 1, 'a1000000-0000-0000-0000-000000000001', NOW(), NOW()),
('a1000000-0000-0000-0000-000000000020', 'CSS et Design Responsive', 'Stylisez vos pages et rendez-les adaptatives', 2, 'a1000000-0000-0000-0000-000000000001', NOW(), NOW()),
('a1000000-0000-0000-0000-000000000030', 'JavaScript Interactif', 'Rendez vos pages dynamiques avec JavaScript', 3, 'a1000000-0000-0000-0000-000000000001', NOW(), NOW());

-- ===================================================================
-- 3. Lessons (Chapter 1 - HTML)
-- ===================================================================
INSERT INTO lessons (id, title, type, text_content, order_index, chapter_id, created_at, updated_at) VALUES
('a1000000-0000-0000-0000-000000000101', 'Introduction à HTML', 'TEXT',
'<h2>Qu''est-ce que HTML ?</h2><p>HTML (HyperText Markup Language) est le langage standard pour créer des pages web.</p><p>Il utilise des "balises" pour structurer le contenu : titres, paragraphes, images, liens, etc.</p><h3>Exemple de base</h3><pre>&lt;!DOCTYPE html&gt;\n&lt;html&gt;\n&lt;head&gt;\n  &lt;title&gt;Ma Page&lt;/title&gt;\n&lt;/head&gt;\n&lt;body&gt;\n  &lt;h1&gt;Bonjour le monde !&lt;/h1&gt;\n  &lt;p&gt;Ceci est mon premier paragraphe.&lt;/p&gt;\n&lt;/body&gt;\n&lt;/html&gt;</pre><p>Essayez de copier ce code dans un fichier .html et ouvrez-le dans votre navigateur.</p>',
1, 'a1000000-0000-0000-0000-000000000010', NOW(), NOW());

INSERT INTO lessons (id, title, type, text_content, order_index, chapter_id, created_at, updated_at) VALUES
('a1000000-0000-0000-0000-000000000102', 'Balises essentielles', 'TEXT',
'<h2>Les balises HTML les plus utilisées</h2><ul><li><strong>&lt;h1&gt; à &lt;h6&gt;</strong> : Titres de différents niveaux</li><li><strong>&lt;p&gt;</strong> : Paragraphe</li><li><strong>&lt;a href="..."&gt;</strong> : Lien hypertexte</li><li><strong>&lt;img src="..."&gt;</strong> : Image</li><li><strong>&lt;ul&gt; / &lt;ol&gt;</strong> : Listes à puces / numérotées</li><li><strong>&lt;div&gt;</strong> : Conteneur générique</li><li><strong>&lt;span&gt;</strong> : Élément en ligne</li></ul><p>Chaque balise peut avoir des attributs pour préciser son comportement.</p>',
2, 'a1000000-0000-0000-0000-000000000010', NOW(), NOW());

-- ===================================================================
-- 4. Lessons (Chapter 2 - CSS)
-- ===================================================================
INSERT INTO lessons (id, title, type, text_content, order_index, chapter_id, created_at, updated_at) VALUES
('a1000000-0000-0000-0000-000000000201', 'Introduction à CSS', 'TEXT',
'<h2>Qu''est-ce que CSS ?</h2><p>CSS (Cascading Style Sheets) est le langage qui permet de styliser vos pages HTML.</p><p>Avec CSS, vous pouvez changer les couleurs, les polices, les espacements, et bien plus encore.</p><h3>Syntaxe CSS</h3><pre>selecteur {\n  propriete: valeur;\n}</pre><h3>Exemple</h3><pre>h1 {\n  color: blue;\n  font-size: 24px;\n  text-align: center;\n}</pre><p>Il existe trois façons d''inclure du CSS :</p><ol><li>En ligne (attribut style)</li><li>Dans le &lt;head&gt; (balise &lt;style&gt;)</li><li>Fichier externe (.css)</li></ol>',
1, 'a1000000-0000-0000-0000-000000000020', NOW(), NOW());

-- ===================================================================
-- 5. Lessons (Chapter 3 - JavaScript)
-- ===================================================================
INSERT INTO lessons (id, title, type, text_content, order_index, chapter_id, created_at, updated_at) VALUES
('a1000000-0000-0000-0000-000000000301', 'Variables et Types', 'TEXT',
'<h2>Les bases de JavaScript</h2><p>JavaScript est le langage de programmation du web. Il permet de rendre les pages interactives.</p><h3>Les variables</h3><pre>// Trois façons de déclarer\nlet nom = "Jean";\nconst age = 25;\nvar ancienne = "à éviter";\n\n// Types de données\nlet texte = "Chaîne de caractères";\nlet nombre = 42;\nlet booleen = true;\nlet tableau = [1, 2, 3];\nlet objet = { prenom: "Jean", age: 25 };</pre><h3>Opérations</h3><pre>let somme = 10 + 5;\nlet concat = "Bonjour " + "tout le monde";\nlet estGrand = age > 18;</pre>',
1, 'a1000000-0000-0000-0000-000000000030', NOW(), NOW());

-- ===================================================================
-- 6. Quiz (Chapter 2 - CSS)
-- ===================================================================
INSERT INTO quizzes (id, course_id, chapter_id, title, description, time_limit_in_minutes, passing_score, status, created_by, created_at, updated_at)
VALUES (
    'a1000000-0000-0000-0000-000000000401',
    'a1000000-0000-0000-0000-000000000001',
    'a1000000-0000-0000-0000-000000000020',
    'Quiz CSS - Les Fondamentaux',
    'Testez vos connaissances sur les bases de CSS abordées dans le chapitre 2.',
    10,
    70,
    'PUBLISHED',
    @instructor_id,
    NOW(), NOW()
);

-- ===================================================================
-- 7. Questions
-- ===================================================================
INSERT INTO questions (id, quiz_id, text, points, order_index) VALUES
('a1000000-0000-0000-0000-000000000501', 'a1000000-0000-0000-0000-000000000401', 'Que signifie l''acronyme CSS ?', 10, 1),
('a1000000-0000-0000-0000-000000000502', 'a1000000-0000-0000-0000-000000000401', 'Quelle propriété CSS permet de changer la couleur du texte ?', 10, 2),
('a1000000-0000-0000-0000-000000000503', 'a1000000-0000-0000-0000-000000000401', 'Comment centrer horizontalement un élément bloc ?', 10, 3);

-- ===================================================================
-- 8. Answer Options
-- ===================================================================
INSERT INTO answer_options (id, question_id, text, correct) VALUES
-- Q1: Que signifie CSS ?
('a1000000-0000-0000-0000-000000000601', 'a1000000-0000-0000-0000-000000000501', 'Cascading Style Sheets', 1),
('a1000000-0000-0000-0000-000000000602', 'a1000000-0000-0000-0000-000000000501', 'Colorful Style Sheets', 0),
('a1000000-0000-0000-0000-000000000603', 'a1000000-0000-0000-0000-000000000501', 'Computer Style Sheets', 0),
('a1000000-0000-0000-0000-000000000604', 'a1000000-0000-0000-0000-000000000501', 'Creative Style System', 0),

-- Q2: Changer couleur texte
('a1000000-0000-0000-0000-000000000605', 'a1000000-0000-0000-0000-000000000502', 'text-color', 0),
('a1000000-0000-0000-0000-000000000606', 'a1000000-0000-0000-0000-000000000502', 'font-color', 0),
('a1000000-0000-0000-0000-000000000607', 'a1000000-0000-0000-0000-000000000502', 'color', 1),
('a1000000-0000-0000-0000-000000000608', 'a1000000-0000-0000-0000-000000000502', 'text-style', 0),

-- Q3: Centrer élément bloc
('a1000000-0000-0000-0000-000000000609', 'a1000000-0000-0000-0000-000000000503', 'text-align: center', 0),
('a1000000-0000-0000-0000-000000000610', 'a1000000-0000-0000-0000-000000000503', 'margin: 0 auto', 1),
('a1000000-0000-0000-0000-000000000611', 'a1000000-0000-0000-0000-000000000503', 'align: center', 0),
('a1000000-0000-0000-0000-000000000612', 'a1000000-0000-0000-0000-000000000503', 'position: center', 0);

-- ===================================================================
-- 9. Enroll the learner
-- ===================================================================
INSERT INTO course_enrollments (id, learner_id, course_id, active, enrolled_at)
VALUES (
    'a1000000-0000-0000-0000-000000000701',
    @learner_id,
    'a1000000-0000-0000-0000-000000000001',
    1,
    NOW()
);

SET FOREIGN_KEY_CHECKS = 1;

SELECT 'Test data inserted successfully!' AS message;
