-- Bem casado (nozes ou doce de leite): Revenda 4,15 e Cliente 4,90, confirmado pela Graciele em 04/11/2026.
-- Estava como "NOZES OU DOCE DE LEITE" na linha DOCES GOURMET (preço do gourmet). Passa a se chamar BEM CASADO,
-- na linha BEM CASADO, para a busca por "bem casado" achar o doce e não só o rocambole.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/bem_casado.sql

UPDATE produtos SET nome = 'BEM CASADO (NOZES OU DOCE DE LEITE)', nome_normalizado = 'bem casado (nozes ou doce de leite)',
  classe = 'BEM CASADO', classe_normalizada = 'bem casado',
  preco = 'R$ 4,15', preco_numerico = 4.15, atualizado_em = datetime('now', 'localtime')
WHERE id = 655 AND canal = 'Revenda' AND nome = 'NOZES OU DOCE DE LEITE';

UPDATE produtos SET nome = 'BEM CASADO (NOZES OU DOCE DE LEITE)', nome_normalizado = 'bem casado (nozes ou doce de leite)',
  classe = 'BEM CASADO', classe_normalizada = 'bem casado',
  preco = 'R$ 4,90', preco_numerico = 4.9, atualizado_em = datetime('now', 'localtime')
WHERE id = 126 AND canal = 'Cliente' AND nome = 'NOZES OU DOCE DE LEITE';
