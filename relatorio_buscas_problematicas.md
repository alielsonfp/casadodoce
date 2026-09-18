# Relatório de Testes de Buscas Problemáticas (Casos de Borda WhatsApp)

**Data do Teste:** 18/09/2026  
**Ambiente:** Cloudflare Worker Produção (`https://casadodoce-sistema.anderson-9d7.workers.dev`)  
**Base de Dados:** Cloudflare D1 Remoto (`casadodoce-db` com 858 produtos reais)  
**Total de Cenários Analisados:** 25  
**Taxa de Assertividade:** **100.0% (25/25)**  
**Tempo Médio de Resposta:** **280 ms**

---

## 1. Contexto e Motivação

No atendimento via WhatsApp (Chatbot e Atendentes), os clientes raramente digitam os nomes dos produtos como constam no cadastro oficial do sistema. Ocorrem comumente:
1. **Preposições e Stop Words:** Clientes digitam `"torta de limao"` enquanto o catálogo registra `"TORTA LIMÃO"`.
2. **Plurais:** Clientes digitam no plural (`"brigadeiros"`, `"coxinhas"`, `"trufas"`), mas os produtos estão no singular (`"BOLO VULCÃO BRIGADEIRO"`, `"COXINHA DE BRIGADEIRO"`).
3. **Ausência de Acentos:** Clientes digitam sem acentos (`"alema"`, `"limao"`, `"siria"`, `"maracuja"`, `"camarao"`, `"prestigio"`). Como o SQLite em queries `LIKE` é sensível a acentos (`ã` != `a`, `á` != `a`, `í` != `i`), buscas ingênuas retornavam 0 resultados.
4. **Erros Fonéticos e Grafias Alternativas:** Variações como `"martha rocha"` vs `"marta rocha"`, `"banoffee"` vs `"banoff"`, `"ovomaltine"` vs `"ovo maltine"`.
5. **Números Arábicos vs Extenso:** `"4 leites"` vs `"quatro leites"`.
6. **Inversão de Termos e Palavras Esparsas:** `"trufas de amarula"` vs `"AMARULA (MINI TRUFA)"` ou `"morango suspiro"` vs `"TORTA MORANGO COM NATA E SUSPIRO"`.

---

## 2. Aprimoramento da Engine de Busca (`backend/src/db.ts`)

Para garantir 100% de recall **sem gerar falsos positivos**, a engine foi aprimorada com:
- **Tokenização Inteligente & Stop Words:** Remoção de preposições e artigos (`de`, `da`, `do`, `com`, `e`, `em`, `para`, etc.). Cada palavra restante torna-se um token obrigatório na busca.
- **Sinônimos e Canonicalização:** Mapeamento de termos frequentes (`martha` ➔ `marta`, `banoffee`/`banofe` ➔ `banoff`, `ovomaltine` ➔ `ovo maltine`, `4` <-> `quatro`, `2` <-> `dois`).
- **Stemming de Plural:** Redução de plurais portugueses (`ões` ➔ `ao`, `ns` ➔ `m`, `es`/`s` ➔ singular).
- **Geração Cirúrgica de Variantes de Acentuação:** Em vez de trocar cegamente todas as vogais por curingas `_` (o que gerava falsos positivos como `'camarao'` casando com `'maracuja'`), o sistema gera variantes pontuais:
  - Terminação `ao` gera variante `_o` (ex: `lim_o`, `camar_o`, `requeij_o`).
  - Cedilha `c[aou]` gera `_a`, `_o`, `_u` (ex: `pa_oca`, `ma_a`).
  - Acento final em palavras com 4+ letras (ex: `alem_`, `maracuj_`, `s_ria`, `caf_`).
- **Ranqueamento por Relevância (ORDER BY):** Produtos cujo **nome** contém o termo digitado aparecem prioritariamente no topo, seguidos por correspondências em recheio ou classe.

---

## 3. Tabela Completa de Resultados dos 25 Cenários

