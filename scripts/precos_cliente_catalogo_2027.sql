-- Catálogos 2027, canal CLIENTE ("Valores alterados somente de cliente"). Revenda não muda.
-- Preços lidos dos PDFs: 2027 Catálogo de bolos / tortas / doces / salgados - Clientes e Linha Presente - Clientes.
-- Cada UPDATE confere id + canal = 'Cliente' + nome: se o produto tiver outro nome em produção, ele é pulado (não altera nada errado).
-- Pode rodar de novo: repete o mesmo valor.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/precos_cliente_catalogo_2027.sql


-- ======== BOLOS (Catálogo de bolos 2027) ========
-- BOLO DE AIPIM: R$ 58,00 -> R$ 64,00
UPDATE produtos SET preco = 'R$ 64,00', preco_numerico = 64, atualizado_em = datetime('now', 'localtime') WHERE id = 143 AND canal = 'Cliente' AND nome = 'BOLO DE AIPIM';
-- BOLO DE BANANA INTEGRAL: R$ 35,00 -> R$ 39,00
UPDATE produtos SET preco = 'R$ 39,00', preco_numerico = 39, atualizado_em = datetime('now', 'localtime') WHERE id = 144 AND canal = 'Cliente' AND nome = 'BOLO DE BANANA INTEGRAL';
-- BOLO DE CENOURA: R$ 36,50 -> R$ 42,00
UPDATE produtos SET preco = 'R$ 42,00', preco_numerico = 42, atualizado_em = datetime('now', 'localtime') WHERE id = 145 AND canal = 'Cliente' AND nome = 'BOLO DE CENOURA';
-- BOLO DE CHOCOLATE: R$ 45,00 -> R$ 52,00
UPDATE produtos SET preco = 'R$ 52,00', preco_numerico = 52, atualizado_em = datetime('now', 'localtime') WHERE id = 146 AND canal = 'Cliente' AND nome = 'BOLO DE CHOCOLATE';
-- BOLO DE LARANJA: R$ 39,00 -> R$ 44,00
UPDATE produtos SET preco = 'R$ 44,00', preco_numerico = 44, atualizado_em = datetime('now', 'localtime') WHERE id = 147 AND canal = 'Cliente' AND nome = 'BOLO DE LARANJA';
-- BOLO DE LIMÃO: R$ 39,00 -> R$ 44,00
UPDATE produtos SET preco = 'R$ 44,00', preco_numerico = 44, atualizado_em = datetime('now', 'localtime') WHERE id = 148 AND canal = 'Cliente' AND nome = 'BOLO DE LIMÃO';
-- BOLO DE NOZES: R$ 45,00 -> R$ 49,00
UPDATE produtos SET preco = 'R$ 49,00', preco_numerico = 49, atualizado_em = datetime('now', 'localtime') WHERE id = 152 AND canal = 'Cliente' AND nome = 'BOLO DE NOZES';
-- BOLO TOALHA FELPUDA: R$ 49,00 -> R$ 54,00
UPDATE produtos SET preco = 'R$ 54,00', preco_numerico = 54, atualizado_em = datetime('now', 'localtime') WHERE id = 150 AND canal = 'Cliente' AND nome = 'BOLO TOALHA FELPUDA';
-- BOLO DE MARACUJÁ: R$ 39,00 -> R$ 44,00
UPDATE produtos SET preco = 'R$ 44,00', preco_numerico = 44, atualizado_em = datetime('now', 'localtime') WHERE id = 151 AND canal = 'Cliente' AND nome = 'BOLO DE MARACUJÁ';
-- BOLO VULCÃO DE BRIGADEIRO: R$ 45,00 -> R$ 49,00
UPDATE produtos SET preco = 'R$ 49,00', preco_numerico = 49, atualizado_em = datetime('now', 'localtime') WHERE id = 153 AND canal = 'Cliente' AND nome = 'BOLO VULCÃO DE BRIGADEIRO';
-- BOLO VULCÃO DE CENOURA: R$ 45,00 -> R$ 50,00
UPDATE produtos SET preco = 'R$ 50,00', preco_numerico = 50, atualizado_em = datetime('now', 'localtime') WHERE id = 154 AND canal = 'Cliente' AND nome = 'BOLO VULCÃO DE CENOURA';
-- BOLO VULCÃO BRIGADEIRO E LEITINHO: R$ 45,00 -> R$ 49,00
UPDATE produtos SET preco = 'R$ 49,00', preco_numerico = 49, atualizado_em = datetime('now', 'localtime') WHERE id = 155 AND canal = 'Cliente' AND nome = 'BOLO VULCÃO BRIGADEIRO E LEITINHO';
-- BOLO VULCÃO LEITINHO E CREME DE AVELÃ: R$ 45,00 -> R$ 49,00
UPDATE produtos SET preco = 'R$ 49,00', preco_numerico = 49, atualizado_em = datetime('now', 'localtime') WHERE id = 156 AND canal = 'Cliente' AND nome = 'BOLO VULCÃO LEITINHO E CREME DE AVELÃ';
-- BOLO DE BANANA CARAMELIZADA: R$ 39,90 -> R$ 44,00
UPDATE produtos SET preco = 'R$ 44,00', preco_numerico = 44, atualizado_em = datetime('now', 'localtime') WHERE id = 157 AND canal = 'Cliente' AND nome = 'BOLO DE BANANA CARAMELIZADA';
-- PUDIM DE LEITE CONDENSADO: R$ 39,00 -> R$ 44,00
UPDATE produtos SET preco = 'R$ 44,00', preco_numerico = 44, atualizado_em = datetime('now', 'localtime') WHERE id = 158 AND canal = 'Cliente' AND nome = 'PUDIM DE LEITE CONDENSADO';
-- CUP CAKE G: R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 159 AND canal = 'Cliente' AND nome = 'CUP CAKE G';
-- CUP CAKE P: R$ 6,00 -> R$ 7,00
UPDATE produtos SET preco = 'R$ 7,00', preco_numerico = 7, atualizado_em = datetime('now', 'localtime') WHERE id = 160 AND canal = 'Cliente' AND nome = 'CUP CAKE P';
-- BOLO DE CENOURA SEM LACTOSE SEM FARINHA DE TRIGO: R$ 35,00 -> R$ 39,00
UPDATE produtos SET preco = 'R$ 39,00', preco_numerico = 39, atualizado_em = datetime('now', 'localtime') WHERE id = 161 AND canal = 'Cliente' AND nome = 'BOLO DE CENOURA SEM LACTOSE SEM FARINHA DE TRIGO';
-- BOLO DE CHOCOLATE SEM LACTOSE SEM FARINHA DE TRIGO: R$ 45,00 -> R$ 50,00
UPDATE produtos SET preco = 'R$ 50,00', preco_numerico = 50, atualizado_em = datetime('now', 'localtime') WHERE id = 162 AND canal = 'Cliente' AND nome = 'BOLO DE CHOCOLATE SEM LACTOSE SEM FARINHA DE TRIGO';
-- BOLO DE LARANJA SEM LACTOSE SEM FARINHA DE TRIGO: R$ 45,00 -> R$ 49,00
UPDATE produtos SET preco = 'R$ 49,00', preco_numerico = 49, atualizado_em = datetime('now', 'localtime') WHERE id = 163 AND canal = 'Cliente' AND nome = 'BOLO DE LARANJA SEM LACTOSE SEM FARINHA DE TRIGO';
-- BOLO DE LIMÃO SEM LACTOSE SEM FARINHA DE TRIGO: R$ 45,00 -> R$ 49,00
UPDATE produtos SET preco = 'R$ 49,00', preco_numerico = 49, atualizado_em = datetime('now', 'localtime') WHERE id = 164 AND canal = 'Cliente' AND nome = 'BOLO DE LIMÃO SEM LACTOSE SEM FARINHA DE TRIGO';
-- BOLO FUBÁ COM COCO SEM LACTOSE SEM FARINHA DE TRIGO: R$ 39,00 -> R$ 32,50
UPDATE produtos SET preco = 'R$ 32,50', preco_numerico = 32.5, atualizado_em = datetime('now', 'localtime') WHERE id = 165 AND canal = 'Cliente' AND nome = 'BOLO FUBÁ COM COCO SEM LACTOSE SEM FARINHA DE TRIGO';
-- BOLO VULCÃO BRIGADEIRO SEM LACTOSE SEM FARINHA DE TRIGO: R$ 48,00 -> R$ 54,00
UPDATE produtos SET preco = 'R$ 54,00', preco_numerico = 54, atualizado_em = datetime('now', 'localtime') WHERE id = 166 AND canal = 'Cliente' AND nome = 'BOLO VULCÃO BRIGADEIRO SEM LACTOSE SEM FARINHA DE TRIGO';
-- BOLO VULCÃO DE CENOURA SEM LACTOSE SEM FARINHA DE TRIGO: R$ 49,00 -> R$ 54,50
UPDATE produtos SET preco = 'R$ 54,50', preco_numerico = 54.5, atualizado_em = datetime('now', 'localtime') WHERE id = 167 AND canal = 'Cliente' AND nome = 'BOLO VULCÃO DE CENOURA SEM LACTOSE SEM FARINHA DE TRIGO';
-- BROWNIE GOURMET: R$ 14,00 -> R$ 15,50
UPDATE produtos SET preco = 'R$ 15,50', preco_numerico = 15.5, atualizado_em = datetime('now', 'localtime') WHERE id = 168 AND canal = 'Cliente' AND nome = 'BROWNIE GOURMET';
-- BROWNIE GOURMET DE LEITINHO: R$ 14,00 -> R$ 15,50
UPDATE produtos SET preco = 'R$ 15,50', preco_numerico = 15.5, atualizado_em = datetime('now', 'localtime') WHERE id = 169 AND canal = 'Cliente' AND nome = 'BROWNIE GOURMET DE LEITINHO';
-- BROWNIE GOURMET DE NOZES: R$ 14,00 -> R$ 15,50
UPDATE produtos SET preco = 'R$ 15,50', preco_numerico = 15.5, atualizado_em = datetime('now', 'localtime') WHERE id = 170 AND canal = 'Cliente' AND nome = 'BROWNIE GOURMET DE NOZES';
-- TORTA BROWNIE BRIGADEIRO: R$ 14,00 -> R$ 15,50
UPDATE produtos SET preco = 'R$ 15,50', preco_numerico = 15.5, atualizado_em = datetime('now', 'localtime') WHERE id = 171 AND canal = 'Cliente' AND nome = 'TORTA BROWNIE BRIGADEIRO';
-- TORTA BROWNIE LEITINHO: R$ 14,00 -> R$ 15,50
UPDATE produtos SET preco = 'R$ 15,50', preco_numerico = 15.5, atualizado_em = datetime('now', 'localtime') WHERE id = 172 AND canal = 'Cliente' AND nome = 'TORTA BROWNIE LEITINHO';
-- TORTA BROWNIE MESCLADA: R$ 14,00 -> R$ 15,50
UPDATE produtos SET preco = 'R$ 15,50', preco_numerico = 15.5, atualizado_em = datetime('now', 'localtime') WHERE id = 173 AND canal = 'Cliente' AND nome = 'TORTA BROWNIE MESCLADA';
-- BROWNIE GOURMET NOZES SEM LACTOSE SEM FARINHA DE TRIGO: R$ 14,00 -> R$ 15,50
UPDATE produtos SET preco = 'R$ 15,50', preco_numerico = 15.5, atualizado_em = datetime('now', 'localtime') WHERE id = 174 AND canal = 'Cliente' AND nome = 'BROWNIE GOURMET NOZES SEM LACTOSE SEM FARINHA DE TRIGO';
-- BROWNIE GOURMET SEM LACTOSE SEM FARINHA DE TRIGO: R$ 14,00 -> R$ 15,50
UPDATE produtos SET preco = 'R$ 15,50', preco_numerico = 15.5, atualizado_em = datetime('now', 'localtime') WHERE id = 175 AND canal = 'Cliente' AND nome = 'BROWNIE GOURMET SEM LACTOSE SEM FARINHA DE TRIGO';
-- DELÍCIA DE ÓREO: R$ 14,00 -> R$ 15,50
UPDATE produtos SET preco = 'R$ 15,50', preco_numerico = 15.5, atualizado_em = datetime('now', 'localtime') WHERE id = 176 AND canal = 'Cliente' AND nome = 'DELÍCIA DE ÓREO';
-- DELÍCIA DE PARIS: R$ 14,00 -> R$ 15,50
UPDATE produtos SET preco = 'R$ 15,50', preco_numerico = 15.5, atualizado_em = datetime('now', 'localtime') WHERE id = 177 AND canal = 'Cliente' AND nome = 'DELÍCIA DE PARIS';
-- DELÍCIA DE PARIS SEM LACTOSE SEM FARINHA DE TRIGO: R$ 14,00 -> R$ 16,00
UPDATE produtos SET preco = 'R$ 16,00', preco_numerico = 16, atualizado_em = datetime('now', 'localtime') WHERE id = 178 AND canal = 'Cliente' AND nome = 'DELÍCIA DE PARIS SEM LACTOSE SEM FARINHA DE TRIGO';
-- ROCAMBOLE BEM CASADO: R$ 45,00 -> R$ 51,00
UPDATE produtos SET preco = 'R$ 51,00', preco_numerico = 51, atualizado_em = datetime('now', 'localtime') WHERE id = 179 AND canal = 'Cliente' AND nome = 'ROCAMBOLE BEM CASADO';
-- ROCAMBOLE DE AMENDOIM: R$ 45,00 -> R$ 51,00
UPDATE produtos SET preco = 'R$ 51,00', preco_numerico = 51, atualizado_em = datetime('now', 'localtime') WHERE id = 180 AND canal = 'Cliente' AND nome = 'ROCAMBOLE DE AMENDOIM';
-- ROCAMBOLE DE CHOCOLATE: R$ 45,00 -> R$ 51,00
UPDATE produtos SET preco = 'R$ 51,00', preco_numerico = 51, atualizado_em = datetime('now', 'localtime') WHERE id = 181 AND canal = 'Cliente' AND nome = 'ROCAMBOLE DE CHOCOLATE';
-- TORTELETE UVA: R$ 16,00 -> R$ 18,00
UPDATE produtos SET preco = 'R$ 18,00', preco_numerico = 18, atualizado_em = datetime('now', 'localtime') WHERE id = 182 AND canal = 'Cliente' AND nome = 'TORTELETE UVA';
-- TORTELETE MORANGO: R$ 16,00 -> R$ 18,00
UPDATE produtos SET preco = 'R$ 18,00', preco_numerico = 18, atualizado_em = datetime('now', 'localtime') WHERE id = 183 AND canal = 'Cliente' AND nome = 'TORTELETE MORANGO';
-- PETIT GATEAU: R$ 9,00 -> R$ 10,00
UPDATE produtos SET preco = 'R$ 10,00', preco_numerico = 10, atualizado_em = datetime('now', 'localtime') WHERE id = 184 AND canal = 'Cliente' AND nome = 'PETIT GATEAU';
-- QUINDIM: R$ 2,80 -> R$ 3,00
UPDATE produtos SET preco = 'R$ 3,00', preco_numerico = 3, atualizado_em = datetime('now', 'localtime') WHERE id = 185 AND canal = 'Cliente' AND nome = 'QUINDIM';
-- PÃO DE LEITE CONDENÇADO: R$ 23,00 -> R$ 25,00
UPDATE produtos SET preco = 'R$ 25,00', preco_numerico = 25, atualizado_em = datetime('now', 'localtime') WHERE id = 186 AND canal = 'Cliente' AND nome = 'PÃO DE LEITE CONDENÇADO';
-- CROSSANT: R$ 10,00 -> R$ 11,00
UPDATE produtos SET preco = 'R$ 11,00', preco_numerico = 11, atualizado_em = datetime('now', 'localtime') WHERE id = 187 AND canal = 'Cliente' AND nome = 'CROSSANT';

