# VITRA — Auditoria geral de 07/12/2026

Escopo: código do main, dados cadastrados, árvore Git, geração de HTML de todos os cartões e relatórios, sintaxe dos oito arquivos JavaScript externos. Não houve releitura integral dos PDFs, teste autenticado em navegador ou aparelho. Os apontamentos de fonte abaixo reproduzem metadados existentes ou divergências observadas no cadastro, não substituem conferência do original.

## Integridade
- 41 áreas, 97 avaliações de campo, 155 titulações resumidas (130 com 1.289 medições por rua), 65 recepções próprias e uma externa, 565 avaliações de estoque.
- 74 PDFs de campo e 575 PDFs de estoque (565 principais + 10 versões anteriores), todos presentes e associados; nenhum nome duplicado ou órfão nas pastas de campo/estoque. Dois PDFs arquivados fora do cadastro não integram o total.
- Renderização automatizada de todos os registros aprovada; links de 74 PDFs de campo e 565 principais de estoque presentes no HTML gerado. Não equivale a download individual em navegador.
- Busca de estoque: filtros preservados, paginação e seleção de lotes corrigidas no commit `74fb1db299941e60a08c120be9be526dd6a13b5b`; teste de regressão em `971f685beaeb6436c336c993c51babfba580cdb5`. Dados originais preservados integralmente.

## Campo — pontos de conferência

| Área | Data | PDF | Registro de auditoria existente |
|---|---|---|---|
| 207A | 17/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1794918195200-pt_BR.pdf | O relatório registra Campesita 50%, Extra A 25% e Extra 20%, totalizando 95%. Conferir a diferença de 5 pontos percentuais sem alterar os resultados originais. |
| 307A | 18/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1796314852828-pt_BR.pdf | Campo 4.1 (baga dura) marcado como NÃO, embora as observações de 1.3 e 4.1 registrem grande quantidade e as páginas 6 e 7 contenham fotos desse dano. Tópico 5 anulado no questionário; observações e percentuais originais preservados. |
| 207B | 12/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1794589955401-pt_BR.pdf | Divergência registrada no PDF: potencial 80%, cálculo apresentado termina em 70%; conferir sem alterar valores originais. |
| 207B | 18/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1796314037304-pt_BR.pdf | O padrão Extra (2.4) menciona cachos ralos como característica do padrão, mas o campo 4.6 está marcado NÃO. A composição do potencial usa o termo exportação, não Extra A; mantida a redação original. |
| 307B | 23/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1795629696151-pt_BR.pdf | Cachos ralos descritos no padrão Extra, mas marcados como NÃO na seção de danos. |
| 306A | 23/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1795629707363-pt_BR.pdf | Cachos ralos descritos no padrão Extra, mas marcados como NÃO na seção de danos. |
| 303B | 23/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1795629682961-pt_BR.pdf | Cachos ralos descritos no padrão Extra, mas marcados como NÃO na seção de danos. |
| 301A | 24/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1795628563718-pt_BR.pdf | Cachos ralos descritos no padrão Extra, mas marcados como NÃO na seção de danos. |
| 301A | 04/12/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1796644163186-pt_BR.pdf | Extra 10% na seção 2.4 e 15% no fechamento da seção 5.1. Adotado 15% do fechamento, coerente com a soma de 100%; PDF original preservado. |
| 206A | 18/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1796314160009-pt_BR.pdf | Campo 3.5 (podridão) sem resposta. Tópico 5 marcado como anulado no questionário; preservadas as observações e os percentuais originais. |
| 206A | 24/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1795628553250-pt_BR.pdf | Cachos ralos descritos no padrão Extra, mas marcados como NÃO na seção de danos. |
| 206A | 04/12/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1796644038858-pt_BR.pdf | Potencial declarado de 70% preservado. A fórmula original (70% Campesita + 10% Extra A = 70%) apresenta divergência aritmética e de classificação. Conforme regra revisada pelo usuário, as classes são distintas e o aproveitamento não é automático. A composição anteriormente calculada de 50% Campesita + 20% Extra A é apenas uma possibilidade; composição exata não confirmada. |
| 308A | 25/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1795628332381-pt_BR.pdf | Cicatrizes e cachos ralos constam na descrição dos padrões Extra A e Extra, mas estão marcados como NÃO na seção de danos. |
| 301B | 23/11/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1795629689539-pt_BR.pdf | Cachos ralos descritos no padrão Extra, mas marcados como NÃO na seção de danos. |
| 308B | 04/12/2026 | ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1796644084171-pt_BR.pdf | Cachos ralos descritos no padrão Extra, mas marcados como NÃO na seção de danos. Mantida a classificação e não incluídos como dano confirmado. |

