CREATE DATABASE projetoBD;
USE projetoBD;

CREATE TABLE utilizador (
utilizador_id INT NOT NULL AUTO_INCREMENT,
arroba VARCHAR(15) NOT NULL,
nome VARCHAR(35) NOT NULL,
datanasc DATE NOT NULL,
email VARCHAR(100) NOT NULL,
pass VARCHAR (100) NOT NULL,
is_admin BOOLEAN NOT NULL, #adicionei depois 
phone BIGINT NOT NULL,
bio VARCHAR(500),
avatar LONGBLOB,
unique (email),
unique (arroba),
PRIMARY KEY (utilizador_id)
);

CREATE TABLE utilizadorseguindo (
seguido_id INT NOT NULL,
seguidor_id INT NOT NULL,
PRIMARY KEY (seguidor_id, seguido_id),
FOREIGN KEY (seguidor_id) REFERENCES utilizador(utilizador_id),
FOREIGN KEY (seguido_id) REFERENCES utilizador(utilizador_id)
);

CREATE TABLE utilizadortweet (
tweet_id INT NOT NULL AUTO_INCREMENT,
utilizador_id INT NOT NULL,
conteudo VARCHAR(280) NOT NULL,
imagem BLOB, #adicionado depois
created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
PRIMARY KEY (tweet_id),
FOREIGN KEY (utilizador_id) REFERENCES utilizador(utilizador_id) ON DELETE CASCADE
);

CREATE TABLE utilizadorlikes (
utilizador_id INT NOT NULL,
tweet_id INT NOT NULL,
data_like DATETIME DEFAULT CURRENT_TIMESTAMP,
PRIMARY KEY (utilizador_id, tweet_id),
FOREIGN KEY (utilizador_id) REFERENCES utilizador(utilizador_id),
FOREIGN KEY (tweet_id) REFERENCES utilizadortweet(tweet_id)
);

CREATE TABLE utilizadorcomentario (
    comentario_id INT NOT NULL AUTO_INCREMENT,
    utilizador_id INT NOT NULL,
    tweet_id INT NOT NULL,
    conteudo VARCHAR(280) NOT NULL,
    created_at /*DATETIME*/ TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (comentario_id),
    FOREIGN KEY (utilizador_id) REFERENCES utilizador(utilizador_id) ON DELETE CASCADE,
	FOREIGN KEY (tweet_id) REFERENCES utilizadortweet(tweet_id) ON DELETE CASCADE
);

-- adicionei este campo após já ter criado a tabela, pois não me lembrei na hora
ALTER TABLE utilizador 
ADD COLUMN is_admin BOOLEAN NOT NULL AFTER pass; -- para nao ficar no fundo

-- adicionei este campo após já ter criado a tabela, pois não me lembrei na hora
ALTER TABLE utilizadortweet 
ADD COLUMN imagem BLOB AFTER conteudo; -- para nao ficar no fundo

-- preferi mudar e passar a guardar o url, portanto o campo imagem é agora varchar
ALTER TABLE utilizadortweet
MODIFY imagem VARCHAR(255);

-- adicionei depois de criar a tabela
ALTER TABLE utilizador ADD CONSTRAINT check_arroba CHECK (arroba LIKE '@%'); -- O arroba tem de começar por @
ALTER TABLE utilizador ADD CONSTRAINT check_phone CHECK (phone BETWEEN 900000000 AND 999999999);-- O telefone tem de ter 9 dígitos e começar por 9
ALTER TABLE utilizador ADD CONSTRAINT check_email CHECK (email LIKE '%@%.%'); -- O email tem de ter @ e .

-- adicionar novos utilizador
INSERT INTO utilizador 
(arroba, nome, datanasc, email, pass, is_admin, phone, bio, avatar)
VALUES
('@joao', 'João Nunes', '2002-10-31', 'joaonunes999999@gmail.com', 'password123', FALSE, 912345678, 'Olá X', NULL);