-- ======== TORTAS (Catálogo de tortas 2027) ========
-- TORTA ALEMÃ: R$ 62,00 -> R$ 69,00
UPDATE produtos SET preco = 'R$ 69,00', preco_numerico = 69, atualizado_em = datetime('now', 'localtime') WHERE id = 188 AND canal = 'Cliente' AND nome = 'TORTA ALEMÃ';
-- TORTA AMENDOIM: R$ 54,00 -> R$ 61,00
UPDATE produtos SET preco = 'R$ 61,00', preco_numerico = 61, atualizado_em = datetime('now', 'localtime') WHERE id = 189 AND canal = 'Cliente' AND nome = 'TORTA AMENDOIM';
-- TORTA BELA: R$ 59,00 -> R$ 66,00
UPDATE produtos SET preco = 'R$ 66,00', preco_numerico = 66, atualizado_em = datetime('now', 'localtime') WHERE id = 190 AND canal = 'Cliente' AND nome = 'TORTA BELA';
-- TORTA BOMBOM: R$ 69,00 -> R$ 77,00
UPDATE produtos SET preco = 'R$ 77,00', preco_numerico = 77, atualizado_em = datetime('now', 'localtime') WHERE id = 191 AND canal = 'Cliente' AND nome = 'TORTA BOMBOM';
-- TORTA BRIGADEIRO: R$ 59,00 -> R$ 66,00
UPDATE produtos SET preco = 'R$ 66,00', preco_numerico = 66, atualizado_em = datetime('now', 'localtime') WHERE id = 192 AND canal = 'Cliente' AND nome = 'TORTA BRIGADEIRO';
-- TORTA BRIGADEIRO GOURMET: R$ 68,00 -> R$ 76,00
UPDATE produtos SET preco = 'R$ 76,00', preco_numerico = 76, atualizado_em = datetime('now', 'localtime') WHERE id = 193 AND canal = 'Cliente' AND nome = 'TORTA BRIGADEIRO GOURMET';
-- TORTA CAFÉ DELÍCIA: R$ 79,00 -> R$ 84,00
UPDATE produtos SET preco = 'R$ 84,00', preco_numerico = 84, atualizado_em = datetime('now', 'localtime') WHERE id = 194 AND canal = 'Cliente' AND nome = 'TORTA CAFÉ DELÍCIA';
-- TORTA FERRERO: R$ 75,00 -> R$ 84,00
UPDATE produtos SET preco = 'R$ 84,00', preco_numerico = 84, atualizado_em = datetime('now', 'localtime') WHERE id = 195 AND canal = 'Cliente' AND nome = 'TORTA FERRERO';
-- TORTA LIMÃO: R$ 59,00 -> R$ 66,00
UPDATE produtos SET preco = 'R$ 66,00', preco_numerico = 66, atualizado_em = datetime('now', 'localtime') WHERE id = 196 AND canal = 'Cliente' AND nome = 'TORTA LIMÃO';
-- TORTA MARTA ROCHA: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 198 AND canal = 'Cliente' AND nome = 'TORTA MARTA ROCHA';
-- TORTA MESCLADA: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 199 AND canal = 'Cliente' AND nome = 'TORTA MESCLADA';
-- TORTA PRESTÍGIO: R$ 69,00 -> R$ 77,00
UPDATE produtos SET preco = 'R$ 77,00', preco_numerico = 77, atualizado_em = datetime('now', 'localtime') WHERE id = 200 AND canal = 'Cliente' AND nome = 'TORTA PRESTÍGIO';
-- TORTA QUATRO LEITES: R$ 59,00 -> R$ 65,00
UPDATE produtos SET preco = 'R$ 65,00', preco_numerico = 65, atualizado_em = datetime('now', 'localtime') WHERE id = 201 AND canal = 'Cliente' AND nome = 'TORTA QUATRO LEITES';
-- TORTA QUATRO LEITES TRUFADA: R$ 79,00 -> R$ 89,00
UPDATE produtos SET preco = 'R$ 89,00', preco_numerico = 89, atualizado_em = datetime('now', 'localtime') WHERE id = 202 AND canal = 'Cliente' AND nome = 'TORTA QUATRO LEITES TRUFADA';
-- TORTA MATILDA: R$ 98,00 -> R$ 99,00
UPDATE produtos SET preco = 'R$ 99,00', preco_numerico = 99, atualizado_em = datetime('now', 'localtime') WHERE id = 203 AND canal = 'Cliente' AND nome = 'TORTA MATILDA';
-- TORTA DE NOZES: R$ 89,00 -> R$ 96,00
UPDATE produtos SET preco = 'R$ 96,00', preco_numerico = 96, atualizado_em = datetime('now', 'localtime') WHERE id = 204 AND canal = 'Cliente' AND nome = 'TORTA DE NOZES';
-- LEITE NINHO E CREME DE AVELÃ: R$ 98,00 -> R$ 88,00
UPDATE produtos SET preco = 'R$ 88,00', preco_numerico = 88, atualizado_em = datetime('now', 'localtime') WHERE id = 205 AND canal = 'Cliente' AND nome = 'LEITE NINHO E CREME DE AVELÃ';
-- TORTA BANOFF: R$ 49,00 -> R$ 54,00
UPDATE produtos SET preco = 'R$ 54,00', preco_numerico = 54, atualizado_em = datetime('now', 'localtime') WHERE id = 206 AND canal = 'Cliente' AND nome = 'TORTA BANOFF';
-- TORTA BEIJINHO COM MORANGO: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 207 AND canal = 'Cliente' AND nome = 'TORTA BEIJINHO COM MORANGO';
-- TORTA BOMBOM COM MORANGO: R$ 69,00 -> R$ 77,00
UPDATE produtos SET preco = 'R$ 77,00', preco_numerico = 77, atualizado_em = datetime('now', 'localtime') WHERE id = 208 AND canal = 'Cliente' AND nome = 'TORTA BOMBOM COM MORANGO';
-- TORTA ANDRÉ: R$ 82,00 -> R$ 89,00
UPDATE produtos SET preco = 'R$ 89,00', preco_numerico = 89, atualizado_em = datetime('now', 'localtime') WHERE id = 209 AND canal = 'Cliente' AND nome = 'TORTA ANDRÉ';
-- TORTA ANGELA: R$ 69,00 -> R$ 76,00
UPDATE produtos SET preco = 'R$ 76,00', preco_numerico = 76, atualizado_em = datetime('now', 'localtime') WHERE id = 210 AND canal = 'Cliente' AND nome = 'TORTA ANGELA';
-- TORTA BRIGADEIRO COM MORANGOS: R$ 69,00 -> R$ 77,00
UPDATE produtos SET preco = 'R$ 77,00', preco_numerico = 77, atualizado_em = datetime('now', 'localtime') WHERE id = 211 AND canal = 'Cliente' AND nome = 'TORTA BRIGADEIRO COM MORANGOS';
-- TORTA QUATRO LEITES COM ABACAXI: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 227 AND canal = 'Cliente' AND nome = 'TORTA QUATRO LEITES COM ABACAXI';
-- TORTA DA CASA: R$ 69,00 -> R$ 76,00
UPDATE produtos SET preco = 'R$ 76,00', preco_numerico = 76, atualizado_em = datetime('now', 'localtime') WHERE id = 213 AND canal = 'Cliente' AND nome = 'TORTA DA CASA';
-- TORTA FLORESTA NEGRA: R$ 69,00 -> R$ 77,00
UPDATE produtos SET preco = 'R$ 77,00', preco_numerico = 77, atualizado_em = datetime('now', 'localtime') WHERE id = 214 AND canal = 'Cliente' AND nome = 'TORTA FLORESTA NEGRA';
-- TORTA FESTIVAL DE VERÃO: R$ 79,00 -> R$ 88,00
UPDATE produtos SET preco = 'R$ 88,00', preco_numerico = 88, atualizado_em = datetime('now', 'localtime') WHERE id = 215 AND canal = 'Cliente' AND nome = 'TORTA FESTIVAL DE VERÃO';
-- TORTA MANU: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 216 AND canal = 'Cliente' AND nome = 'TORTA MANU';
-- TORTA MINEIRA: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 217 AND canal = 'Cliente' AND nome = 'TORTA MINEIRA';
-- TORTA MORANGO: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 218 AND canal = 'Cliente' AND nome = 'TORTA MORANGO';
-- TORTA MORANGO COM NATA E SUSPIRO: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 219 AND canal = 'Cliente' AND nome = 'TORTA MORANGO COM NATA E SUSPIRO';
-- TORTA DE QUATRO LEITES COM MORANGO: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 220 AND canal = 'Cliente' AND nome = 'TORTA DE QUATRO LEITES COM MORANGO';
-- TORTA SÍRIA: R$ 69,00 -> R$ 86,00
UPDATE produtos SET preco = 'R$ 86,00', preco_numerico = 86, atualizado_em = datetime('now', 'localtime') WHERE id = 221 AND canal = 'Cliente' AND nome = 'TORTA SÍRIA';
-- TORTA TROPICAL: R$ 69,00 -> R$ 76,00
UPDATE produtos SET preco = 'R$ 76,00', preco_numerico = 76, atualizado_em = datetime('now', 'localtime') WHERE id = 222 AND canal = 'Cliente' AND nome = 'TORTA TROPICAL';
-- TORTA DELICIA DE MORANGO: R$ 79,00 -> R$ 84,00
UPDATE produtos SET preco = 'R$ 84,00', preco_numerico = 84, atualizado_em = datetime('now', 'localtime') WHERE id = 223 AND canal = 'Cliente' AND nome = 'TORTA DELICIA DE MORANGO';
-- TORTA DE MAÇÃ: R$ 49,00 -> R$ 54,00
UPDATE produtos SET preco = 'R$ 54,00', preco_numerico = 54, atualizado_em = datetime('now', 'localtime') WHERE id = 228 AND canal = 'Cliente' AND nome = 'TORTA DE MAÇÃ';
-- MINI TORTINHA DE MAÇÃ: R$ 6,00 -> R$ 6,70
UPDATE produtos SET preco = 'R$ 6,70', preco_numerico = 6.7, atualizado_em = datetime('now', 'localtime') WHERE id = 229 AND canal = 'Cliente' AND nome = 'MINI TORTINHA DE MAÇÃ';
-- MINI TORTINHA DE BANANA: R$ 6,00 -> R$ 6,70
UPDATE produtos SET preco = 'R$ 6,70', preco_numerico = 6.7, atualizado_em = datetime('now', 'localtime') WHERE id = 230 AND canal = 'Cliente' AND nome = 'MINI TORTINHA DE BANANA';
-- TORTA BRIGADEIRO SEM LACTOSE SEM FARINHA DE TRIGO: R$ 69,00 -> R$ 77,00
UPDATE produtos SET preco = 'R$ 77,00', preco_numerico = 77, atualizado_em = datetime('now', 'localtime') WHERE id = 231 AND canal = 'Cliente' AND nome = 'TORTA BRIGADEIRO SEM LACTOSE SEM FARINHA DE TRIGO';
-- TORTA BRIGADEIRO COM MORANGOS SEM LACTOSE SEM FARINHA DE TRIGO: R$ 79,00 -> R$ 88,00
UPDATE produtos SET preco = 'R$ 88,00', preco_numerico = 88, atualizado_em = datetime('now', 'localtime') WHERE id = 232 AND canal = 'Cliente' AND nome = 'TORTA BRIGADEIRO COM MORANGOS SEM LACTOSE SEM FARINHA DE TRIGO';
-- TORTA MACRON: R$ 72,00 -> R$ 79,00
UPDATE produtos SET preco = 'R$ 79,00', preco_numerico = 79, atualizado_em = datetime('now', 'localtime') WHERE id = 234 AND canal = 'Cliente' AND nome = 'TORTA MACRON';
-- TORTA MARTA ROCHA SEM LACTOSE SEM FARINHA DE TRIGO: R$ 89,00 -> R$ 97,00
UPDATE produtos SET preco = 'R$ 97,00', preco_numerico = 97, atualizado_em = datetime('now', 'localtime') WHERE id = 236 AND canal = 'Cliente' AND nome = 'TORTA MARTA ROCHA SEM LACTOSE SEM FARINHA DE TRIGO';
-- TORTA MINEIRA SEM LACTOSE SEM FARINHA DE TRIGO: R$ 79,00 -> R$ 88,00
UPDATE produtos SET preco = 'R$ 88,00', preco_numerico = 88, atualizado_em = datetime('now', 'localtime') WHERE id = 237 AND canal = 'Cliente' AND nome = 'TORTA MINEIRA SEM LACTOSE SEM FARINHA DE TRIGO';
-- TORTA MORANGO SEM LACTOSE SEM FARINHA DE TRIGO: R$ 79,00 -> R$ 88,00
UPDATE produtos SET preco = 'R$ 88,00', preco_numerico = 88, atualizado_em = datetime('now', 'localtime') WHERE id = 238 AND canal = 'Cliente' AND nome = 'TORTA MORANGO SEM LACTOSE SEM FARINHA DE TRIGO';
-- TORTA DIET COM MORANGOS: R$ 79,00 -> R$ 88,00
UPDATE produtos SET preco = 'R$ 88,00', preco_numerico = 88, atualizado_em = datetime('now', 'localtime') WHERE id = 239 AND canal = 'Cliente' AND nome = 'TORTA DIET COM MORANGOS';
-- TORTA DIET (COM NOZES): R$ 79,00 -> R$ 88,00
UPDATE produtos SET preco = 'R$ 88,00', preco_numerico = 88, atualizado_em = datetime('now', 'localtime') WHERE id = 240 AND canal = 'Cliente' AND nome = 'TORTA DIET (COM NOZES)';
-- BOLO DE POTE BRIGADEIRO: R$ 59,00 -> R$ 66,00
UPDATE produtos SET preco = 'R$ 66,00', preco_numerico = 66, atualizado_em = datetime('now', 'localtime') WHERE id = 241 AND canal = 'Cliente' AND nome = 'BOLO DE POTE BRIGADEIRO';
-- BRIGADEIRO COM MORANGO: R$ 69,00 -> R$ 77,00
UPDATE produtos SET preco = 'R$ 77,00', preco_numerico = 77, atualizado_em = datetime('now', 'localtime') WHERE id = 242 AND canal = 'Cliente' AND nome = 'BRIGADEIRO COM MORANGO';
-- BOLO DE POTE MESCLADO: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 243 AND canal = 'Cliente' AND nome = 'BOLO DE POTE MESCLADO';
-- MORANGO: R$ 69,00 -> R$ 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime') WHERE id = 244 AND canal = 'Cliente' AND nome = 'MORANGO';
-- 4 LEITES: R$ 59,00 -> R$ 65,00
UPDATE produtos SET preco = 'R$ 65,00', preco_numerico = 65, atualizado_em = datetime('now', 'localtime') WHERE id = 245 AND canal = 'Cliente' AND nome = '4 LEITES';
-- BRIGADEIRO SEM LACTOSE / SEM TRIGO: R$ 69,00 -> R$ 77,00
UPDATE produtos SET preco = 'R$ 77,00', preco_numerico = 77, atualizado_em = datetime('now', 'localtime') WHERE id = 246 AND canal = 'Cliente' AND nome = 'BRIGADEIRO SEM LACTOSE / SEM TRIGO';
-- LIMÃO SEM LACTOSE / SEM TRIGO: R$ 59,00 -> R$ 66,00
UPDATE produtos SET preco = 'R$ 66,00', preco_numerico = 66, atualizado_em = datetime('now', 'localtime') WHERE id = 247 AND canal = 'Cliente' AND nome = 'LIMÃO SEM LACTOSE / SEM TRIGO';
-- BENTÔ CAKE: R$ 26,00 -> R$ 33,00
UPDATE produtos SET preco = 'R$ 33,00', preco_numerico = 33, atualizado_em = datetime('now', 'localtime') WHERE id = 248 AND canal = 'Cliente' AND nome = 'BENTÔ CAKE';
-- BENTÔ CAKE - Sem Lactose: R$ 29,50 -> R$ 35,00
UPDATE produtos SET preco = 'R$ 35,00', preco_numerico = 35, atualizado_em = datetime('now', 'localtime') WHERE id = 249 AND canal = 'Cliente' AND nome = 'BENTÔ CAKE - Sem Lactose';