Outros registros históricos com Campesita, Extra A e Extra somando 100% e Exportação apresentada separadamente: 107A (21 dias), 108A (07 dias), 202A (07 dias), 202B (14 dias), 203A (dois registros de 07 dias) e 211B (14 dias). O nome do PDF não está associado a essas avaliações. Não é possível determinar sem a fonte se Exportação representa classificação independente ou indicador adicional. Preservar os valores. 306B, Arra 15, 19/11/2026: percentual Extra A não informado, arquivo `ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1795113298280-pt_BR.pdf`. Não completar por diferença.

## Estoque — divergências numéricas e amostragem já sinalizadas

- `AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1796213652960-pt_BR.pdf` — 30/11/2026; 307 A / 304 A; ARRA 15 / VITÓRIA; lote 28.692; pallet 22602419. Quantidade de caixas amostradas (2) diferente da quantidade avaliada (3).
- `AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1794935857740-pt_BR.pdf` — 16/11/2026; 110 B; SUGAR CRISP; lote 28.570; pallet 12606975/12606976. Caixa 2 aprovada apesar de danos críticos registrados (Bagas rachadas); conferir critério de aprovação. Foram declaradas cinco caixas amostradas, mas apenas quatro têm resultado; não existe resultado registrado para a quinta caixa.
- `AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1794487628560-pt_BR.pdf` — 01/10/2026; Arnóbio Roncalle de Castro Braga; TIMPSON; lote 27.936; pallet 12604920. Brix mínimo informado (14,00) difere da menor medição individual (0.00); preservar ambas para conferência. Brix médio calculado 13.72, abaixo da referência operacional de 15 para uvas brancas; conferir.

Dois registros com mesma área, data, lote, classificação e pallet, porém números de documento, horário e Brix distintos; não são duplicados comprovados e ambos foram mantidos:
- `AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1795107688272-pt_BR.pdf` — 17/11/2026; 110 B; SUGAR CRISP; lote 28.582; pallet 37596; documento 93590998; horário 12:52:15; Brix 17,74.
- `AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1795107709224-pt_BR.pdf` — 17/11/2026; 110 B; SUGAR CRISP; lote 28.582; pallet 37596; documento 93589062; horário 10:43:28; Brix 16,60.

## Estoque — 73 avaliações sem detalhamento individual cadastrado

Os PDFs estão vinculados. Não inventar dados nem tratar ausência de detalhamento como erro do documento. A complementação exige leitura de cada PDF.