INSERT INTO utilizador 
(arroba, nome, datanasc, email, pass, is_admin, phone, bio, avatar)
VALUES
('@joaocorreia', 'João Correia', '2002-10-10', 'joaocorreia10@gmail.com', '12345', FALSE, 967218421, 'Já estou no X', NULL);

INSERT INTO utilizador 
(arroba, nome, datanasc, email, pass, is_admin, phone, bio, avatar)
VALUES
('@admin', 'Admin', '1999-12-31', 'admin@gmail.com', 'admin1', TRUE, 999999999, 'Olá!', NULL);

INSERT INTO utilizador 
(arroba, nome, datanasc, email, pass, is_admin, phone, bio, avatar)
VALUES 
('@maria', 'Maria Costa', '2001-03-15', 'maria@gmail.com', 'maria123', FALSE, 934567890, 'Gosto de tecnologia', NULL);

INSERT INTO utilizador 
(arroba, nome, datanasc, email, pass, is_admin, phone, bio, avatar)
VALUES 
('@tiago', 'Tiago Martins', '2000-08-22', 'tiago@gmail.com', 'tiago123', FALSE, 913456789, 'Programador', NULL);

-- tweet apenas com texto
INSERT INTO utilizadortweet (utilizador_id, conteudo)
VALUES (1, 'Este é o meu primeiro tweet');

INSERT INTO utilizadortweet (utilizador_id, conteudo)
VALUES (2, 'Olá X!');

INSERT INTO utilizadortweet (utilizador_id, conteudo)
VALUES (2, 'Este é o meu segundo tweet');

INSERT INTO utilizadortweet (utilizador_id, conteudo)
VALUES (3, 'Olá X!');

-- tweet com foto
INSERT INTO utilizadortweet (utilizador_id, conteudo, imagem)
VALUES (1, 'Vejam esta foto!', 'imagem/foto123.jpg');

INSERT INTO utilizadortweet (utilizador_id, conteudo, imagem)
VALUES (1, 'Que foto!', 'imagem/foto123.jpg');

-- seguir utilizadores
INSERT INTO utilizadorseguindo (seguido_id, seguidor_id)
VALUES (1, 5);

INSERT INTO utilizadorseguindo (seguido_id, seguidor_id)
VALUES (1, 2);

INSERT INTO utilizadorseguindo (seguido_id, seguidor_id)
VALUES (1, 4);

INSERT INTO utilizadorseguindo (seguido_id, seguidor_id)
VALUES (2, 5);

-- Joao dá like ao tweet com id 4
INSERT INTO utilizadorlikes (utilizador_id, tweet_id)
VALUES (1, 4);

-- Maria dá like ao tweet com id 1
INSERT INTO utilizadorlikes (utilizador_id, tweet_id)
VALUES (4, 1);

-- Listar todos os utilizadores
SELECT utilizador_id, nome, arroba, email, is_admin
FROM utilizador;

--  Ver o perfil de um utilizador
SELECT utilizador_id, arroba, nome, datanasc, email, phone, bio
FROM utilizador
WHERE arroba = '@joao';

-- ver total de likes num tweet
SELECT COUNT(*) AS total_likes
FROM utilizadorlikes
WHERE tweet_id = 4;

-- saber se um certo utilizador deu like no tweet
SELECT * FROM utilizadorlikes
WHERE utilizador_id = 1
AND tweet_id = 4;

-- listar utilizadores
SELECT utilizador_id, nome, arroba, email, is_admin
FROM utilizador;

-- ver um perfil
SELECT * FROM utilizador
WHERE utilizador_id = 1;

-- atualizar um perfil
UPDATE utilizador
SET nome = 'João Pedro',
    bio = 'Nova bio',
    phone = 934567890
WHERE utilizador_id = 1;

-- alterar avatar
UPDATE utilizador
SET avatar = '/photo/avatar.jpg'
WHERE utilizador_id = 1;

