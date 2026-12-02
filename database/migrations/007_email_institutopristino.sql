-- Migração 007: e-mail institucional nome@institutopristino.org.br e conta
-- de exemplo "operator".
--
-- O correio institucional passa de @pristino.org.br para
-- @institutopristino.org.br (RN41). Os e-mails já gravados das contas e dos
-- colaboradores mudam só no domínio; o nome antes do @ continua o mesmo.
-- Os fornecedores não mudam: usam o e-mail da própria empresa.
--
-- A conta de exemplo do perfil Operador (só existe nos bancos montados com
-- dados de exemplo) passa a se chamar "operator", com o mesmo histórico,
-- senha e solicitações. Onde ela não existe, nada muda. Nada é apagado.

UPDATE usuario
   SET email = CONCAT(SUBSTRING_INDEX(email, '@', 1), '@institutopristino.org.br')
 WHERE email LIKE '%@pristino.org.br';

UPDATE colaborador
   SET email = CONCAT(SUBSTRING_INDEX(email, '@', 1), '@institutopristino.org.br')
 WHERE email LIKE '%@pristino.org.br';

UPDATE usuario
   SET login = 'operator'
 WHERE login = 'operador'
   AND NOT EXISTS (SELECT 1 FROM (SELECT login FROM usuario WHERE login = 'operator') AS ja_existe);
