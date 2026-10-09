# Relatório de cadastros conflitantes do catálogo

Gerado em 2026-10-09 a partir de uma cópia dos produtos do D1 de produção (rota `GET /api/admin/produtos/conflitos-variacao`). Total: **30** ocorrências.

Nada foi alterado no catálogo. Enquanto não houver decisão comercial, a API bloqueia a ambiguidade e pergunta ao cliente, em vez de escolher o primeiro cadastro. A correção deve vir numa migration própria (ex.: preencher `grupo_variacao`, `tipo_variacao` e `valor_variacao`, ou renomear/desativar cadastros).

## Mesmo nome com e sem tamanho (9)

O doce P/M/G e um "copinho" (sem tamanho) têm o mesmo nome. Pedido sem tamanho fica ambíguo; a API pergunta qual opção.

| Canal | Produto | Cadastros (id: tamanho, preço, classe / recheio) |
|---|---|---|
| Cliente | CASTANHA | 54: P, R$ 2,00, DOCES CAMUFLADOS<br>55: M, R$ 2,40, DOCES CAMUFLADOS<br>119: sem tamanho, R$ 2,60, COPINHO TRUFADO |
| Cliente | NAPOLITANO | 4: P, R$ 1,70, DOCES SIMPLES<br>5: M, R$ 1,90, DOCES SIMPLES<br>6: G, R$ 2,50, DOCES SIMPLES<br>74: sem tamanho, R$ 2,60, COPINHOS DE COLHER |
| Cliente | ROSADO | 13: P, R$ 1,70, DOCES SIMPLES<br>14: M, R$ 1,90, DOCES SIMPLES<br>15: G, R$ 2,50, DOCES SIMPLES<br>75: sem tamanho, R$ 2,60, COPINHOS DE COLHER<br>116: sem tamanho, R$ 2,60, COPINHO TRUFADO |
| Cliente | UVA BRANCO | 42: P, R$ 2,00, DOCES CAMUFLADOS<br>43: M, R$ 2,40, DOCES CAMUFLADOS<br>114: sem tamanho, R$ 2,60, COPINHO TRUFADO |
| Revenda | CASTANHA | 577: P, R$ 1,70, DOCES CAMUFLADOS<br>578: M, R$ 2,04, DOCES CAMUFLADOS<br>644: sem tamanho, R$ 2,55, COPINHO TRUFADO |
| Revenda | MARACUJA | 560: P, R$ 1,45, DOCES SIMPLES<br>561: M, R$ 1,62, DOCES SIMPLES<br>562: G, R$ 2,13, DOCES SIMPLES<br>648: sem tamanho, R$ 2,55, COPINHO TRUFADO |
| Revenda | NAPOLITANO | 527: P, R$ 1,45, DOCES SIMPLES<br>528: M, R$ 1,62, DOCES SIMPLES<br>529: G, R$ 2,13, DOCES SIMPLES<br>597: sem tamanho, R$ 2,55, COPINHOS DE COLHER |
| Revenda | ROSADO | 536: P, R$ 1,45, DOCES SIMPLES<br>537: M, R$ 1,62, DOCES SIMPLES<br>538: G, R$ 2,13, DOCES SIMPLES<br>598: sem tamanho, R$ 2,55, COPINHOS DE COLHER<br>641: sem tamanho, R$ 2,55, COPINHO TRUFADO |
| Revenda | UVA BRANCO | 565: P, R$ 1,70, DOCES CAMUFLADOS<br>566: M, R$ 2,04, DOCES CAMUFLADOS<br>639: sem tamanho, R$ 2,55, COPINHO TRUFADO |

## Variação sem coluna própria (3)

Vários cadastros com o mesmo nome, sem tamanho e com preços diferentes. A API pergunta a opção (pelo campo que os diferencia, ou pelo preço).