-- ======== DOCES (Catálogo de doces 2027) ========
-- BRIGADEIRO P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 1 AND canal = 'Cliente' AND nome = 'BRIGADEIRO';
-- NAPOLITANO P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 4 AND canal = 'Cliente' AND nome = 'NAPOLITANO';
-- CASADINHO P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 7 AND canal = 'Cliente' AND nome = 'CASADINHO';
-- OLHO DE SOGRA P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 10 AND canal = 'Cliente' AND nome = 'OLHO DE SOGRA';
-- ROSADO P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 13 AND canal = 'Cliente' AND nome = 'ROSADO';
-- BEIJINHO P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 16 AND canal = 'Cliente' AND nome = 'BEIJINHO';
-- CAJUZINHO P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 19 AND canal = 'Cliente' AND nome = 'CAJUZINHO';
-- COCO QUEIMADO P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 25 AND canal = 'Cliente' AND nome = 'COCO QUEIMADO';
-- DAMASCO P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 28 AND canal = 'Cliente' AND nome = 'DAMASCO';
-- LEITINHO P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 31 AND canal = 'Cliente' AND nome = 'LEITINHO';
-- LEITINHO C/ BRIGADEIRO P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 34 AND canal = 'Cliente' AND nome = 'LEITINHO C/ BRIGADEIRO';
-- MARACUJA P: R$ 1,70 -> R$ 1,80
UPDATE produtos SET preco = 'R$ 1,80', preco_numerico = 1.8, atualizado_em = datetime('now', 'localtime') WHERE id = 37 AND canal = 'Cliente' AND nome = 'MARACUJA';
-- BRIGADEIRO M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 2 AND canal = 'Cliente' AND nome = 'BRIGADEIRO';
-- NAPOLITANO M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 5 AND canal = 'Cliente' AND nome = 'NAPOLITANO';
-- CASADINHO M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 8 AND canal = 'Cliente' AND nome = 'CASADINHO';
-- OLHO DE SOGRA M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 11 AND canal = 'Cliente' AND nome = 'OLHO DE SOGRA';
-- ROSADO M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 14 AND canal = 'Cliente' AND nome = 'ROSADO';
-- BEIJINHO M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 17 AND canal = 'Cliente' AND nome = 'BEIJINHO';
-- CAJUZINHO M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 20 AND canal = 'Cliente' AND nome = 'CAJUZINHO';
-- COCO QUEIMADO M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 26 AND canal = 'Cliente' AND nome = 'COCO QUEIMADO';
-- DAMASCO M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 29 AND canal = 'Cliente' AND nome = 'DAMASCO';
-- LEITINHO M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 32 AND canal = 'Cliente' AND nome = 'LEITINHO';
-- LEITINHO C/ BRIGADEIRO M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 35 AND canal = 'Cliente' AND nome = 'LEITINHO C/ BRIGADEIRO';
-- MARACUJA M: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 38 AND canal = 'Cliente' AND nome = 'MARACUJA';
-- BRIGADEIRO G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 3 AND canal = 'Cliente' AND nome = 'BRIGADEIRO';
-- NAPOLITANO G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 6 AND canal = 'Cliente' AND nome = 'NAPOLITANO';
-- CASADINHO G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 9 AND canal = 'Cliente' AND nome = 'CASADINHO';
-- OLHO DE SOGRA G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 12 AND canal = 'Cliente' AND nome = 'OLHO DE SOGRA';
-- ROSADO G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 15 AND canal = 'Cliente' AND nome = 'ROSADO';
-- BEIJINHO G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 18 AND canal = 'Cliente' AND nome = 'BEIJINHO';
-- CAJUZINHO G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 21 AND canal = 'Cliente' AND nome = 'CAJUZINHO';
-- COCO QUEIMADO G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 27 AND canal = 'Cliente' AND nome = 'COCO QUEIMADO';
-- DAMASCO G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 30 AND canal = 'Cliente' AND nome = 'DAMASCO';
-- LEITINHO G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 33 AND canal = 'Cliente' AND nome = 'LEITINHO';
-- LEITINHO C/ BRIGADEIRO G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 36 AND canal = 'Cliente' AND nome = 'LEITINHO C/ BRIGADEIRO';
-- MARACUJA G: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 39 AND canal = 'Cliente' AND nome = 'MARACUJA';
-- UVA AO LEITE P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 40 AND canal = 'Cliente' AND nome = 'UVA AO LEITE';
-- UVA BRANCO P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 42 AND canal = 'Cliente' AND nome = 'UVA BRANCO';
-- AMEIXA P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 44 AND canal = 'Cliente' AND nome = 'AMEIXA';
-- DAMASCO (CAMUFLADO) P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 46 AND canal = 'Cliente' AND nome = 'DAMASCO (CAMUFLADO)';
-- PRESTÍGIO BRANCO P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 48 AND canal = 'Cliente' AND nome = 'PRESTÍGIO BRANCO';
-- PRESTÍGIO AO LEITE P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 50 AND canal = 'Cliente' AND nome = 'PRESTÍGIO AO LEITE';
-- BANANA P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 52 AND canal = 'Cliente' AND nome = 'BANANA';
-- CASTANHA P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 54 AND canal = 'Cliente' AND nome = 'CASTANHA';
-- FERRERO P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 56 AND canal = 'Cliente' AND nome = 'FERRERO';
-- RAFAELO P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 58 AND canal = 'Cliente' AND nome = 'RAFAELO';
-- BRIGADEIRO CROCANTE P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 62 AND canal = 'Cliente' AND nome = 'BRIGADEIRO CROCANTE';
-- CEREJA P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 64 AND canal = 'Cliente' AND nome = 'CEREJA';
-- OVO MALTINE P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 66 AND canal = 'Cliente' AND nome = 'OVO MALTINE';
-- CAJU (CAMUFLADO) P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 68 AND canal = 'Cliente' AND nome = 'CAJU (CAMUFLADO)';
-- NOZES AO LEITE P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 70 AND canal = 'Cliente' AND nome = 'NOZES AO LEITE';
-- NOZES BRANCO P: R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 72 AND canal = 'Cliente' AND nome = 'NOZES BRANCO';
-- UVA AO LEITE M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 41 AND canal = 'Cliente' AND nome = 'UVA AO LEITE';
-- UVA BRANCO M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 43 AND canal = 'Cliente' AND nome = 'UVA BRANCO';
-- AMEIXA M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 45 AND canal = 'Cliente' AND nome = 'AMEIXA';
-- DAMASCO (CAMUFLADO) M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 47 AND canal = 'Cliente' AND nome = 'DAMASCO (CAMUFLADO)';
-- PRESTÍGIO BRANCO M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 49 AND canal = 'Cliente' AND nome = 'PRESTÍGIO BRANCO';
-- PRESTÍGIO AO LEITE M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 51 AND canal = 'Cliente' AND nome = 'PRESTÍGIO AO LEITE';
-- BANANA M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 53 AND canal = 'Cliente' AND nome = 'BANANA';
-- CASTANHA M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 55 AND canal = 'Cliente' AND nome = 'CASTANHA';
-- FERRERO M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 57 AND canal = 'Cliente' AND nome = 'FERRERO';
-- RAFAELO M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 59 AND canal = 'Cliente' AND nome = 'RAFAELO';
-- BRIGADEIRO CROCANTE M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 63 AND canal = 'Cliente' AND nome = 'BRIGADEIRO CROCANTE';
-- CEREJA M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 65 AND canal = 'Cliente' AND nome = 'CEREJA';
-- OVO MALTINE M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 67 AND canal = 'Cliente' AND nome = 'OVO MALTINE';
-- CAJU (CAMUFLADO) M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 69 AND canal = 'Cliente' AND nome = 'CAJU (CAMUFLADO)';
-- NOZES AO LEITE M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 71 AND canal = 'Cliente' AND nome = 'NOZES AO LEITE';
-- NOZES BRANCO M: R$ 2,40 -> R$ 2,60
UPDATE produtos SET preco = 'R$ 2,60', preco_numerico = 2.6, atualizado_em = datetime('now', 'localtime') WHERE id = 73 AND canal = 'Cliente' AND nome = 'NOZES BRANCO';
-- NAPOLITANO: R$ 2,60 -> R$ 3,50
UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime') WHERE id = 74 AND canal = 'Cliente' AND nome = 'NAPOLITANO';
-- BRANCO: R$ 2,60 -> R$ 3,50
UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime') WHERE id = 76 AND canal = 'Cliente' AND nome = 'BRANCO';
-- MESCLADO: R$ 2,60 -> R$ 3,50
UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime') WHERE id = 77 AND canal = 'Cliente' AND nome = 'MESCLADO';
-- AO LEITE (COPINHO DE COLHER): R$ 2,60 -> R$ 3,50
UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime') WHERE id = 78 AND canal = 'Cliente' AND nome = 'AO LEITE (COPINHO DE COLHER)';
-- MINI MAÇÃ CARAMELIZADA: R$ 2,60 -> R$ 4,00
UPDATE produtos SET preco = 'R$ 4,00', preco_numerico = 4, atualizado_em = datetime('now', 'localtime') WHERE id = 79 AND canal = 'Cliente' AND nome = 'MINI MAÇÃ CARAMELIZADA';
-- HELLO KITTY: R$ 2,50 -> R$ 3,00
UPDATE produtos SET preco = 'R$ 3,00', preco_numerico = 3, atualizado_em = datetime('now', 'localtime') WHERE id = 90 AND canal = 'Cliente' AND nome = 'HELLO KITTY';
-- GALINHA: R$ 2,50 -> R$ 3,00
UPDATE produtos SET preco = 'R$ 3,00', preco_numerico = 3, atualizado_em = datetime('now', 'localtime') WHERE id = 91 AND canal = 'Cliente' AND nome = 'GALINHA';
-- PINTINHO: R$ 2,50 -> R$ 3,00
UPDATE produtos SET preco = 'R$ 3,00', preco_numerico = 3, atualizado_em = datetime('now', 'localtime') WHERE id = 93 AND canal = 'Cliente' AND nome = 'PINTINHO';
-- CENTOPEIA: R$ 2,50 -> R$ 3,00
UPDATE produtos SET preco = 'R$ 3,00', preco_numerico = 3, atualizado_em = datetime('now', 'localtime') WHERE id = 96 AND canal = 'Cliente' AND nome = 'CENTOPEIA';
-- GELEIA DE MARACUJA (MINI TRUFA): R$ 3,00 -> R$ 2,90
UPDATE produtos SET preco = 'R$ 2,90', preco_numerico = 2.9, atualizado_em = datetime('now', 'localtime') WHERE id = 98 AND canal = 'Cliente' AND nome = 'GELEIA DE MARACUJA (MINI TRUFA)';
-- GELEIA DE MORANGO (MINI TRUFA): R$ 3,00 -> R$ 2,90
UPDATE produtos SET preco = 'R$ 2,90', preco_numerico = 2.9, atualizado_em = datetime('now', 'localtime') WHERE id = 99 AND canal = 'Cliente' AND nome = 'GELEIA DE MORANGO (MINI TRUFA)';
-- COCO (MINI TRUFA): R$ 3,00 -> R$ 2,90
UPDATE produtos SET preco = 'R$ 2,90', preco_numerico = 2.9, atualizado_em = datetime('now', 'localtime') WHERE id = 100 AND canal = 'Cliente' AND nome = 'COCO (MINI TRUFA)';
-- CHOCOLATE BRANCO (MINI TRUFA): R$ 3,00 -> R$ 2,90
UPDATE produtos SET preco = 'R$ 2,90', preco_numerico = 2.9, atualizado_em = datetime('now', 'localtime') WHERE id = 101 AND canal = 'Cliente' AND nome = 'CHOCOLATE BRANCO (MINI TRUFA)';
-- AO LEITE (MINI TRUFA): R$ 3,00 -> R$ 2,90
UPDATE produtos SET preco = 'R$ 2,90', preco_numerico = 2.9, atualizado_em = datetime('now', 'localtime') WHERE id = 102 AND canal = 'Cliente' AND nome = 'AO LEITE (MINI TRUFA)';
-- NOZES (MINI TRUFA): R$ 3,00 -> R$ 2,90
UPDATE produtos SET preco = 'R$ 2,90', preco_numerico = 2.9, atualizado_em = datetime('now', 'localtime') WHERE id = 103 AND canal = 'Cliente' AND nome = 'NOZES (MINI TRUFA)';
-- AMARULA (MINI TRUFA): R$ 3,00 -> R$ 2,90
UPDATE produtos SET preco = 'R$ 2,90', preco_numerico = 2.9, atualizado_em = datetime('now', 'localtime') WHERE id = 104 AND canal = 'Cliente' AND nome = 'AMARULA (MINI TRUFA)';
-- AVELÃ: R$ 3,00 -> R$ 2,90
UPDATE produtos SET preco = 'R$ 2,90', preco_numerico = 2.9, atualizado_em = datetime('now', 'localtime') WHERE id = 105 AND canal = 'Cliente' AND nome = 'AVELÃ';
-- NOZES (TRUFA): R$ 4,80 -> R$ 5,50
UPDATE produtos SET preco = 'R$ 5,50', preco_numerico = 5.5, atualizado_em = datetime('now', 'localtime') WHERE id = 106 AND canal = 'Cliente' AND nome = 'NOZES (TRUFA)';
-- GELEIA DE MORANGO (TRUFA): R$ 4,80 -> R$ 5,50
UPDATE produtos SET preco = 'R$ 5,50', preco_numerico = 5.5, atualizado_em = datetime('now', 'localtime') WHERE id = 107 AND canal = 'Cliente' AND nome = 'GELEIA DE MORANGO (TRUFA)';
-- GELEIA DE MARACUJA (TRUFA): R$ 4,80 -> R$ 5,50
UPDATE produtos SET preco = 'R$ 5,50', preco_numerico = 5.5, atualizado_em = datetime('now', 'localtime') WHERE id = 108 AND canal = 'Cliente' AND nome = 'GELEIA DE MARACUJA (TRUFA)';
-- AO LEITE (TRUFA): R$ 4,80 -> R$ 5,50
UPDATE produtos SET preco = 'R$ 5,50', preco_numerico = 5.5, atualizado_em = datetime('now', 'localtime') WHERE id = 109 AND canal = 'Cliente' AND nome = 'AO LEITE (TRUFA)';
-- CHOCOLATE BRANCO (TRUFA): R$ 4,80 -> R$ 5,50
UPDATE produtos SET preco = 'R$ 5,50', preco_numerico = 5.5, atualizado_em = datetime('now', 'localtime') WHERE id = 110 AND canal = 'Cliente' AND nome = 'CHOCOLATE BRANCO (TRUFA)';
-- 75% CACAU: R$ 4,80 -> R$ 5,50
UPDATE produtos SET preco = 'R$ 5,50', preco_numerico = 5.5, atualizado_em = datetime('now', 'localtime') WHERE id = 111 AND canal = 'Cliente' AND nome = '75% CACAU';
-- AMARULA (TRUFA): R$ 4,80 -> R$ 5,50
UPDATE produtos SET preco = 'R$ 5,50', preco_numerico = 5.5, atualizado_em = datetime('now', 'localtime') WHERE id = 112 AND canal = 'Cliente' AND nome = 'AMARULA (TRUFA)';
-- CAFÉ (TRUFA): R$ 4,80 -> R$ 5,50
UPDATE produtos SET preco = 'R$ 5,50', preco_numerico = 5.5, atualizado_em = datetime('now', 'localtime') WHERE id = 113 AND canal = 'Cliente' AND nome = 'CAFÉ (TRUFA)';
-- UVA BRANCO: R$ 2,60 -> R$ 2,50
UPDATE produtos SET preco = 'R$ 2,50', preco_numerico = 2.5, atualizado_em = datetime('now', 'localtime') WHERE id = 114 AND canal = 'Cliente' AND nome = 'UVA BRANCO';
-- MORANGO BRANCO (COPINHO TRUFADO): R$ 2,60 -> R$ 2,50
UPDATE produtos SET preco = 'R$ 2,50', preco_numerico = 2.5, atualizado_em = datetime('now', 'localtime') WHERE id = 115 AND canal = 'Cliente' AND nome = 'MORANGO BRANCO (COPINHO TRUFADO)';
-- ROSADO: R$ 2,60 -> R$ 2,50
UPDATE produtos SET preco = 'R$ 2,50', preco_numerico = 2.5, atualizado_em = datetime('now', 'localtime') WHERE id = 116 AND canal = 'Cliente' AND nome = 'ROSADO';
-- COCO (COPINHO TRUFADO): R$ 2,60 -> R$ 2,50
UPDATE produtos SET preco = 'R$ 2,50', preco_numerico = 2.5, atualizado_em = datetime('now', 'localtime') WHERE id = 117 AND canal = 'Cliente' AND nome = 'COCO (COPINHO TRUFADO)';
-- NOZES (COPINHO TRUFADO): R$ 2,60 -> R$ 2,50
UPDATE produtos SET preco = 'R$ 2,50', preco_numerico = 2.5, atualizado_em = datetime('now', 'localtime') WHERE id = 118 AND canal = 'Cliente' AND nome = 'NOZES (COPINHO TRUFADO)';
-- CASTANHA: R$ 2,60 -> R$ 2,50
UPDATE produtos SET preco = 'R$ 2,50', preco_numerico = 2.5, atualizado_em = datetime('now', 'localtime') WHERE id = 119 AND canal = 'Cliente' AND nome = 'CASTANHA';
-- CEREJA BRANCO: R$ 2,60 -> R$ 2,50
UPDATE produtos SET preco = 'R$ 2,50', preco_numerico = 2.5, atualizado_em = datetime('now', 'localtime') WHERE id = 120 AND canal = 'Cliente' AND nome = 'CEREJA BRANCO';
-- CAFÉ (COPINHO TRUFADO): R$ 2,60 -> R$ 2,50
UPDATE produtos SET preco = 'R$ 2,50', preco_numerico = 2.5, atualizado_em = datetime('now', 'localtime') WHERE id = 121 AND canal = 'Cliente' AND nome = 'CAFÉ (COPINHO TRUFADO)';
-- PISTACHE: R$ 3,00 -> R$ 3,50
UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime') WHERE id = 122 AND canal = 'Cliente' AND nome = 'PISTACHE';
-- BRIGADEIRO MEIO AMARGO: R$ 3,00 -> R$ 3,50
UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime') WHERE id = 123 AND canal = 'Cliente' AND nome = 'BRIGADEIRO MEIO AMARGO';
-- BRIGADEIRO BRANCO: R$ 3,00 -> R$ 3,50
UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime') WHERE id = 124 AND canal = 'Cliente' AND nome = 'BRIGADEIRO BRANCO';
-- BRIGADEIRO AO LEITE: R$ 3,00 -> R$ 3,50
UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime') WHERE id = 125 AND canal = 'Cliente' AND nome = 'BRIGADEIRO AO LEITE';
-- CASADINHO SEM LACTOSE P: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 129 AND canal = 'Cliente' AND nome = 'CASADINHO SEM LACTOSE';
-- CAJU SEM LACTOSE P: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 131 AND canal = 'Cliente' AND nome = 'CAJU SEM LACTOSE';
-- BRIGADEIRO SEM LACTOSE P: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 133 AND canal = 'Cliente' AND nome = 'BRIGADEIRO SEM LACTOSE';
-- NOZES SEM LACTOSE P: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 135 AND canal = 'Cliente' AND nome = 'NOZES SEM LACTOSE';
-- BEIJINHO SEM LACTOSE P: R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 137 AND canal = 'Cliente' AND nome = 'BEIJINHO SEM LACTOSE';
-- CASADINHO SEM LACTOSE M: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 130 AND canal = 'Cliente' AND nome = 'CASADINHO SEM LACTOSE';
-- CAJU SEM LACTOSE M: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 132 AND canal = 'Cliente' AND nome = 'CAJU SEM LACTOSE';
-- BRIGADEIRO SEM LACTOSE M: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 134 AND canal = 'Cliente' AND nome = 'BRIGADEIRO SEM LACTOSE';
-- NOZES SEM LACTOSE M: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 136 AND canal = 'Cliente' AND nome = 'NOZES SEM LACTOSE';
-- BEIJINHO SEM LACTOSE M: R$ 2,50 -> R$ 2,70
UPDATE produtos SET preco = 'R$ 2,70', preco_numerico = 2.7, atualizado_em = datetime('now', 'localtime') WHERE id = 138 AND canal = 'Cliente' AND nome = 'BEIJINHO SEM LACTOSE';
-- AMENDOIM: R$ 4,50 -> R$ 5,00
UPDATE produtos SET preco = 'R$ 5,00', preco_numerico = 5, atualizado_em = datetime('now', 'localtime') WHERE id = 139 AND canal = 'Cliente' AND nome = 'AMENDOIM';
-- NOZES DIET: R$ 4,50 -> R$ 5,00
UPDATE produtos SET preco = 'R$ 5,00', preco_numerico = 5, atualizado_em = datetime('now', 'localtime') WHERE id = 140 AND canal = 'Cliente' AND nome = 'NOZES DIET';
-- AO LEITE DIET: R$ 4,50 -> R$ 5,00
UPDATE produtos SET preco = 'R$ 5,00', preco_numerico = 5, atualizado_em = datetime('now', 'localtime') WHERE id = 141 AND canal = 'Cliente' AND nome = 'AO LEITE DIET';
-- COCO DIET: R$ 4,50 -> R$ 5,00
UPDATE produtos SET preco = 'R$ 5,00', preco_numerico = 5, atualizado_em = datetime('now', 'localtime') WHERE id = 142 AND canal = 'Cliente' AND nome = 'COCO DIET';

