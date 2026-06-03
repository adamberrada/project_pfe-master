-- =============================================================
-- Seed data: notification-service
-- IDs are auto-increment (IDENTITY) — do NOT specify ID
-- =============================================================

-- -----------------------------------------------------------
-- NOTIFICATIONS
-- -----------------------------------------------------------
INSERT INTO NOTIFICATIONS (RECIPIENT_ID, TITLE, MESSAGE, STATUS, TYPE, CREATED_AT)
VALUES
('a0000000-0000-0000-0000-000000000003', 'Cours publié',               'Le cours "React.js Moderne" a été publié avec succès.',                    'UNREAD', 'COURSE_PUBLISHED',      '2024-02-10T10:00:00Z'),
('a0000000-0000-0000-0000-000000000003', 'Inscription confirmée',      'Vous êtes inscrit au cours "React.js Moderne".',                           'UNREAD', 'ENROLLMENT_CONFIRMED',  '2024-02-15T10:00:00Z'),
('a0000000-0000-0000-0000-000000000003', 'Quiz disponible',            'Le quiz "Introduction à React" est maintenant disponible.',                'READ',   'INFO',                  '2024-02-16T10:00:00Z'),
('a0000000-0000-0000-0000-000000000003', 'Félicitations !',            'Vous avez réussi le quiz "Introduction à React" avec un score de 30/40.',  'READ',   'SUCCESS',               '2024-02-18T10:00:00Z'),
('a0000000-0000-0000-0000-000000000003', 'Nouvelle recommandation',    'Consultez la leçon "Votre premier composant" pour renforcer vos acquis.',  'UNREAD', 'NEW_RECOMMENDATION',    '2024-02-19T10:00:00Z'),
('a0000000-0000-0000-0000-000000000003', 'Rappel',                     'Vous avez des leçons en attente dans "React.js Moderne".',                 'UNREAD', 'REMINDER',              '2024-03-01T10:00:00Z'),
('a0000000-0000-0000-0000-000000000003', 'Cours publié',               'Le cours "Python pour la Data Science" est disponible.',                    'UNREAD', 'COURSE_PUBLISHED',      '2024-03-10T10:00:00Z');

-- -----------------------------------------------------------
-- NOTIFICATION_SETTINGS
-- -----------------------------------------------------------
INSERT INTO NOTIFICATION_SETTINGS (USER_ID, ENABLE_EMAIL, ENABLE_IN_APP, CHANNEL_TYPE, UPDATED_AT)
VALUES
('a0000000-0000-0000-0000-000000000001', TRUE,  TRUE,  'SYSTEM',   '2024-01-01T00:00:00Z'),
('a0000000-0000-0000-0000-000000000002', TRUE,  TRUE,  'ACADEMIC', '2024-01-15T00:00:00Z'),
('a0000000-0000-0000-0000-000000000003', TRUE,  TRUE,  'ACADEMIC', '2024-02-01T00:00:00Z');

-- -----------------------------------------------------------
-- ADMIN_BROADCASTS
-- -----------------------------------------------------------
INSERT INTO ADMIN_BROADCASTS (TITLE, MESSAGE, TYPE, AUDIENCE, CREATED_AT)
VALUES
('Bienvenue sur E-Learning', 'Nous sommes ravis de vous accueillir sur notre plateforme. Explorez nos cours et commencez à apprendre dès aujourd''hui !', 'INFO', 'ALL',     '2024-01-01T00:00:00Z'),
('Mise à jour de la plateforme', 'De nouvelles fonctionnalités sont disponibles. Découvrez les dernières améliorations.', 'INFO', 'ALL',     '2024-03-01T00:00:00Z'),
('Nouveaux cours disponibles', 'Plusieurs cours viennent d''être publiés dans la catégorie Data Science.', 'SUCCESS', 'LEARNER', '2024-03-10T00:00:00Z'),
('Maintenance programmée', 'La plateforme sera en maintenance le samedi de 2h à 4h.', 'WARNING', 'ALL', '2024-06-01T00:00:00Z');
