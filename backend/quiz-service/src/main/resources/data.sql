-- =============================================================
-- Seed data: quiz-service
-- =============================================================

-- -----------------------------------------------------------
-- QUIZZES
-- -----------------------------------------------------------
INSERT INTO QUIZZES (ID, COURSE_ID, CHAPTER_ID, TITLE, DESCRIPTION, TIME_LIMIT_IN_MINUTES, PASSING_SCORE, STATUS, CREATED_BY, CREATED_AT, UPDATED_AT)
VALUES
(
  'quiz-0000-0000-0000-000000000001',
  'course-0000-0000-0000-000000000001',
  'ch-0000-0000-0000-000000000001',
  'Quiz : Introduction à React',
  'Testez vos connaissances sur les fondamentaux de React.js',
  15,
  25,
  'PUBLISHED',
  'a0000000-0000-0000-0000-000000000002',
  '2024-02-05T00:00:00',
  '2024-02-05T00:00:00'
),
(
  'quiz-0000-0000-0000-000000000002',
  'course-0000-0000-0000-000000000001',
  'ch-0000-0000-0000-000000000002',
  'Quiz : Composants et Props',
  'Évaluez votre compréhension des composants et des props',
  20,
  27,
  'PUBLISHED',
  'a0000000-0000-0000-0000-000000000002',
  '2024-02-10T00:00:00',
  '2024-02-10T00:00:00'
),
(
  'quiz-0000-0000-0000-000000000003',
  'course-0000-0000-0000-000000000003',
  'ch-0000-0000-0000-000000000007',
  'Quiz : Python Basics',
  'Testez vos bases en Python',
  10,
  18,
  'PUBLISHED',
  'a0000000-0000-0000-0000-000000000002',
  '2024-03-15T00:00:00',
  '2024-03-15T00:00:00'
);

-- -----------------------------------------------------------
-- QUESTIONS (Quiz 1 - React Intro - 4 questions)
-- -----------------------------------------------------------
INSERT INTO QUESTIONS (ID, QUIZ_ID, TEXT, POINTS, ORDER_INDEX)
VALUES
('qst-0000-0000-0000-000000000001', 'quiz-0000-0000-0000-000000000001', 'Qu''est-ce que React.js ?',                                             10, 1),
('qst-0000-0000-0000-000000000002', 'quiz-0000-0000-0000-000000000001', 'Quel est le langage utilisé par React ?',                                10, 2),
('qst-0000-0000-0000-000000000003', 'quiz-0000-0000-0000-000000000001', 'Quelle commande crée un nouveau projet React avec Create React App ?',    10, 3),
('qst-0000-0000-0000-000000000004', 'quiz-0000-0000-0000-000000000001', 'Qu''est-ce que le Virtual DOM dans React ?',                               10, 4);

-- Questions (Quiz 2 - Composants & Props - 3 questions)
INSERT INTO QUESTIONS (ID, QUIZ_ID, TEXT, POINTS, ORDER_INDEX)
VALUES
('qst-0000-0000-0000-000000000005', 'quiz-0000-0000-0000-000000000002', 'Comment passe-t-on des données à un composant React ?',                   15, 1),
('qst-0000-0000-0000-000000000006', 'quiz-0000-0000-0000-000000000002', 'Que contient la variable spéciale "children" ?',                          15, 2),
('qst-0000-0000-0000-000000000007', 'quiz-0000-0000-0000-000000000002', 'Quel hook est utilisé pour gérer l''état local dans un composant ?',       15, 3);

-- Questions (Quiz 3 - Python - 3 questions)
INSERT INTO QUESTIONS (ID, QUIZ_ID, TEXT, POINTS, ORDER_INDEX)
VALUES
('qst-0000-0000-0000-000000000008', 'quiz-0000-0000-0000-000000000003', 'Quel mot-clé définit une fonction en Python ?',                           10, 1),
('qst-0000-0000-0000-000000000009', 'quiz-0000-0000-0000-000000000003', 'Quelle structure de données est immutable en Python ?',                   10, 2),
('qst-0000-0000-0000-000000000010', 'quiz-0000-0000-0000-000000000003', 'Quelle bibliothèque est utilisée pour la manipulation de données ?',      10, 3);

-- -----------------------------------------------------------
-- ANSWER_OPTIONS
-- -----------------------------------------------------------
-- Q1: Qu'est-ce que React ?
INSERT INTO ANSWER_OPTIONS (ID, QUESTION_ID, TEXT, CORRECT)
VALUES
('opt-0000-0000-0000-000000000001', 'qst-0000-0000-0000-000000000001', 'Un framework backend',       FALSE),
('opt-0000-0000-0000-000000000002', 'qst-0000-0000-0000-000000000001', 'Une bibliothèque JavaScript pour construire des UI', TRUE),
('opt-0000-0000-0000-000000000003', 'qst-0000-0000-0000-000000000001', 'Un langage de programmation', FALSE),
('opt-0000-0000-0000-000000000004', 'qst-0000-0000-0000-000000000001', 'Un système de gestion de base de données', FALSE);