-- ======== SALGADOS (Catálogo de salgados 2027) ========
-- MINI PASTÉIS DE FORNO (Carne): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 251 AND canal = 'Cliente' AND nome = 'MINI PASTÉIS DE FORNO (Carne)';
-- MINI PASTÉIS DE FORNO (Frango e requeijão): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 252 AND canal = 'Cliente' AND nome = 'MINI PASTÉIS DE FORNO (Frango e requeijão)';
-- MINI PASTÉIS DE FORNO (Frango e palmito): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 253 AND canal = 'Cliente' AND nome = 'MINI PASTÉIS DE FORNO (Frango e palmito)';
-- MINI PASTÉIS DE FORNO (Palmito): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 254 AND canal = 'Cliente' AND nome = 'MINI PASTÉIS DE FORNO (Palmito)';
-- MINI EMPADAS (Carne): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 255 AND canal = 'Cliente' AND nome = 'MINI EMPADAS (Carne)';
-- MINI EMPADAS (Frango): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 256 AND canal = 'Cliente' AND nome = 'MINI EMPADAS (Frango)';
-- MINI EMPADAS (Palmito): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 257 AND canal = 'Cliente' AND nome = 'MINI EMPADAS (Palmito)';
-- MINI QUICHES (Calabresa): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 258 AND canal = 'Cliente' AND nome = 'MINI QUICHES (Calabresa)';
-- MINI QUICHES (Queijo): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 259 AND canal = 'Cliente' AND nome = 'MINI QUICHES (Queijo)';
-- MINI QUICHES (Alho poró): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 260 AND canal = 'Cliente' AND nome = 'MINI QUICHES (Alho poró)';
-- MINI QUICHES (Tomate seco): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 261 AND canal = 'Cliente' AND nome = 'MINI QUICHES (Tomate seco)';
-- MINI QUICHES (Frango): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 262 AND canal = 'Cliente' AND nome = 'MINI QUICHES (Frango)';
-- MINI TROUXINHAS (Palmito): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 265 AND canal = 'Cliente' AND nome = 'MINI TROUXINHAS (Palmito)';
-- MINI TROUXINHAS (Carne): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 266 AND canal = 'Cliente' AND nome = 'MINI TROUXINHAS (Carne)';
-- MINI TROUXINHAS (Frango): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 267 AND canal = 'Cliente' AND nome = 'MINI TROUXINHAS (Frango)';
-- MINI TROUXINHAS (Calabresa): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 268 AND canal = 'Cliente' AND nome = 'MINI TROUXINHAS (Calabresa)';
-- MINI TROUXINHAS (Milho): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 269 AND canal = 'Cliente' AND nome = 'MINI TROUXINHAS (Milho)';
-- MINI DELÍCIA (Frango): R$ 1,50 -> R$ 1,60
UPDATE produtos SET preco = 'R$ 1,60', preco_numerico = 1.6, atualizado_em = datetime('now', 'localtime') WHERE id = 270 AND canal = 'Cliente' AND nome = 'MINI DELÍCIA (Frango)';
-- MINI FOLHADOS (Presunto e queijo): R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 263 AND canal = 'Cliente' AND nome = 'MINI FOLHADOS (Presunto e queijo)';
-- MINI FOLHADOS (Frango): R$ 2,00 -> R$ 2,20
UPDATE produtos SET preco = 'R$ 2,20', preco_numerico = 2.2, atualizado_em = datetime('now', 'localtime') WHERE id = 264 AND canal = 'Cliente' AND nome = 'MINI FOLHADOS (Frango)';
-- MINI HAMBÚRGUER (Carne, alface, creme de tomate seco e queijo): R$ 8,00 -> R$ 8,90
UPDATE produtos SET preco = 'R$ 8,90', preco_numerico = 8.9, atualizado_em = datetime('now', 'localtime') WHERE id = 271 AND canal = 'Cliente' AND nome = 'MINI HAMBÚRGUER (Carne, alface, creme de tomate seco e queijo)';
-- BARQUETES (Frango e picles): R$ 1,90 -> R$ 2,00
UPDATE produtos SET preco = 'R$ 2,00', preco_numerico = 2, atualizado_em = datetime('now', 'localtime') WHERE id = 273 AND canal = 'Cliente' AND nome = 'BARQUETES (Frango e picles)';
-- MINI CROSSANT (Creme de tomate seco, queijo e peito de peru): R$ 3,00 -> R$ 3,50
UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime') WHERE id = 274 AND canal = 'Cliente' AND nome = 'MINI CROSSANT (Creme de tomate seco, queijo e peito de peru)';
-- MINI SANDUICHE (Frango): R$ 2,00 -> R$ 2,25
UPDATE produtos SET preco = 'R$ 2,25', preco_numerico = 2.25, atualizado_em = datetime('now', 'localtime') WHERE id = 276 AND canal = 'Cliente' AND nome = 'MINI SANDUICHE (Frango)';
-- MINI PIZZA (calabresa): R$ 5,50 -> R$ 6,00
UPDATE produtos SET preco = 'R$ 6,00', preco_numerico = 6, atualizado_em = datetime('now', 'localtime') WHERE id = 277 AND canal = 'Cliente' AND nome = 'MINI PIZZA (calabresa)';
-- EMPADAS (Palmito e requeijão): R$ 9,50 -> R$ 10,50
UPDATE produtos SET preco = 'R$ 10,50', preco_numerico = 10.5, atualizado_em = datetime('now', 'localtime') WHERE id = 278 AND canal = 'Cliente' AND nome = 'EMPADAS (Palmito e requeijão)';
-- EMPADAS (Frango e requeijão): R$ 9,50 -> R$ 10,50
UPDATE produtos SET preco = 'R$ 10,50', preco_numerico = 10.5, atualizado_em = datetime('now', 'localtime') WHERE id = 279 AND canal = 'Cliente' AND nome = 'EMPADAS (Frango e requeijão)';
-- EMPADAS (Frango e palmito): R$ 9,50 -> R$ 10,50
UPDATE produtos SET preco = 'R$ 10,50', preco_numerico = 10.5, atualizado_em = datetime('now', 'localtime') WHERE id = 280 AND canal = 'Cliente' AND nome = 'EMPADAS (Frango e palmito)';
-- EMPADAS (Frango, palmito e requeijão): R$ 9,50 -> R$ 10,50
UPDATE produtos SET preco = 'R$ 10,50', preco_numerico = 10.5, atualizado_em = datetime('now', 'localtime') WHERE id = 281 AND canal = 'Cliente' AND nome = 'EMPADAS (Frango, palmito e requeijão)';
-- EMPADAS (Carne e requeijão): R$ 9,50 -> R$ 10,50
UPDATE produtos SET preco = 'R$ 10,50', preco_numerico = 10.5, atualizado_em = datetime('now', 'localtime') WHERE id = 282 AND canal = 'Cliente' AND nome = 'EMPADAS (Carne e requeijão)';
-- QUICHES (Calabresa): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 284 AND canal = 'Cliente' AND nome = 'QUICHES (Calabresa)';
-- QUICHES (Queijo): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 286 AND canal = 'Cliente' AND nome = 'QUICHES (Queijo)';
-- QUICHES (Alho poró): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 287 AND canal = 'Cliente' AND nome = 'QUICHES (Alho poró)';
-- QUICHES (Tomate seco): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 288 AND canal = 'Cliente' AND nome = 'QUICHES (Tomate seco)';
-- QUICHES (Frango): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 289 AND canal = 'Cliente' AND nome = 'QUICHES (Frango)';
-- QUICHES (Queijo Gorgonzola e damasco): R$ 12,00 -> R$ 14,00
UPDATE produtos SET preco = 'R$ 14,00', preco_numerico = 14, atualizado_em = datetime('now', 'localtime') WHERE id = 291 AND canal = 'Cliente' AND nome = 'QUICHES (Queijo Gorgonzola e damasco)';
-- ASSADOS (Palmito e requeijão): R$ 11,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 293 AND canal = 'Cliente' AND nome = 'ASSADOS (Palmito e requeijão)';
-- ASSADOS (Frango e requeijão): R$ 11,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 294 AND canal = 'Cliente' AND nome = 'ASSADOS (Frango e requeijão)';
-- ASSADOS (Carne e requeijão): R$ 11,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 295 AND canal = 'Cliente' AND nome = 'ASSADOS (Carne e requeijão)';
-- ASSADOS (Brócolis e cheddar): R$ 11,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 296 AND canal = 'Cliente' AND nome = 'ASSADOS (Brócolis e cheddar)';
-- ASSADOS (Frango, palmito e requeijão): R$ 11,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 297 AND canal = 'Cliente' AND nome = 'ASSADOS (Frango, palmito e requeijão)';
-- ASSADOS (Calabresa e requeijão): R$ 11,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 298 AND canal = 'Cliente' AND nome = 'ASSADOS (Calabresa e requeijão)';
-- BAURUS (Frango): R$ 12,90 -> R$ 14,50
UPDATE produtos SET preco = 'R$ 14,50', preco_numerico = 14.5, atualizado_em = datetime('now', 'localtime') WHERE id = 307 AND canal = 'Cliente' AND nome = 'BAURUS (Frango)';
-- BAURUS (Linguiça Blumenau): R$ 12,90 -> R$ 14,50
UPDATE produtos SET preco = 'R$ 14,50', preco_numerico = 14.5, atualizado_em = datetime('now', 'localtime') WHERE id = 308 AND canal = 'Cliente' AND nome = 'BAURUS (Linguiça Blumenau)';
-- BAURUS (Presunto, queijo e tomate): R$ 12,90 -> R$ 14,50
UPDATE produtos SET preco = 'R$ 14,50', preco_numerico = 14.5, atualizado_em = datetime('now', 'localtime') WHERE id = 309 AND canal = 'Cliente' AND nome = 'BAURUS (Presunto, queijo e tomate)';
-- QUICHE (Alho poró): R$ 75,00 -> R$ 79,00
UPDATE produtos SET preco = 'R$ 79,00', preco_numerico = 79, atualizado_em = datetime('now', 'localtime') WHERE id = 318 AND canal = 'Cliente' AND nome = 'QUICHE (Alho poró)';
-- QUICHE (Queijo): R$ 75,00 -> R$ 79,00
UPDATE produtos SET preco = 'R$ 79,00', preco_numerico = 79, atualizado_em = datetime('now', 'localtime') WHERE id = 319 AND canal = 'Cliente' AND nome = 'QUICHE (Queijo)';
-- QUICHE (4 Palmito): R$ 75,00 -> R$ 79,00
UPDATE produtos SET preco = 'R$ 79,00', preco_numerico = 79, atualizado_em = datetime('now', 'localtime') WHERE id = 320 AND canal = 'Cliente' AND nome = 'QUICHE (4 Palmito)';
-- QUICHE (Tomate seco): R$ 75,00 -> R$ 79,00
UPDATE produtos SET preco = 'R$ 79,00', preco_numerico = 79, atualizado_em = datetime('now', 'localtime') WHERE id = 321 AND canal = 'Cliente' AND nome = 'QUICHE (Tomate seco)';
-- QUICHE (Frango): R$ 75,00 -> R$ 79,00
UPDATE produtos SET preco = 'R$ 79,00', preco_numerico = 79, atualizado_em = datetime('now', 'localtime') WHERE id = 322 AND canal = 'Cliente' AND nome = 'QUICHE (Frango)';
-- QUICHE (Calabresa): R$ 75,00 -> R$ 79,00
UPDATE produtos SET preco = 'R$ 79,00', preco_numerico = 79, atualizado_em = datetime('now', 'localtime') WHERE id = 323 AND canal = 'Cliente' AND nome = 'QUICHE (Calabresa)';
-- MINI ASSADO SEM LACTOSE E SEM TRIGO (Carne): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 326 AND canal = 'Cliente' AND nome = 'MINI ASSADO SEM LACTOSE E SEM TRIGO (Carne)';
-- MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 327 AND canal = 'Cliente' AND nome = 'MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango)';
-- MINI ASSADO SEM LACTOSE E SEM TRIGO (Palmito): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 328 AND canal = 'Cliente' AND nome = 'MINI ASSADO SEM LACTOSE E SEM TRIGO (Palmito)';
-- MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango com palmito): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 329 AND canal = 'Cliente' AND nome = 'MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango com palmito)';
-- MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 330 AND canal = 'Cliente' AND nome = 'MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango)';
-- MINI ASSADO SEM LACTOSE E SEM TRIGO (Palmito): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 331 AND canal = 'Cliente' AND nome = 'MINI ASSADO SEM LACTOSE E SEM TRIGO (Palmito)';
-- MINI ASSADO SEM LACTOSE E SEM TRIGO (Carne): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 332 AND canal = 'Cliente' AND nome = 'MINI ASSADO SEM LACTOSE E SEM TRIGO (Carne)';
-- MINI QUICHE SEM LACTOSE E SEM TRIGO (Alho poró): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 333 AND canal = 'Cliente' AND nome = 'MINI QUICHE SEM LACTOSE E SEM TRIGO (Alho poró)';
-- MINI QUICHE SEM LACTOSE E SEM TRIGO (Calabresa): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 334 AND canal = 'Cliente' AND nome = 'MINI QUICHE SEM LACTOSE E SEM TRIGO (Calabresa)';
-- MINI QUICHE SEM LACTOSE E SEM TRIGO (Frango): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 335 AND canal = 'Cliente' AND nome = 'MINI QUICHE SEM LACTOSE E SEM TRIGO (Frango)';
-- MINI QUICHE SEM LACTOSE E SEM TRIGO (Tomate seco): R$ 1,70 -> R$ 1,90
UPDATE produtos SET preco = 'R$ 1,90', preco_numerico = 1.9, atualizado_em = datetime('now', 'localtime') WHERE id = 336 AND canal = 'Cliente' AND nome = 'MINI QUICHE SEM LACTOSE E SEM TRIGO (Tomate seco)';
-- QUICHE SEM LACTOSE E SEM TRIGO (Alho poró) - porção: R$ 12,00 -> R$ 14,00
UPDATE produtos SET preco = 'R$ 14,00', preco_numerico = 14, atualizado_em = datetime('now', 'localtime') WHERE id = 337 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Alho poró) - porção';
-- QUICHE SEM LACTOSE E SEM TRIGO (Brócolis) - porção: R$ 12,00 -> R$ 14,00
UPDATE produtos SET preco = 'R$ 14,00', preco_numerico = 14, atualizado_em = datetime('now', 'localtime') WHERE id = 338 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Brócolis) - porção';
-- QUICHE SEM LACTOSE E SEM TRIGO (Calabresa) - porção: R$ 12,00 -> R$ 14,00
UPDATE produtos SET preco = 'R$ 14,00', preco_numerico = 14, atualizado_em = datetime('now', 'localtime') WHERE id = 339 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Calabresa) - porção';
-- QUICHE SEM LACTOSE E SEM TRIGO (Frango) - porção: R$ 12,00 -> R$ 14,00
UPDATE produtos SET preco = 'R$ 14,00', preco_numerico = 14, atualizado_em = datetime('now', 'localtime') WHERE id = 340 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Frango) - porção';
-- QUICHE SEM LACTOSE E SEM TRIGO (Palmito) - porção: R$ 12,00 -> R$ 14,00
UPDATE produtos SET preco = 'R$ 14,00', preco_numerico = 14, atualizado_em = datetime('now', 'localtime') WHERE id = 341 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Palmito) - porção';
-- QUICHE SEM LACTOSE E SEM TRIGO (Tomate seco) - porção: R$ 12,00 -> R$ 14,00
UPDATE produtos SET preco = 'R$ 14,00', preco_numerico = 14, atualizado_em = datetime('now', 'localtime') WHERE id = 342 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Tomate seco) - porção';
-- EMPADA SEM LACTOSE E SEM TRIGO (Carne): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 343 AND canal = 'Cliente' AND nome = 'EMPADA SEM LACTOSE E SEM TRIGO (Carne)';
-- EMPADA SEM LACTOSE E SEM TRIGO (Frango): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 344 AND canal = 'Cliente' AND nome = 'EMPADA SEM LACTOSE E SEM TRIGO (Frango)';
-- EMPADA SEM LACTOSE E SEM TRIGO (Frango com Palmito): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 345 AND canal = 'Cliente' AND nome = 'EMPADA SEM LACTOSE E SEM TRIGO (Frango com Palmito)';
-- EMPADA SEM LACTOSE E SEM TRIGO (Palmito): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 346 AND canal = 'Cliente' AND nome = 'EMPADA SEM LACTOSE E SEM TRIGO (Palmito)';
-- ASSADO SEM LACTOSE E SEM TRIGO (Carne): R$ 11,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 347 AND canal = 'Cliente' AND nome = 'ASSADO SEM LACTOSE E SEM TRIGO (Carne)';
-- ASSADO SEM LACTOSE E SEM TRIGO (Frango): R$ 11,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 348 AND canal = 'Cliente' AND nome = 'ASSADO SEM LACTOSE E SEM TRIGO (Frango)';
-- ASSADO SEM LACTOSE E SEM TRIGO (Palmito): R$ 11,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 349 AND canal = 'Cliente' AND nome = 'ASSADO SEM LACTOSE E SEM TRIGO (Palmito)';
-- ASSADO SEM LACTOSE E SEM TRIGO (Frango e palmito): R$ 11,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 350 AND canal = 'Cliente' AND nome = 'ASSADO SEM LACTOSE E SEM TRIGO (Frango e palmito)';
-- QUICHE SEM LACTOSE E SEM TRIGO (Alho poró) - kg: R$ 79,00 -> R$ 85,00
UPDATE produtos SET preco = 'R$ 85,00', preco_numerico = 85, atualizado_em = datetime('now', 'localtime') WHERE id = 351 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Alho poró) - kg';
-- QUICHE SEM LACTOSE E SEM TRIGO (Brócolis) - kg: R$ 79,00 -> R$ 85,00
UPDATE produtos SET preco = 'R$ 85,00', preco_numerico = 85, atualizado_em = datetime('now', 'localtime') WHERE id = 352 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Brócolis) - kg';
-- QUICHE SEM LACTOSE E SEM TRIGO (Calabresa) - kg: R$ 79,00 -> R$ 85,00
UPDATE produtos SET preco = 'R$ 85,00', preco_numerico = 85, atualizado_em = datetime('now', 'localtime') WHERE id = 353 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Calabresa) - kg';
-- QUICHE SEM LACTOSE E SEM TRIGO (Frango) - kg: R$ 79,00 -> R$ 85,00
UPDATE produtos SET preco = 'R$ 85,00', preco_numerico = 85, atualizado_em = datetime('now', 'localtime') WHERE id = 354 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Frango) - kg';
-- QUICHE SEM LACTOSE E SEM TRIGO (Palmito) - kg: R$ 79,00 -> R$ 85,00
UPDATE produtos SET preco = 'R$ 85,00', preco_numerico = 85, atualizado_em = datetime('now', 'localtime') WHERE id = 355 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Palmito) - kg';
-- QUICHE SEM LACTOSE E SEM TRIGO (Tomate seco) - kg: R$ 79,00 -> R$ 85,00
UPDATE produtos SET preco = 'R$ 85,00', preco_numerico = 85, atualizado_em = datetime('now', 'localtime') WHERE id = 356 AND canal = 'Cliente' AND nome = 'QUICHE SEM LACTOSE E SEM TRIGO (Tomate seco) - kg';