| Canal | Produto | Cadastros (id: tamanho, preço, classe / recheio) |
|---|---|---|
| Cliente | BISNAGA DE BRIGADEIRO (30g) | 400: sem tamanho, R$ 9,60, Linha Presente<br>401: sem tamanho, R$ 10,50, Linha Presente |
| Cliente | CAIXA DE DOCES | 416: sem tamanho, R$ 7,50, Linha Presente<br>417: sem tamanho, R$ 20,00, Linha Presente<br>418: sem tamanho, R$ 29,90, Linha Presente<br>419: sem tamanho, R$ 32,90, Linha Presente<br>420: sem tamanho, R$ 39,90, Linha Presente |
| Cliente | CUP CAKE | 393: sem tamanho, R$ 10,00, Linha Presente<br>394: sem tamanho, R$ 6,00, Linha Presente |

## Possível cadastro repetido (3)

Mesmo nome, mesmo preço e sem diferença visível. A API usa o de menor id (o preço é o mesmo).

| Canal | Produto | Cadastros (id: tamanho, preço, classe / recheio) |
|---|---|---|
| Cliente | MINI ASSADO SEM LACTOSE E SEM TRIGO (Carne) | 326: sem tamanho, R$ 1,70, Mini assados s/lac s/trigo<br>332: sem tamanho, R$ 1,70, Mini assados s/lac s/trigo |
| Cliente | MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango) | 327: sem tamanho, R$ 1,70, Mini assados s/lac s/trigo<br>330: sem tamanho, R$ 1,70, Mini assados s/lac s/trigo |
| Cliente | MINI ASSADO SEM LACTOSE E SEM TRIGO (Palmito) | 328: sem tamanho, R$ 1,70, Mini assados s/lac s/trigo<br>331: sem tamanho, R$ 1,70, Mini assados s/lac s/trigo |

## Tamanho escrito no nome (9)

O tamanho está no nome ("TORTA DECORADA P") e não há grupo_variacao. Pedido pelo nome base pede a opção.

| Canal | Produto | Cadastros (id: tamanho, preço, classe / recheio) |
|---|---|---|
| Cliente | CESTA PERSONALIZADA | 867: G, Consulte, CESTA PERSONALIZADA<br>866: M, Consulte, CESTA PERSONALIZADA<br>865: P, Consulte, CESTA PERSONALIZADA |
| Cliente | CUP CAKE | 159: sem tamanho, R$ 10,00, Bolos<br>160: sem tamanho, R$ 6,00, Bolos |
| Cliente | Embalagem - Cesta Gramado | 441: sem tamanho, R$ 60,00, Monte Seu Presente<br>440: sem tamanho, R$ 50,00, Monte Seu Presente |
| Cliente | Embalagem - Cesta Vime Redonda | 439: sem tamanho, R$ 30,00, Monte Seu Presente<br>438: sem tamanho, R$ 20,00, Monte Seu Presente |
| Cliente | MONTE SEU PRESENTE | 873: G, Consulte, Monte Seu Presente<br>872: M, Consulte, Monte Seu Presente<br>871: P, Consulte, Monte Seu Presente |
| Cliente | TORTA DECORADA | 861: G, Consulte, TORTAS DECORADAS<br>860: M, Consulte, TORTAS DECORADAS<br>859: P, Consulte, TORTAS DECORADAS |
| Revenda | CESTA PERSONALIZADA | 870: G, Consulte, CESTA PERSONALIZADA<br>869: M, Consulte, CESTA PERSONALIZADA<br>868: P, Consulte, CESTA PERSONALIZADA |
| Revenda | CUP CAKE | 471: sem tamanho, R$ 8,50, Bolos<br>472: sem tamanho, R$ 5,10, Bolos |
| Revenda | TORTA DECORADA | 864: G, Consulte, TORTAS DECORADAS<br>863: M, Consulte, TORTAS DECORADAS<br>862: P, Consulte, TORTAS DECORADAS |

## Tamanhos diferentes entre Cliente e Revenda (6)

O mesmo produto tem tamanhos diferentes em cada canal.

| Produto | Cliente | Revenda |
|---|---|---|
| BEIJINHO SEM LACTOSE | P, M | P, M, G |
| BRIGADEIRO SEM LACTOSE | P, M | P, M, G |
| CAJU SEM LACTOSE | P, M | P, M, G |
| CASADINHO SEM LACTOSE | P, M | P, M, G |
| NOZES SEM LACTOSE | P, M | P, M, G |
| PAÇOCA SEM LACTOSE | P, M | P, M, G |
