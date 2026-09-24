-- 0005_cliente_campos_e_periodo_entrega.sql
-- Adiciona suporte a campos detalhados de cadastro (PF/PJ, CEP, Endereço completo) e horários de entrega

ALTER TABLE clientes ADD COLUMN tipo_pessoa TEXT;
ALTER TABLE clientes ADD COLUMN razao_social TEXT;
ALTER TABLE clientes ADD COLUMN nome_fantasia TEXT;
ALTER TABLE clientes ADD COLUMN documento TEXT;
ALTER TABLE clientes ADD COLUMN cpf TEXT;
ALTER TABLE clientes ADD COLUMN cnpj TEXT;
ALTER TABLE clientes ADD COLUMN data_nascimento TEXT;
ALTER TABLE clientes ADD COLUMN email TEXT;
ALTER TABLE clientes ADD COLUMN cep TEXT;
ALTER TABLE clientes ADD COLUMN logradouro TEXT;
ALTER TABLE clientes ADD COLUMN numero TEXT;
ALTER TABLE clientes ADD COLUMN complemento TEXT;
ALTER TABLE clientes ADD COLUMN bairro TEXT;
ALTER TABLE clientes ADD COLUMN cidade TEXT;
ALTER TABLE clientes ADD COLUMN estado TEXT;
ALTER TABLE clientes ADD COLUMN uf TEXT;
ALTER TABLE clientes ADD COLUMN edificio TEXT;
ALTER TABLE clientes ADD COLUMN apartamento TEXT;
ALTER TABLE clientes ADD COLUMN bloco TEXT;

ALTER TABLE pedidos ADD COLUMN periodo_entrega TEXT;
ALTER TABLE pedidos ADD COLUMN horario_entrega TEXT;
