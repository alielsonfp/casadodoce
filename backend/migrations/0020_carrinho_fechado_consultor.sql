-- 0020_carrinho_fechado_consultor.sql
-- Flag para carrinhos fechados automaticamente pelo webhook da etapa do consultor (Chatvolt).
-- Quando fechado_pelo_consultor = 1, consultar-carrinho e fechar-carrinho retornam a mensagem
-- informando que o consultor já finalizou o pedido (espelho enviado em PDF na conversa).
-- Ao adicionar novos produtos, um novo carrinho é iniciado e a flag é resetada para 0.

ALTER TABLE carrinhos ADD COLUMN fechado_pelo_consultor INTEGER NOT NULL DEFAULT 0;