-- tornar admin
UPDATE utilizador
SET is_admin = TRUE
WHERE utilizador_id = 1;

-- listar tweets
SELECT * FROM utilizadortweet;

-- ver tweet específico
SELECT * FROM utilizadortweet
WHERE tweet_id = 10;

-- editar tweet
UPDATE utilizadortweet
SET conteudo = 'Tweet atualizado'
WHERE tweet_id = 3;

-- Atualizar o nome da Maria
UPDATE utilizador
SET nome = 'Maria Silva'
WHERE arroba = '@maria';

-- Atualizar o conteúdo de um tweet da Maria
UPDATE utilizadortweet
SET conteudo = 'Projeto em andamento.'
WHERE utilizador_id = (
    SELECT utilizador_id FROM utilizador WHERE arroba = '@maria'
);

-- Atualizar a bio do João
UPDATE utilizador
SET bio = 'Nova biografia do utilizador'
WHERE arroba = '@joao';

-- Atualizar o telefone da Maria
UPDATE utilizador
SET phone = 923456789
WHERE arroba = '@maria';

-- Tornar a Ana administradora
UPDATE utilizador
SET is_admin = TRUE
WHERE arroba = '@ana12';

-- Retirar permissões de administrador à Ana
UPDATE utilizador
SET is_admin = FALSE
WHERE arroba = '@ana12';

-- Apagar tweet
DELETE FROM utilizadortweet
WHERE tweet_id = 3;

-- Remover likes feitos pela Maria
DELETE FROM utilizadorlikes
WHERE utilizador_id = (
    SELECT utilizador_id FROM utilizador WHERE arroba = '@maria'
);

-- Remover likes feitos pelo Tiago
DELETE FROM utilizadorlikes
WHERE utilizador_id = (
    SELECT utilizador_id FROM utilizador WHERE arroba = '@tiago'
);

-- Remover seguimentos feitos pela Maria
DELETE FROM utilizadorseguindo
WHERE seguidor_id = (
    SELECT utilizador_id FROM utilizador WHERE arroba = '@maria'
);

-- Remover seguimentos feitos pelo Tiago
DELETE FROM utilizadorseguindo
WHERE seguidor_id = (
    SELECT utilizador_id FROM utilizador WHERE arroba = '@tiago'
);

-- Apagar tweets da Maria
DELETE FROM utilizadortweet
WHERE utilizador_id = (
    SELECT utilizador_id FROM utilizador WHERE arroba = '@maria'
);

-- Apagar tweets do Tiago
DELETE FROM utilizadortweet
WHERE utilizador_id = (
    SELECT utilizador_id FROM utilizador WHERE arroba = '@tiago'
);

-- Apagar o utilizador Maria
DELETE FROM utilizador
WHERE arroba = '@maria';

-- número de likes por tweet
SELECT T.tweet_id, T.conteudo, COUNT(L.tweet_id) AS likes
FROM utilizadortweet AS T
LEFT JOIN utilizadorlikes AS L ON T.tweet_id = L.tweet_id
GROUP BY T.tweet_id;

-- número de seguidores por utilizador
SELECT U.nome, COUNT(S.seguidor_id) AS seguidores
FROM utilizador AS U
LEFT JOIN utilizadorseguindo AS S ON U.utilizador_id = S.seguido_id
GROUP BY U.utilizador_id;

-- perfil com estatísticas
SELECT 
    U.nome,
    U.arroba,
    COUNT(DISTINCT S.seguidor_id) AS seguidores,
    COUNT(DISTINCT T.tweet_id) AS tweets
FROM utilizador AS U
LEFT JOIN utilizadorseguindo AS S ON U.utilizador_id = S.seguido_id
LEFT JOIN utilizadortweet AS T ON U.utilizador_id = T.utilizador_id
WHERE U.utilizador_id = 2
GROUP BY U.utilizador_id;