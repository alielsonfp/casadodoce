-- 0017_pedidos_indices_conversa_telefone.sql
-- O fechamento pelo chatbot procura pedidos da conversa (carrinho já convertido)
-- e repetições recentes por conversa ou telefone. Sem índice, cada fechamento lia
-- a tabela de pedidos inteira (limite diário de leituras do D1).

CREATE INDEX IF NOT EXISTS idx_pedidos_conversation_id ON pedidos(conversation_id, data_hora);
CREATE INDEX IF NOT EXISTS idx_pedidos_telefone ON pedidos(telefone, data_hora);