| Data | Produtor | Variedade | Lote | PDF |
|---|---|---|---|---|
| 21/10/2026 | 211 B | ISIS | 28.169 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792683884789-pt_BR.pdf |
| 21/10/2026 | 109 B | SUGAR CRISP / VITÓRIA | 28.176 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684115955-pt_BR.pdf |
| 21/10/2026 | 106 B | VITÓRIA | 28.178 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684132821-pt_BR.pdf |
| 21/10/2026 | ELI BARBOSA DA SILVA | VITÓRIA | 28.185 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684267076-pt_BR.pdf |
| 21/10/2026 | 109 B | VITÓRIA / VITÓRIA | 28.177 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684275715-pt_BR.pdf |
| 21/10/2026 | Fazenda Agroforte | SUGAR CRISP | 28.181 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684280376-pt_BR.pdf |
| 21/10/2026 | ELI BARBOSA DA SILVA | VITÓRIA | 28.188 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684284787-pt_BR.pdf |
| 21/10/2026 | Fazenda Agroforte | SUGAR CRISP | 28.180 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684290523-pt_BR.pdf |
| 21/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.184 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684293814-pt_BR.pdf |
| 21/10/2026 | Fazenda Agroforte | SUGAR CRISP | 28.179 | ESTOQUE_2026-10-21_DOC_92932708_LOTE_28179.pdf |
| 21/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.183 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684450818-pt_BR.pdf |
| 21/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.168 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684462786-pt_BR.pdf |
| 21/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.166 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684468986-pt_BR.pdf |
| 21/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.182 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792684526008-pt_BR.pdf |
| 20/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.167 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599461454-pt_BR.pdf |
| 20/10/2026 | 107 B | SUGAR CRISP | 28.160 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599466970-pt_BR.pdf |
| 20/10/2026 | EUDES BARBOSA | SUGAR CRISP | 28.164 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599474770-pt_BR.pdf |
| 20/10/2026 | 107 B | SUGAR CRISP | 28.158 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599483088-pt_BR.pdf |
| 20/10/2026 | 106 B | VITÓRIA | 28.161 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599490632-pt_BR.pdf |
| 20/10/2026 | 107 B | SUGAR CRISP | 28.158 | ESTOQUE_2026-10-20_DOC_92906870_LOTE_28158.pdf |
| 20/10/2026 | FABIO PASSOS | AUTUMN CRISP | 28.149 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599523702-pt_BR.pdf |
| 20/10/2026 | 107 B | SUGAR CRISP | 28.160 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599528619-pt_BR.pdf |
| 20/10/2026 | 107 B / 106 B | SUGAR CRISP / VITÓRIA | 28.160 / 28.161 | ESTOQUE_2026-10-20_DOC_92901371_LOTES_28160-28161.pdf |
| 20/10/2026 | ELI BARBOSA DA SILVA | VITÓRIA | 28.165 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599542518-pt_BR.pdf |
| 20/10/2026 | EUDES BARBOSA | TIMPSON | 28.163 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599567686-pt_BR.pdf |
| 20/10/2026 | ELI BARBOSA DA SILVA | VITÓRIA | 28.097 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599572508-pt_BR.pdf |
| 20/10/2026 | Fazenda Agroforte | SUGAR CRISP | 28.162 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599576270-pt_BR.pdf |
| 20/10/2026 | Arnóbio Roncalle De Castro Braga | AUTUMN CRISP | 28.147 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792599580973-pt_BR.pdf |
| 19/10/2026 | 203 B | AUTUMN CRISP | 28.146 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515707299-pt_BR.pdf |
| 19/10/2026 | 211 B | ISIS | 28.129 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515715835-pt_BR.pdf |
| 19/10/2026 | 107 B | SUGAR CRISP | 28.152 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515722216-pt_BR.pdf |
| 19/10/2026 | 211 B | ISIS | 28.129 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515726386-pt_BR.pdf |
| 19/10/2026 | 107 B | SUGAR CRISP | 28.153 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515731129-pt_BR.pdf |
| 19/10/2026 | 107 B | SUGAR CRISP | 28.152 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515736062-pt_BR.pdf |
| 19/10/2026 | EUDES BARBOSA | TIMPSON | 28.157 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515740119-pt_BR.pdf |
| 19/10/2026 | 203 B | AUTUMN CRISP | 28.134 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515746294-pt_BR.pdf |
| 19/10/2026 | 107 B | SUGAR CRISP | 28.153 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515749901-pt_BR.pdf |
| 19/10/2026 | 203 B | AUTUMN CRISP | 28.146 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515760775-pt_BR.pdf |
| 19/10/2026 | 203 B | AUTUMN CRISP | 28.146 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515765953-pt_BR.pdf |
| 19/10/2026 | EUDES BARBOSA | TIMPSON | 28.157 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515770677-pt_BR.pdf |
| 19/10/2026 | EUDES BARBOSA | TIMPSON | 28.144 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515774493-pt_BR.pdf |
| 19/10/2026 | Fazenda Agroforte | SUGAR CRISP | 28.138 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515780933-pt_BR.pdf |
| 19/10/2026 | ELI BARBOSA DA SILVA | VITÓRIA | 28.140 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515787056-pt_BR.pdf |
| 19/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.143 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515794971-pt_BR.pdf |
| 19/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.142 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515812075-pt_BR.pdf |
| 19/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.141 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515818230-pt_BR.pdf |
| 19/10/2026 | FABIO PASSOS | AUTUMN CRISP | 28.150 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515825508-pt_BR.pdf |
| 19/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.135 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515833011-pt_BR.pdf |
| 19/10/2026 | FABIO PASSOS | AUTUMN CRISP | 28.151 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515837494-pt_BR.pdf |
| 19/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.154 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792515847502-pt_BR.pdf |
| 17/10/2026 | EUDES BARBOSA | TIMPSON | 28.121 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792415704641-pt_BR.pdf |
| 17/10/2026 | Maria Luiza dos Santos Nardini | SUGAR CRISP | 28.116 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792415710123-pt_BR.pdf |
| 17/10/2026 | CARLOS ANTONIO | VITÓRIA | 28.104 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792415714292-pt_BR.pdf |
| 17/10/2026 | 203 B | AUTUMN CRISP | 28.128 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792415719517-pt_BR.pdf |
| 17/10/2026 | Maria Luiza dos Santos Nardini | VITÓRIA | 28.119 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792415723985-pt_BR.pdf |
| 17/10/2026 | Maria Luiza dos Santos Nardini | SUGAR CRISP | 28.117 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792415763022-pt_BR.pdf |
| 17/10/2026 | Fazenda Agroforte | SUGAR CRISP | 28.136 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792415770612-pt_BR.pdf |
| 17/10/2026 | Maria Luiza dos Santos Nardini | SUGAR CRISP | 28.118 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792415777586-pt_BR.pdf |
| 17/10/2026 | 107 B | SUGAR CRISP | 28.132 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792415824577-pt_BR.pdf |
| 15/10/2026 | 107 A | SUGAR CRISP | 28.083 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171015330-pt_BR.pdf |
| 15/10/2026 | 203 B | AUTUMN CRISP | 28.084 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171042776-pt_BR.pdf |
| 15/10/2026 | 203 B | AUTUMN CRISP | 28.084 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171048609-pt_BR.pdf |
| 15/10/2026 | 211 B | ISIS | 28.081 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171052603-pt_BR.pdf |
| 15/10/2026 | Fazenda Agroforte | SUGAR CRISP | 28.091 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171058771-pt_BR.pdf |
| 15/10/2026 | Fazenda Agroforte | SUGAR CRISP | 28.090 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171063584-pt_BR.pdf |
| 15/10/2026 | Fazenda Agroforte | SUGAR CRISP | 28.089 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171068032-pt_BR.pdf |
| 15/10/2026 | 211 B | ISIS | 28.081 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171073027-pt_BR.pdf |
| 15/10/2026 | 107 A | SUGAR CRISP | 28.083 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171078863-pt_BR.pdf |
| 15/10/2026 | EUDES BARBOSA | TIMPSON | 28.092 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171087967-pt_BR.pdf |
| 15/10/2026 | 107 A | SUGAR CRISP | 28.083 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171102864-pt_BR.pdf |
| 15/10/2026 | Arnóbio Roncalle De Castro | AUTUMN CRISP | 28.086 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171110610-pt_BR.pdf |
| 15/10/2026 | CARLOS ANTONIO | VITÓRIA | 28.082 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171114242-pt_BR.pdf |
| 15/10/2026 | Arnóbio Roncalle De Castro | AUTUMN CRISP | 28.085 | AVALIACAO_DE_ESTOQUE_EM_CAMARA_FRIA_-_FOR.CQ.-1792171157181-pt_BR.pdf |

