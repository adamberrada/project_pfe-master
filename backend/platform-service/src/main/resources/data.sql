-- =============================================================
-- Seed data: platform-service
-- IDs are auto-increment (IDENTITY) — do NOT specify ID
-- =============================================================

-- -----------------------------------------------------------
-- PLATFORM_CONFIGURATIONS (singleton)
-- -----------------------------------------------------------
INSERT INTO PLATFORM_CONFIGURATIONS (SINGLETON_KEY, SITE_NAME, SUPPORT_EMAIL, MAINTENANCE_MODE, MAX_UPLOAD_SIZE_IN_MB)
VALUES ('GLOBAL', 'E-Learning Platform', 'support@elearning.com', FALSE, 50);

-- Allowed languages
INSERT INTO PLATFORM_ALLOWED_LANGUAGES (CONFIGURATION_ID, LANGUAGE_CODE)
VALUES (1, 'fr'), (1, 'en'), (1, 'ar');

-- -----------------------------------------------------------
-- LEGAL_CONTENTS
-- -----------------------------------------------------------
INSERT INTO LEGAL_CONTENTS (CONTENT_TYPE, HTML_CONTENT, CONTENT_VERSION, IS_ACTIVE, UPDATED_AT)
VALUES
('PRIVACY_POLICY',
 '<h1>Politique de confidentialité</h1><p>Nous accordons une grande importance à la protection de vos données personnelles. Cette politique explique comment nous collectons, utilisons et protégeons vos informations.</p><h2>Données collectées</h2><p>Nous collectons les informations nécessaires à la création de votre compte et au bon fonctionnement de la plateforme : nom, email, et informations de profil.</p><h2>Utilisation des données</h2><p>Vos données sont utilisées pour personnaliser votre expérience d''apprentissage et vous envoyer des notifications pertinentes.</p>',
 1, TRUE, '2024-01-01T00:00:00'),
('TERMS_OF_SERVICE',
 '<h1>Conditions générales d''utilisation</h1><p>En utilisant notre plateforme, vous acceptez les présentes conditions générales.</p><h2>Compte utilisateur</h2><p>Vous êtes responsable de la confidentialité de votre compte et de vos mots de passe.</p><h2>Cours et contenu</h2><p>Les cours sont fournis à titre éducatif. La revente ou redistribution du contenu est interdite.</p>',
 1, TRUE, '2024-01-01T00:00:00'),
('ABOUT_US',
 '<h1>À propos de nous</h1><p>E-Learning Platform est une plateforme d''apprentissage en ligne dédiée à la formation aux métiers du numérique.</p><p>Notre mission est de rendre l''éducation accessible à tous, partout et à tout moment.</p><p>Fondée en 2024, notre plateforme propose des cours dans les domaines du développement web, de la data science, du design et du business.</p>',
 1, TRUE, '2024-01-01T00:00:00');

-- -----------------------------------------------------------
-- FAQS
-- -----------------------------------------------------------
INSERT INTO FAQS (QUESTION, ANSWER, CATEGORY, DISPLAY_ORDER, IS_PUBLISHED, CREATED_AT, UPDATED_AT)
VALUES
('Comment créer un compte ?',                  'Cliquez sur le bouton "S''inscrire" en haut à droite, remplissez le formulaire avec vos informations et validez votre email.',           'GENERAL',  1, TRUE, '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('Comment s''inscrire à un cours ?',            'Une fois connecté, parcourez le catalogue, cliquez sur le cours de votre choix puis sur "S''inscrire".',                                         'ACADEMIC',  2, TRUE, '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('Comment suivre ma progression ?',             'Votre tableau de bord affiche votre progression détaillée : leçons complétées, quiz réussis et temps passé.',                                'ACADEMIC',  3, TRUE, '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('Comment contacter le support ?',              'Utilisez le formulaire de contact ou envoyez un email à support@elearning.com. Nous répondons sous 24h.',                                         'TECHNICAL', 4, TRUE, '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('Quels sont les moyens de paiement acceptés ?','Nous acceptons les cartes bancaires (Visa, Mastercard) et PayPal. Le paiement est sécurisé.',                                                    'BILLING',   5, TRUE, '2024-01-01T00:00:00', '2024-01-01T00:00:00'),
('Puis-je obtenir un remboursement ?',          'Vous disposez d''un délai de 14 jours pour demander un remboursement si le cours ne vous convient pas.',                                          'BILLING',   6, TRUE, '2024-01-01T00:00:00', '2024-01-01T00:00:00');

-- -----------------------------------------------------------
-- CONTACT_MESSAGES
-- -----------------------------------------------------------
INSERT INTO CONTACT_MESSAGES (SENDER_NAME, SENDER_EMAIL, SUBJECT, MESSAGE, STATUS, ADMIN_NOTES, CREATED_AT, RESOLVED_AT)
VALUES
('Alice Bernard',  'alice@email.com',  'Question sur un cours',         'Bonjour, je souhaiterais savoir si le cours React.js est accessible aux débutants complets ?',                'RESOLVED',    'Répondu : oui, le cours commence par les bases.',         '2024-02-01T10:00:00', '2024-02-02T10:00:00'),
('Paul Dubois',    'paul@email.com',   'Problème technique',            'Je n''arrive pas à lire les vidéos du cours Spring Boot. Elles restent bloquées en chargement.',              'IN_PROGRESS', 'Vérifier le CDN des vidéos.',                            '2024-03-15T14:00:00', NULL),
('Sophie Leroy',   'sophie@email.com', 'Suggestion d''amélioration',    'Serait-il possible d''ajouter un mode sombre pour l''interface ? Merci !',                                   'PENDING',     NULL,                                                                 '2024-04-10T09:00:00', NULL),
('Thomas Petit',   'thomas@email.com', 'Demande de partenariat',        'Notre entreprise souhaite proposer vos cours à nos employés. Comment pouvons-nous établir un partenariat ?', 'PENDING',     NULL,                                                                 '2024-05-01T08:00:00', NULL),
('Julie Moreau',   'julie@email.com',  'Problème de connexion',         'Je n''arrive plus à me connecter à mon compte après avoir changé mon mot de passe.',                         'RESOLVED',    'Mot de passe réinitialisé.',                             '2024-05-10T11:00:00', '2024-05-10T15:00:00');