-- ======== LINHA PRESENTE (Linha Presente 2027) ========
-- BARRA DE CHOCOLATE GOLD (300g): R$ 49,00 -> R$ 54,00
UPDATE produtos SET preco = 'R$ 54,00', preco_numerico = 54, atualizado_em = datetime('now', 'localtime') WHERE id = 386 AND canal = 'Cliente' AND nome = 'BARRA DE CHOCOLATE GOLD (300g)';
-- BARRA DE CHOCOLATE (30g): R$ 6,00 -> R$ 7,00
UPDATE produtos SET preco = 'R$ 7,00', preco_numerico = 7, atualizado_em = datetime('now', 'localtime') WHERE id = 387 AND canal = 'Cliente' AND nome = 'BARRA DE CHOCOLATE (30g)';
-- BARRA DE CHOCOLATE FELICITAÇÕES (65g): R$ 10,00 -> R$ 13,50
UPDATE produtos SET preco = 'R$ 13,50', preco_numerico = 13.5, atualizado_em = datetime('now', 'localtime') WHERE id = 388 AND canal = 'Cliente' AND nome = 'BARRA DE CHOCOLATE FELICITAÇÕES (65g)';
-- BARRA DE CHOCOLATE (50g): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 389 AND canal = 'Cliente' AND nome = 'BARRA DE CHOCOLATE (50g)';
-- ALFAJOR (80g): R$ 8,00 -> R$ 8,50
UPDATE produtos SET preco = 'R$ 8,50', preco_numerico = 8.5, atualizado_em = datetime('now', 'localtime') WHERE id = 391 AND canal = 'Cliente' AND nome = 'ALFAJOR (80g)';
-- CUP CAKE: R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 393 AND canal = 'Cliente' AND nome = 'CUP CAKE';
-- CUP CAKE: R$ 6,00 -> R$ 7,00
UPDATE produtos SET preco = 'R$ 7,00', preco_numerico = 7, atualizado_em = datetime('now', 'localtime') WHERE id = 394 AND canal = 'Cliente' AND nome = 'CUP CAKE';
-- DONUTS (90g): R$ 7,70 -> R$ 8,50
UPDATE produtos SET preco = 'R$ 8,50', preco_numerico = 8.5, atualizado_em = datetime('now', 'localtime') WHERE id = 395 AND canal = 'Cliente' AND nome = 'DONUTS (90g)';
-- KIT KAT DA CASA (100g): R$ 14,00 -> R$ 16,00
UPDATE produtos SET preco = 'R$ 16,00', preco_numerico = 16, atualizado_em = datetime('now', 'localtime') WHERE id = 396 AND canal = 'Cliente' AND nome = 'KIT KAT DA CASA (100g)';
-- URSO DE CHOCOLATE (100g): R$ 20,00 -> R$ 21,00
UPDATE produtos SET preco = 'R$ 21,00', preco_numerico = 21, atualizado_em = datetime('now', 'localtime') WHERE id = 397 AND canal = 'Cliente' AND nome = 'URSO DE CHOCOLATE (100g)';
-- ALGODÃO DOCE: R$ 10,50 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 398 AND canal = 'Cliente' AND nome = 'ALGODÃO DOCE';
-- PIPOCA GOURMET (120g): R$ 12,00 -> R$ 14,00
UPDATE produtos SET preco = 'R$ 14,00', preco_numerico = 14, atualizado_em = datetime('now', 'localtime') WHERE id = 399 AND canal = 'Cliente' AND nome = 'PIPOCA GOURMET (120g)';
-- BISNAGA DE BRIGADEIRO (30g): R$ 9,60 -> R$ 10,50
UPDATE produtos SET preco = 'R$ 10,50', preco_numerico = 10.5, atualizado_em = datetime('now', 'localtime') WHERE id = 400 AND canal = 'Cliente' AND nome = 'BISNAGA DE BRIGADEIRO (30g)';
-- BISNAGA DE BRIGADEIRO (30g): R$ 10,50 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 401 AND canal = 'Cliente' AND nome = 'BISNAGA DE BRIGADEIRO (30g)';
-- PIRULITO (40g): R$ 11,00 -> R$ 12,00
UPDATE produtos SET preco = 'R$ 12,00', preco_numerico = 12, atualizado_em = datetime('now', 'localtime') WHERE id = 402 AND canal = 'Cliente' AND nome = 'PIRULITO (40g)';
-- TRUFAS: R$ 4,80 -> R$ 5,50
UPDATE produtos SET preco = 'R$ 5,50', preco_numerico = 5.5, atualizado_em = datetime('now', 'localtime') WHERE id = 404 AND canal = 'Cliente' AND nome = 'TRUFAS';
-- MINI TRUFAS: R$ 3,00 -> R$ 2,90
UPDATE produtos SET preco = 'R$ 2,90', preco_numerico = 2.9, atualizado_em = datetime('now', 'localtime') WHERE id = 405 AND canal = 'Cliente' AND nome = 'MINI TRUFAS';
-- TRUFAS DIET: R$ 4,50 -> R$ 5,00
UPDATE produtos SET preco = 'R$ 5,00', preco_numerico = 5, atualizado_em = datetime('now', 'localtime') WHERE id = 407 AND canal = 'Cliente' AND nome = 'TRUFAS DIET';
-- FUDGES: R$ 8,00 -> R$ 9,00
UPDATE produtos SET preco = 'R$ 9,00', preco_numerico = 9, atualizado_em = datetime('now', 'localtime') WHERE id = 409 AND canal = 'Cliente' AND nome = 'FUDGES';
-- DISCO DE AMENDOINS CROCANTES (200g): R$ 20,00 -> R$ 22,00
UPDATE produtos SET preco = 'R$ 22,00', preco_numerico = 22, atualizado_em = datetime('now', 'localtime') WHERE id = 412 AND canal = 'Cliente' AND nome = 'DISCO DE AMENDOINS CROCANTES (200g)';
-- TRUFA À FRANCESA: R$ 3,60 -> R$ 3,90
UPDATE produtos SET preco = 'R$ 3,90', preco_numerico = 3.9, atualizado_em = datetime('now', 'localtime') WHERE id = 415 AND canal = 'Cliente' AND nome = 'TRUFA À FRANCESA';
-- CAIXA DE DOCES: R$ 7,50 -> R$ 8,00
UPDATE produtos SET preco = 'R$ 8,00', preco_numerico = 8, atualizado_em = datetime('now', 'localtime') WHERE id = 416 AND canal = 'Cliente' AND nome = 'CAIXA DE DOCES';
-- CAIXA DE DOCES: R$ 20,00 -> R$ 16,00
UPDATE produtos SET preco = 'R$ 16,00', preco_numerico = 16, atualizado_em = datetime('now', 'localtime') WHERE id = 417 AND canal = 'Cliente' AND nome = 'CAIXA DE DOCES';
-- CAIXA DE DOCES: R$ 29,90 -> R$ 20,00
UPDATE produtos SET preco = 'R$ 20,00', preco_numerico = 20, atualizado_em = datetime('now', 'localtime') WHERE id = 418 AND canal = 'Cliente' AND nome = 'CAIXA DE DOCES';
-- CAIXA DE DOCES: R$ 32,90 -> R$ 29,90
UPDATE produtos SET preco = 'R$ 29,90', preco_numerico = 29.9, atualizado_em = datetime('now', 'localtime') WHERE id = 419 AND canal = 'Cliente' AND nome = 'CAIXA DE DOCES';
-- FLOR DE CHOCOLATE (a unidade): R$ 9,00 -> R$ 10,00
UPDATE produtos SET preco = 'R$ 10,00', preco_numerico = 10, atualizado_em = datetime('now', 'localtime') WHERE id = 421 AND canal = 'Cliente' AND nome = 'FLOR DE CHOCOLATE (a unidade)';
-- PALITOS SALGADOS (100g): R$ 12,50 -> R$ 14,00
UPDATE produtos SET preco = 'R$ 14,00', preco_numerico = 14, atualizado_em = datetime('now', 'localtime') WHERE id = 422 AND canal = 'Cliente' AND nome = 'PALITOS SALGADOS (100g)';
-- CAIXA BOLACHAS DECORADAS (160g): R$ 32,00 -> R$ 29,90
UPDATE produtos SET preco = 'R$ 29,90', preco_numerico = 29.9, atualizado_em = datetime('now', 'localtime') WHERE id = 423 AND canal = 'Cliente' AND nome = 'CAIXA BOLACHAS DECORADAS (160g)';
-- BOLACHA DECORADA (100g): R$ 12,00 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 424 AND canal = 'Cliente' AND nome = 'BOLACHA DECORADA (100g)';
-- POTE DE BOLACHA DECORADA (600g): R$ 90,00 -> R$ 89,90
UPDATE produtos SET preco = 'R$ 89,90', preco_numerico = 89.9, atualizado_em = datetime('now', 'localtime') WHERE id = 426 AND canal = 'Cliente' AND nome = 'POTE DE BOLACHA DECORADA (600g)';
-- BOLACHA ESPECIAL (100g): R$ 12,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 428 AND canal = 'Cliente' AND nome = 'BOLACHA ESPECIAL (100g)';
-- CASADINHO (100g): R$ 9,00 -> R$ 10,00
UPDATE produtos SET preco = 'R$ 10,00', preco_numerico = 10, atualizado_em = datetime('now', 'localtime') WHERE id = 430 AND canal = 'Cliente' AND nome = 'CASADINHO (100g)';
-- COOKIES DE GRANOLA (100g): R$ 9,00 -> R$ 10,00
UPDATE produtos SET preco = 'R$ 10,00', preco_numerico = 10, atualizado_em = datetime('now', 'localtime') WHERE id = 431 AND canal = 'Cliente' AND nome = 'COOKIES DE GRANOLA (100g)';
-- COOKIES DE CHOCOLATE (100g): R$ 10,00 -> R$ 11,50
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, atualizado_em = datetime('now', 'localtime') WHERE id = 432 AND canal = 'Cliente' AND nome = 'COOKIES DE CHOCOLATE (100g)';
-- CORAÇÃO COM DRÁGEAS (140g): R$ 18,00 -> R$ 21,50
UPDATE produtos SET preco = 'R$ 21,50', preco_numerico = 21.5, atualizado_em = datetime('now', 'localtime') WHERE id = 434 AND canal = 'Cliente' AND nome = 'CORAÇÃO COM DRÁGEAS (140g)';
-- DRÁGEAS DE CHOCOLATE (100g): R$ 11,50 -> R$ 12,50
UPDATE produtos SET preco = 'R$ 12,50', preco_numerico = 12.5, atualizado_em = datetime('now', 'localtime') WHERE id = 435 AND canal = 'Cliente' AND nome = 'DRÁGEAS DE CHOCOLATE (100g)';
-- CONE COM DRÁGEAS (100g): R$ 14,00 -> R$ 16,00
UPDATE produtos SET preco = 'R$ 16,00', preco_numerico = 16, atualizado_em = datetime('now', 'localtime') WHERE id = 436 AND canal = 'Cliente' AND nome = 'CONE COM DRÁGEAS (100g)';

