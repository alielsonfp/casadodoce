-- Produtos que a importação do PDF partiu em vários cadastros (o sabor quebrava de
-- linha no PDF). Junta cada um no primeiro cadastro e desativa os pedaços.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/correcao_produtos_partidos.sql

-- MINI CROSSANT (Cliente 274/275, Revenda 701/702)
UPDATE produtos SET nome = 'MINI CROSSANT (Creme de tomate seco, queijo e peito de peru)',
  nome_normalizado = 'mini crossant (creme de tomate seco, queijo e peito de peru)',
  recheio = 'Creme de tomate seco, queijo e peito de peru',
  recheio_normalizado = 'creme de tomate seco, queijo e peito de peru'
WHERE id IN (274, 701);
UPDATE produtos SET ativo = 0 WHERE id IN (275, 702);

-- MINI HAMBÚRGUER (Cliente 271/272, Revenda 698/699)
UPDATE produtos SET nome = 'MINI HAMBÚRGUER (Carne, alface, creme de tomate seco e queijo)',
  nome_normalizado = 'mini hamburguer (carne, alface, creme de tomate seco e queijo)',
  recheio = 'Carne, alface, creme de tomate seco e queijo',
  recheio_normalizado = 'carne, alface, creme de tomate seco e queijo'
WHERE id IN (271, 698);
UPDATE produtos SET ativo = 0 WHERE id IN (272, 699);

-- CUCA da Revenda (755 a 760 eram as linhas da descrição no PDF)
UPDATE produtos SET nome = 'CUCA (Camarão com requeijão e creme de leite)',
  nome_normalizado = 'cuca (camarao com requeijao e creme de leite)',
  recheio = 'Camarão com requeijão e creme de leite',
  recheio_normalizado = 'camarao com requeijao e creme de leite',
  massa = 'Massa amanteigada crocante',
  cobertura = 'Queijo ralado, flocos de batata'
WHERE id = 757;
UPDATE produtos SET ativo = 0 WHERE id IN (755, 756, 758, 759, 760);
