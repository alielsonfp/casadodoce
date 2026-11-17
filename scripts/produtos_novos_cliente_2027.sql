-- Produtos dos catálogos 2027 (Clientes) que não existiam no sistema. Canal Cliente; Revenda não muda.
-- Rodar DEPOIS de precos_cliente_catalogo_2027.sql.
-- Pode rodar de novo: produto que já existe (mesmo nome, canal e tamanho) é pulado.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/produtos_novos_cliente_2027.sql

-- Salgados, página 7: PÃO DE QUEIJO (mini) R$ 1,00 cada
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'PÃO DE QUEIJO (Mini pão de queijo)', '', '', 'Mini pão de queijo', '', 'R$ 1,00', 1, 'unidade', 'Mini Pizza', 'Salgados', 'Cliente', 0, 1, 'pao de queijo (mini pao de queijo)', 'mini pizza', 'mini pao de queijo', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'PÃO DE QUEIJO (Mini pão de queijo)' AND canal = 'Cliente' AND COALESCE(tamanho, '') = '');

-- Salgados, página 9: ASSADOS sabor Calabresa (só calabresa) R$ 12,50 cada
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'ASSADOS (Calabresa)', '', '', 'Calabresa', '', 'R$ 12,50', 12.5, 'unidade', 'Assados', 'Salgados', 'Cliente', 0, 1, 'assados (calabresa)', 'assados', 'calabresa', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'ASSADOS (Calabresa)' AND canal = 'Cliente' AND COALESCE(tamanho, '') = '');

-- Salgados, página 12: CUCA camarão com requeijão e creme de leite R$ 145,00 kg
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'CUCA (Camarão com requeijão e creme de leite)', '', 'Massa amanteigada crocante', 'Camarão com requeijão e creme de leite', 'Queijo ralado, flocos de batata', 'R$ 145,00', 145, 'kg', 'Cuca Salgada', 'Salgados', 'Cliente', 0, 1, 'cuca (camarao com requeijao e creme de leite)', 'cuca salgada', 'camarao com requeijao e creme de leite', 0, 'estimado', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'CUCA (Camarão com requeijão e creme de leite)' AND canal = 'Cliente' AND COALESCE(tamanho, '') = '');

-- Bolos, página 13: QUINDIM grande (50g) R$ 6,50 (o QUINDIM que já existe é o pequeno, R$ 3,00)
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'QUINDIM GRANDE (50g)', '', 'Grande', '', '', 'R$ 6,50', 6.5, 'unidade', 'Diversos', 'Bolos', 'Cliente', 0, 1, 'quindim grande (50g)', 'diversos', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'QUINDIM GRANDE (50g)' AND canal = 'Cliente' AND COALESCE(tamanho, '') = '');

-- Doces, página 14: BEIJINHO SEM LACTOSE tamanho G R$ 3,20 (P e M já existem)
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'BEIJINHO SEM LACTOSE', 'G', '', '', '', 'R$ 3,20', 3.2, 'unidade', 'DOCES SEM LACTOSE', 'Doces', 'Cliente', 0, 1, 'beijinho sem lactose', 'doces sem lactose', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'BEIJINHO SEM LACTOSE' AND canal = 'Cliente' AND COALESCE(tamanho, '') = 'G');

-- Doces, página 14: CASADINHO SEM LACTOSE tamanho G R$ 3,20 (P e M já existem)
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'CASADINHO SEM LACTOSE', 'G', '', '', '', 'R$ 3,20', 3.2, 'unidade', 'DOCES SEM LACTOSE', 'Doces', 'Cliente', 0, 1, 'casadinho sem lactose', 'doces sem lactose', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'CASADINHO SEM LACTOSE' AND canal = 'Cliente' AND COALESCE(tamanho, '') = 'G');

-- Doces, página 14: CAJU SEM LACTOSE tamanho G R$ 3,20 (P e M já existem)
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'CAJU SEM LACTOSE', 'G', '', '', '', 'R$ 3,20', 3.2, 'unidade', 'DOCES SEM LACTOSE', 'Doces', 'Cliente', 0, 1, 'caju sem lactose', 'doces sem lactose', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'CAJU SEM LACTOSE' AND canal = 'Cliente' AND COALESCE(tamanho, '') = 'G');

-- Doces, página 14: BRIGADEIRO SEM LACTOSE tamanho G R$ 3,20 (P e M já existem)
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'BRIGADEIRO SEM LACTOSE', 'G', '', '', '', 'R$ 3,20', 3.2, 'unidade', 'DOCES SEM LACTOSE', 'Doces', 'Cliente', 0, 1, 'brigadeiro sem lactose', 'doces sem lactose', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'BRIGADEIRO SEM LACTOSE' AND canal = 'Cliente' AND COALESCE(tamanho, '') = 'G');

-- Doces, página 14: NOZES SEM LACTOSE tamanho G R$ 3,20 (P e M já existem)
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'NOZES SEM LACTOSE', 'G', '', '', '', 'R$ 3,20', 3.2, 'unidade', 'DOCES SEM LACTOSE', 'Doces', 'Cliente', 0, 1, 'nozes sem lactose', 'doces sem lactose', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'NOZES SEM LACTOSE' AND canal = 'Cliente' AND COALESCE(tamanho, '') = 'G');

-- Doces, página 6: MAÇÃ DO AMOR R$ 10,00
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'MAÇÃ DO AMOR', '', '', '', '', 'R$ 10,00', 10, 'unidade', 'MINI MAÇÃ CARAMELIZADA', 'Doces', 'Cliente', 0, 1, 'maca do amor', 'mini maca caramelizada', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'MAÇÃ DO AMOR' AND canal = 'Cliente' AND COALESCE(tamanho, '') = '');

-- Doces, página 6: MORANGO DO AMOR R$ 10,00
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'MORANGO DO AMOR', '', '', '', '', 'R$ 10,00', 10, 'unidade', 'MINI MAÇÃ CARAMELIZADA', 'Doces', 'Cliente', 0, 1, 'morango do amor', 'mini maca caramelizada', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'MORANGO DO AMOR' AND canal = 'Cliente' AND COALESCE(tamanho, '') = '');

-- Linha Presente, página 31: Voucher Doce Café (café colonial) R$ 69,90
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'Voucher Doce Café (café colonial)', '', '', 'Voucher para o café colonial', '', 'R$ 69,90', 69.9, '', 'Voucher', 'Linha Presente', 'Cliente', 0, 1, 'voucher doce cafe (cafe colonial)', 'voucher', 'voucher para o cafe colonial', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'Voucher Doce Café (café colonial)' AND canal = 'Cliente' AND COALESCE(tamanho, '') = '');

-- Conferência: os 12 produtos novos
SELECT id, catalogo, classe, nome, tamanho, preco, unidade FROM produtos WHERE canal = 'Cliente' AND (nome IN ('PÃO DE QUEIJO (Mini pão de queijo)', 'ASSADOS (Calabresa)', 'CUCA (Camarão com requeijão e creme de leite)', 'QUINDIM GRANDE (50g)', 'MAÇÃ DO AMOR', 'MORANGO DO AMOR', 'Voucher Doce Café (café colonial)') OR (classe = 'DOCES SEM LACTOSE' AND tamanho = 'G')) ORDER BY catalogo, nome;