-- Q2: Langage de React
INSERT INTO ANSWER_OPTIONS (ID, QUESTION_ID, TEXT, CORRECT)
VALUES
('opt-0000-0000-0000-000000000005', 'qst-0000-0000-0000-000000000002', 'Python',  FALSE),
('opt-0000-0000-0000-000000000006', 'qst-0000-0000-0000-000000000002', 'Java',    FALSE),
('opt-0000-0000-0000-000000000007', 'qst-0000-0000-0000-000000000002', 'JavaScript', TRUE),
('opt-0000-0000-0000-000000000008', 'qst-0000-0000-0000-000000000002', 'C#',      FALSE);

-- Q3: create-react-app
INSERT INTO ANSWER_OPTIONS (ID, QUESTION_ID, TEXT, CORRECT)
VALUES
('opt-0000-0000-0000-000000000009', 'qst-0000-0000-0000-000000000003', 'npm start react-app',   FALSE),
('opt-0000-0000-0000-000000000010', 'qst-0000-0000-0000-000000000003', 'npx create-react-app my-app', TRUE),
('opt-0000-0000-0000-000000000011', 'qst-0000-0000-0000-000000000003', 'npm init react',        FALSE),
('opt-0000-0000-0000-000000000012', 'qst-0000-0000-0000-000000000003', 'node create-react-app', FALSE);

-- Q4: Virtual DOM
INSERT INTO ANSWER_OPTIONS (ID, QUESTION_ID, TEXT, CORRECT)
VALUES
('opt-0000-0000-0000-000000000013', 'qst-0000-0000-0000-000000000004', 'Une copie du DOM réel mise à jour efficacement', TRUE),
('opt-0000-0000-0000-000000000014', 'qst-0000-0000-0000-000000000004', 'Le DOM du navigateur', FALSE),
('opt-0000-0000-0000-000000000015', 'qst-0000-0000-0000-000000000004', 'Un outil de debugging', FALSE),
('opt-0000-0000-0000-000000000016', 'qst-0000-0000-0000-000000000004', 'Une bibliothèque séparée de React', FALSE);

-- Q5: Passer des données
INSERT INTO ANSWER_OPTIONS (ID, QUESTION_ID, TEXT, CORRECT)
VALUES
('opt-0000-0000-0000-000000000017', 'qst-0000-0000-0000-000000000005', 'Via les props',  TRUE),
('opt-0000-0000-0000-000000000018', 'qst-0000-0000-0000-000000000005', 'Via les classes', FALSE),
('opt-0000-0000-0000-000000000019', 'qst-0000-0000-0000-000000000005', 'Via les imports', FALSE),
('opt-0000-0000-0000-000000000020', 'qst-0000-0000-0000-000000000005', 'Via localStorage', FALSE);

-- Q6: children
INSERT INTO ANSWER_OPTIONS (ID, QUESTION_ID, TEXT, CORRECT)
VALUES
('opt-0000-0000-0000-000000000021', 'qst-0000-0000-0000-000000000006', 'Les props passées à un composant',          FALSE),
('opt-0000-0000-0000-000000000022', 'qst-0000-0000-0000-000000000006', 'Le contenu entre les balises du composant', TRUE),
('opt-0000-0000-0000-000000000023', 'qst-0000-0000-0000-000000000006', 'Les enfants du composant dans l''arbre DOM', FALSE),
('opt-0000-0000-0000-000000000024', 'qst-0000-0000-0000-000000000006', 'Les méthodes du composant',                 FALSE);

-- Q7: useState
INSERT INTO ANSWER_OPTIONS (ID, QUESTION_ID, TEXT, CORRECT)
VALUES
('opt-0000-0000-0000-000000000025', 'qst-0000-0000-0000-000000000007', 'useEffect',    FALSE),
('opt-0000-0000-0000-000000000026', 'qst-0000-0000-0000-000000000007', 'useContext',   FALSE),
('opt-0000-0000-0000-000000000027', 'qst-0000-0000-0000-000000000007', 'useState',     TRUE),
('opt-0000-0000-0000-000000000028', 'qst-0000-0000-0000-000000000007', 'useReducer',  FALSE);

-- Q8: def
INSERT INTO ANSWER_OPTIONS (ID, QUESTION_ID, TEXT, CORRECT)
VALUES
('opt-0000-0000-0000-000000000029', 'qst-0000-0000-0000-000000000008', 'function', FALSE),
('opt-0000-0000-0000-000000000030', 'qst-0000-0000-0000-000000000008', 'def',      TRUE),
('opt-0000-0000-0000-000000000031', 'qst-0000-0000-0000-000000000008', 'func',     FALSE),
('opt-0000-0000-0000-000000000032', 'qst-0000-0000-0000-000000000008', 'define',   FALSE);