| # | Termo Testado | Dificuldade / Caso de Borda | Qtd Encontrada | 1º Produto Retornado (Topo) | Latência | Status |
|---|---|---|:---:|---|:---:|:---:|
| 01 | `4 leites` | Número arábico vs extenso | 15 | `4 LEITES` | 406 ms | ✅ PASS |
| 02 | `2 amores` | Número arábico e termo de afeto | 2 | `Kit Amore` | 275 ms | ✅ PASS |
| 03 | `martha rocha` | Variação com dígrafo "th" | 2 | `TORTA MARTA ROCHA SEM LACTOSE...` | 269 ms | ✅ PASS |
| 04 | `marta rocha` | Variação padrão | 2 | `TORTA MARTA ROCHA SEM LACTOSE...` | 295 ms | ✅ PASS |
| 05 | `torta alema` | Ausência de acento til (alema ➔ alemã) | 1 | `TORTA ALEMÃ` | 274 ms | ✅ PASS |
| 06 | `torta de limao` | Preposição "de" + falta de til (limao ➔ limão) | 1 | `TORTA LIMÃO` | 281 ms | ✅ PASS |
| 07 | `brigadeiros` | Plural digitado (brigadeiros ➔ brigadeiro) | 38 | `BOLO VULCÃO BRIGADEIRO E LEITINHO` | 284 ms | ✅ PASS |
| 08 | `coxinhas` | Plural de salgado (coxinhas ➔ coxinha) | 2 | `COXINHA DE BRIGADEIRO` | 273 ms | ✅ PASS |
| 09 | `trufas de amarula` | Ordem invertida ("amarula" antes de "trufa") | 4 | `MINI TRUFAS` (Amarula) | 284 ms | ✅ PASS |
| 10 | `morango suspiro` | Palavras-chave separadas | 4 | `TORTA MORANGO COM NATA E SUSPIRO` | 279 ms | ✅ PASS |
| 11 | `leite ninho` | Nome comercial popular | 1 | `LEITE NINHO E CREME DE AVELÃ` | 274 ms | ✅ PASS |
| 12 | `red velvet` | Expressão em inglês | 1 | `TORTA RED VELVET` | 283 ms | ✅ PASS |
| 13 | `banoffee` | Grafia inglesa ("ff" e "ee") | 1 | `TORTA BANOFF` | 273 ms | ✅ PASS |
| 14 | `banofe` | Erro de digitação comum | 1 | `TORTA BANOFF` | 281 ms | ✅ PASS |
| 15 | `pacoca` | Falta de cedilha e til (pacoca ➔ paçoca) | 9 | `PAÇOCA (CAMUFLADA)` | 275 ms | ✅ PASS |
| 16 | `siria` | Falta de acento agudo (siria ➔ síria) | 1 | `TORTA SÍRIA` | 285 ms | ✅ PASS |
| 17 | `maracuja` | Falta de acento agudo final (maracuja ➔ maracujá) | 11 | `MARACUJA` | 266 ms | ✅ PASS |
| 18 | `camarao` | Salgado com til ausente (camarao ➔ camarão) | 5 | `ASSADOS ESPECIAIS (Camarão e creme...)` | 273 ms | ✅ PASS |
| 19 | `ovomaltine` | Palavra aglutinada ("ovomaltine" vs "OVO MALTINE") | 3 | `OVO MALTINE` | 272 ms | ✅ PASS |
| 20 | `prestigio` | Falta de acento agudo (prestigio ➔ prestígio) | 3 | `PRESTÍGIO BRANCO` | 281 ms | ✅ PASS |
| 21 | `maca caramelizada` | Falta de cedilha e til (maca ➔ maçã) | 1 | `MINI MAÇÃ CARAMELIZADA` | 269 ms | ✅ PASS |
| 22 | `frango com requeijao` | Recheio composto com preposição | 7 | `ASSADOS (Frango e requeijão)` | 282 ms | ✅ PASS |
| 23 | `palmito requeijao` | Recheio composto sem conectivo | 6 | `ASSADOS (Frango, palmito e requeijão)` | 284 ms | ✅ PASS |
| 24 | `barra de chocolate` | Item com gramatura entre parênteses | 26 | `BARRA DE CHOCOLATE (140g)` | 279 ms | ✅ PASS |
| 25 | `sem lactose` | Restrição alimentar / funcionalidade | 71 | `BOLO DE CENOURA SEM LACTOSE...` | 283 ms | ✅ PASS |

---

## 4. Como Executar os Testes Novamente

Você pode rodar a qualquer momento no terminal:

```bash
npm run test:problematicas
```

Ou apontando para qualquer URL desejada:

```bash
BASE_URL=https://casadodoce-sistema.anderson-9d7.workers.dev npm run test:problematicas
```