-- ======== DOCES ESPECIAIS, BEM CASADO, BOMBOM SEM LACTOSE, PÃO DE MEL ========
-- Estes foram mexidos direto em produção (doces_especiais_revenda.sql, bem_casado.sql, doces_novos_revenda.sql,
-- precos_catalogo_normal_natal.sql), então o nome lá não é o do banco local: a conferência é por id/classe.
-- Coxinha de brigadeiro com morango, Coxinha de leite ninho com morango, Morango aberto, Figo: 4,00 -> 4,50
UPDATE produtos SET preco = 'R$ 4,50', preco_numerico = 4.5, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id IN (81, 84, 88, 89) AND canal = 'Cliente' AND catalogo = 'Doces';
-- Abacaxi com coco: 3,80 -> 4,00
UPDATE produtos SET preco = 'R$ 4,00', preco_numerico = 4, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id = 87 AND canal = 'Cliente' AND catalogo = 'Doces';
-- Morango ao leite M / Morango branco M: 3,90 -> 4,50
UPDATE produtos SET preco = 'R$ 4,50', preco_numerico = 4.5, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id IN (85, 86) AND canal = 'Cliente' AND catalogo = 'Doces';
-- Morango ao leite P / Morango branco P (tamanho festa): 2,70 -> 3,00
UPDATE produtos SET preco = 'R$ 3,00', preco_numerico = 3, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND classe = 'DOCES ESPECIAIS' AND tamanho = 'P' AND nome IN ('MORANGO AO LEITE', 'MORANGO BRANCO (DOCE ESPECIAL)');
-- Bem casado (nozes, doce de leite ou cenoura): 4,90 -> 5,50
UPDATE produtos SET preco = 'R$ 5,50', preco_numerico = 5.5, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id = 126 AND canal = 'Cliente' AND catalogo = 'Doces';
-- Bombom sem lactose: 5,00 -> 5,60
UPDATE produtos SET preco = 'R$ 5,60', preco_numerico = 5.6, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE canal = 'Cliente' AND catalogo = 'Doces' AND nome = 'BOMBOM SEM LACTOSE';
-- Pão de mel: 7,50 (continua 7,50; só garante)
UPDATE produtos SET preco = 'R$ 7,50', preco_numerico = 7.5, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id = 392 AND canal = 'Cliente' AND catalogo = 'Linha Presente';

-- ======== TORTA FLORESTA NEGRA SEM LACTOSE ========
-- TORTA FLORESTA NEGRA SEM LACTOSE SEM FARINHA DE TRIGO: o PDF diz "R$ 97,50,00 kg" (erro de digitação). Hoje: R$ 89,00.
-- Valor certo: 97,50 o kg.
UPDATE produtos SET preco = 'R$ 97,50', preco_numerico = 97.5, atualizado_em = datetime('now', 'localtime') WHERE id = 233 AND canal = 'Cliente' AND nome = 'TORTA FLORESTA NEGRA SEM LACTOSE SEM FARINHA DE TRIGO';

-- ======== CONFERÊNCIA ========
-- Produtos ativos de Cliente nos 5 catálogos que NÃO foram atualizados hoje (o esperado é só a lista de "fora do catálogo 2027").
SELECT id, catalogo, classe, nome, tamanho, preco FROM produtos WHERE canal = 'Cliente' AND ativo = 1 AND catalogo IN ('Bolos', 'Tortas', 'Doces', 'Salgados', 'Linha Presente') AND (atualizado_em IS NULL OR date(atualizado_em) <> date('now', 'localtime')) ORDER BY catalogo, classe, nome;