## Titulação — conferência de origem

- 304A, BRS Vitória, 11/11/2026: intervalo 33 a 40 repetido na condição vermelha. Não atribuir uma das medições a 9 a 16 sem confirmação.
- 306A, Arra 15, 18/11/2026: NOVO RUMO nas medições maduras e EXPOFRUT nas verdes. Preservar ambas as informações.
- Nomes originais de arquivos não disponíveis nos cadastros de titulação.
- Triagem aritmética: diferença absoluta superior a 1,1 entre ratio registrado e Brix/acidez em 126 leituras de 35 avaliações. O critério é apenas de triagem; arredondamento e método podem explicar diferenças. Não recalcular resultados originais sem fonte.

| Área e data | Leituras sinalizadas |
|---|---:|
| 304A / 23/11 | 8 |
| 304A / 17/11 | 8 |
| 304A / 11/11 | 4 |
| 211A / 23/10 | 3 |
| 211A / 16/10 | 1 |
| 109B / 15/10 | 1 |
| 107B / 15/10 | 1 |
| 203B / 15/10 | 1 |
| 211A / 14/10 | 1 |
| 107A / 13/10 | 1 |
| 109B / 13/10 | 3 |
| 107B / 08/10 | 3 |
| 211A / 09/10 | 2 |
| 107B / 13/10 | 3 |
| 109A / 19/10 | 3 |
| 110A / 19/10 | 3 |
| 110B / 19/10 | 1 |
| 211A / 19/10 | 6 |
| 110A / 22/10 | 1 |
| 110B / 22/10 | 2 |
| 109A / 26/10 | 3 |
| 110B / 03/11 | 4 |
| 110B / 06/11 | 4 |
| 110A / 06/11 | 4 |
| 110A / 09/11 | 4 |
| 110B / 09/11 | 4 |
| 110B / 12/11 | 3 |
| 302B / 12/11 · registro adicional | 2 |
| 208B / 16/11 | 4 |
| 207A / 19/11 | 2 |
| 208A / 19/11 | 6 |
| 304A / 19/11 | 10 |
| 304A / 26/11 | 9 |
| 304A / 30/11 | 10 |
| 207A / 03/12 | 1 |

Recepção: não foram identificadas somas de classificação diferentes de 100% nos 65 registros próprios, nem conteúdos exatamente repetidos na mesma área. Não equivale à comparação documental integral.

## Pendências de validação

Conferir conteúdo original dos relatórios sinalizados, metodologia de ratio e caixas antigas; testar autenticação, sincronização, etiquetas, layout em dispositivos reais e abertura efetiva de PDFs. Nenhum registro foi apagado ou teve seus valores alterados nesta auditoria.
