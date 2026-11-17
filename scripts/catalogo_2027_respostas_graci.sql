-- Respostas da Graci (12/11) às dúvidas dos catálogos 2027. Só canal Cliente.
-- 1. Assado "Carne creme cheddar" é o mesmo "Assado Especial Carne e cheddar": vira assado normal, R$ 12,50.
-- 2. Pão de mel é 75g (não 60g nem 80g). Preço continua R$ 7,50.
-- 3. O que estava no sistema e não está nos catálogos 2027 saiu de linha: desativado (ativo = 0).
--    Não apaga nada: para voltar, é só pôr ativo = 1.
-- 4. Embalagens e cestas de vime/gramado: sem preço, depende do estoque. Viram "Consulte" (sob consulta):
--    o bot não passa valor e encaminha para a equipe confirmar disponibilidade.
-- Ficam como estão: Saltenhas (preço pedido à parte).
-- Pode rodar de novo.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/catalogo_2027_respostas_graci.sql

-- 1. Assado de carne com creme cheddar
UPDATE produtos SET nome = 'ASSADOS (Carne e creme cheddar)', recheio = 'Carne e creme cheddar',
  nome_normalizado = 'assados (carne e creme cheddar)', recheio_normalizado = 'carne e creme cheddar',
  preco = 'R$ 12,50', preco_numerico = 12.5, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime')
WHERE id = 299 AND canal = 'Cliente' AND nome IN ('ASSADOS ESPECIAIS (Carne e cheddar)', 'ASSADOS (Carne e creme cheddar)');

-- 2. Pão de mel 75g (o da Linha Presente e o de Natal)
UPDATE produtos SET nome = 'PÃO DE MEL (75g)', nome_normalizado = 'pao de mel (75g)', atualizado_em = datetime('now', 'localtime')
WHERE id = 392 AND canal = 'Cliente' AND nome = 'PÃO DE MEL (80g)';
UPDATE produtos SET nome = 'PÃO DE MEL DE NATAL (75g)', nome_normalizado = 'pao de mel de natal (75g)', atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND nome = 'PÃO DE MEL DE NATAL (80g)';

-- 3. Saíram de linha
-- Bolos
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 149 AND nome = 'BOLO DE TAPIOCA';
-- Tortas
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 212 AND nome = 'TORTA CHEESECAKE DE MORANGO';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 224 AND nome = 'TORTA PISTACHE';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 226 AND nome = 'TORTA PISTACHE COM MORANGO';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 225 AND nome = 'TORTA RED VELVET';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 197 AND nome = 'TORTA MAGNIFICA';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 235 AND nome = 'TORTA MANU SEM LACTOSE SEM FARINHA DE TRIGO';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 250 AND nome = 'KIT BENTO CAKE';
-- Doces: paçoca (simples, camuflada e sem lactose), copinho de colher rosado, infantis
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id IN (22, 23, 24) AND nome = 'PAÇOCA';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id IN (60, 61) AND nome = 'PAÇOCA (CAMUFLADA)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id IN (127, 128) AND nome = 'PAÇOCA SEM LACTOSE';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 75 AND nome = 'ROSADO' AND classe = 'COPINHOS DE COLHER';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 97 AND nome = 'CARROS';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 94 AND nome = 'MICKEY';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 95 AND nome = 'MINNIE';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 92 AND nome = 'SAPINHO';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND nome = 'UNICÓRNIO' AND classe = 'DOCES INFANTIS';
-- Salgados: quiche de brócolis e de palmito por unidade, trouxinha filé e limão, camarão, quiche gorgonzola kg
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 285 AND nome = 'QUICHES (Brócolis)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 290 AND nome = 'QUICHES (Palmito)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 301 AND nome = 'TROUXINHA (Filé e limão)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 283 AND nome = 'EMPADAS (Camarão)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 292 AND nome = 'QUICHES (Camarão)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 300 AND nome = 'ASSADOS ESPECIAIS (Camarão e creme de queijo)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 317 AND nome = 'EMPADÃO (Camarão)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 325 AND nome = 'QUICHE (Camarão)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 324 AND nome = 'QUICHE (Gorgonzola e Damascos)';
-- Linha Presente
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 411 AND nome = 'MACARRONS';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 406 AND nome = 'MINI TRUFAS MIMO';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 390 AND nome = 'BOMBOM DE CORAÇÃO';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 437 AND nome = 'LATA COM BOMBONS';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 425 AND nome = 'POTE DE BOLACHA DECORADA (350g)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 427 AND nome = 'BOLACHA SEM DECORAÇÃO (200g)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 429 AND nome = 'BOLACHA AMÊNDOAS E MEL (100g)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 433 AND nome = 'COOKIES DA CASA (100g)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND id = 451 AND nome = 'Voucher - R$55,00';

-- 4. Embalagens sem preço (Caixa Doce Lembrança, Kit Festa, Premium Caramelo, com Visor, Quadrada, cestas Vime Redonda e Gramado)
UPDATE produtos SET preco = 'Consulte', preco_numerico = 0, sob_consulta = 1, preco_tipo = 'sob_consulta', atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND id BETWEEN 438 AND 446 AND classe = 'Monte Seu Presente' AND nome LIKE 'Embalagem - %';

-- Conferência 1: assado e pães de mel (ativos, com o nome novo)
SELECT id, nome, preco, ativo FROM produtos WHERE canal = 'Cliente' AND (id IN (299, 392) OR nome LIKE 'PÃO DE MEL DE NATAL%');
-- Conferência 2: os desativados (devem ser 39 linhas, todas com ativo = 0)
SELECT COUNT(*) AS desativados FROM produtos WHERE canal = 'Cliente' AND ativo = 0 AND date(atualizado_em) = date('now', 'localtime');
-- Conferência 3: nenhuma embalagem com preço (deve voltar vazio)
SELECT id, nome, preco FROM produtos WHERE canal = 'Cliente' AND ativo = 1 AND classe = 'Monte Seu Presente' AND nome LIKE 'Embalagem%' AND preco_numerico > 0;