-- Q9: immutable
INSERT INTO ANSWER_OPTIONS (ID, QUESTION_ID, TEXT, CORRECT)
VALUES
('opt-0000-0000-0000-000000000033', 'qst-0000-0000-0000-000000000009', 'List',  FALSE),
('opt-0000-0000-0000-000000000034', 'qst-0000-0000-0000-000000000009', 'Dict',  FALSE),
('opt-0000-0000-0000-000000000035', 'qst-0000-0000-0000-000000000009', 'Tuple', TRUE),
('opt-0000-0000-0000-000000000036', 'qst-0000-0000-0000-000000000009', 'Set',   FALSE);

-- Q10: Pandas
INSERT INTO ANSWER_OPTIONS (ID, QUESTION_ID, TEXT, CORRECT)
VALUES
('opt-0000-0000-0000-000000000037', 'qst-0000-0000-0000-000000000010', 'NumPy',   FALSE),
('opt-0000-0000-0000-000000000038', 'qst-0000-0000-0000-000000000010', 'Pandas',  TRUE),
('opt-0000-0000-0000-000000000039', 'qst-0000-0000-0000-000000000010', 'Matplotlib', FALSE),
('opt-0000-0000-0000-000000000040', 'qst-0000-0000-0000-000000000010', 'Scikit-learn', FALSE);

-- -----------------------------------------------------------
-- QUIZ_SUBMISSIONS
-- -----------------------------------------------------------
INSERT INTO QUIZ_SUBMISSIONS (ID, QUIZ_ID, LEARNER_ID, SCORE_OBTAINED, MAX_SCORE, PASSED, SUBMITTED_AT)
VALUES
('sub-0000-0000-0000-000000000001', 'quiz-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 30, 40, TRUE,  '2024-02-18T00:00:00'),
('sub-0000-0000-0000-000000000002', 'quiz-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000003', 20, 30, TRUE,  '2024-03-25T00:00:00');

-- -----------------------------------------------------------
-- SUBMISSION_ANSWERS (Submission 1 - Quiz 1)
-- Q1 correct (opt-2), Q2 correct (opt-7), Q3 correct (opt-10), Q4 wrong (opt-14)
-- -----------------------------------------------------------
INSERT INTO SUBMISSION_ANSWERS (ID, SUBMISSION_ID, QUESTION_ID, SELECTED_OPTION_ID, CORRECT, POINTS_AWARDED)
VALUES
('sa-000000-0000-0000-000000000001', 'sub-0000-0000-0000-000000000001', 'qst-0000-0000-0000-000000000001', 'opt-0000-0000-0000-000000000002', TRUE,  10),
('sa-000000-0000-0000-000000000002', 'sub-0000-0000-0000-000000000001', 'qst-0000-0000-0000-000000000002', 'opt-0000-0000-0000-000000000007', TRUE,  10),
('sa-000000-0000-0000-000000000003', 'sub-0000-0000-0000-000000000001', 'qst-0000-0000-0000-000000000003', 'opt-0000-0000-0000-000000000010', TRUE,  10),
('sa-000000-0000-0000-000000000004', 'sub-0000-0000-0000-000000000001', 'qst-0000-0000-0000-000000000004', 'opt-0000-0000-0000-000000000014', FALSE, 0);

-- -----------------------------------------------------------
-- LEARNER_SCORES
-- -----------------------------------------------------------
INSERT INTO LEARNER_SCORES (ID, LEARNER_ID, QUIZ_ID, BEST_SCORE, ATTEMPTS, PASSED, LAST_SUBMITTED_AT)
VALUES
('ls-0000000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'quiz-0000-0000-0000-000000000001', 30, 1, TRUE, '2024-02-18T00:00:00'),
('ls-0000000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 'quiz-0000-0000-0000-000000000003', 20, 1, TRUE, '2024-03-25T00:00:00');

-- -----------------------------------------------------------
-- AI_RECOMMENDATIONS
-- -----------------------------------------------------------
INSERT INTO AI_RECOMMENDATIONS (ID, LEARNER_ID, QUIZ_ID, DETECTED_DIFFICULTIES)
VALUES
('ai-0000000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000003', 'quiz-0000-0000-0000-000000000001', 'Virtual DOM, algorithmes de réconciliation');
INSERT INTO AI_RECOMMENDED_LESSONS (RECOMMENDATION_ID, RECOMMENDED_LESSON)
VALUES
('ai-0000000-0000-0000-000000000001', 'les-0000-0000-0000-000000000003');
