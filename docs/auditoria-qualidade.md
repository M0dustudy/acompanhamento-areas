# VITRA — Regra permanente de auditoria de dados (04/12/2026)

Antes de cadastrar ou atualizar qualquer avaliação (campo, recepção, titulação ou estoque), conferir cada documento original, cruzar os identificadores e verificar coerência interna: sequência de ruas, repetições, sobreposições, lacunas, cálculos (Brix/acidez/ratio, médias, percentuais), datas, identificação de área/produtor/variedade/lote/pallet/caixa e duplicidade de relatório.

- Corrigir erros de digitação inequívocos, sustentados pela sequência, pelo contexto da própria avaliação ou por confirmação do responsável. Preservar documento original, medições e histórico. Registrar valor original, valor corrigido, justificativa e data da correção.
- Se mais de uma interpretação for possível ou a correção depender de informação ausente, não inventar dados, não trocar medições entre ruas, datas ou avaliações. Sinalizar a pendência e solicitar confirmação antes de alterar o campo.
- Distinguir medições originais de cálculos derivados; não substituir números originais para ajustar resultados.
- Em TODA entrega com inconsistência, mesmo corrigida, iniciar a resposta no chat com **⚠️ ATENÇÃO — ERRO NO RELATÓRIO**. Mostrar de forma curta e destacada: nome completo original do arquivo (quando disponível), área/produtor, data, campo, valor original, correção ou pendência. Se o nome original não estiver disponível, declarar isso. Não esconder o aviso em textos longos.
- Fazer auditoria retroativa quando solicitado, com alterações mínimas, verificáveis e reversíveis; confirmar publicação no GitHub.

- Antes de classificar sobreposição, repetição ou lacuna como erro, conferir o desenho amostral e a finalidade da avaliação: comparações entre coberturas (tela/lona), grupos, controles ou amostras agregadas podem utilizar intervalos diferentes ou sobrepostos de forma intencional. Preservar esses registros; não impor uma sequência uniforme.

## Registro da auditoria de 04/12/2026
- 307B, Arra 15, 30/11/2026, fruta madura: segunda ocorrência de 25 a 32 (Brix 17,4; acidez 0,80; ratio 22) corrigida para 33 a 40, conforme confirmação do usuário.
- 208A, Sugar Crisp, 26/11/2026, fruta madura: alteração de 11 a 19 para 11 a 16 revertida em 04/12/2026 após confirmação do usuário de que o estudo comparativo entre tela e lona estava correto. Preservado o intervalo original 11 a 19 (Brix 14,2; acidez 0,41; ratio 35). Commit da reversão: 02dee935703eb22222ed430357ffc666fd29be5e.
- 304A, 11/11/2026: intervalo 33 a 40 repetido na fruta vermelha; 9 a 16 ausente. Atribuição de leitura não é inequívoca. Pendente.
- 306A, 18/11/2026: divergência de produtor entre condições. Pendente.
- 208A, 21/11/2026: ausência de ruas 6 a 10; não classificar como erro apenas pela ausência. 206A, 25/11 e 01/12/2026: ausência de ruas 21 a 24, reclassificada como amostragem válida após esclarecimento do usuário (ver regra de abrangência abaixo).
- Auditoria numérica preliminar: 126 leituras em 35 avaliações com diferença absoluta superior a 1,1 entre ratio registrado e Brix/acidez. Não substituir os números originais sem conferir os documentos e a metodologia.

Commit original da auditoria (a alteração de 208A foi posteriormente revertida): 6ce018449d277c38dda8394840102df73b90d8ac. Esta auditoria analisou 126 avaliações de titulação e 1.249 leituras cadastradas; não equivale à revisão individual de todos os documentos originais dos outros módulos.

## Recepção — identidade da viagem e duplicidade (04/12/2026)
- O número da viagem é reiniciável por dia e não identifica sozinho uma avaliação. Preservar o número informado pelo usuário; não renumerar automaticamente.
- Para a mesma área/variedade e número de viagem, comparar o conteúdo de todas as avaliações pertinentes, inclusive de outras datas: classificação e percentuais, Brix por coloração, predominância, danos, observações e demais dados disponíveis. Normalizar apenas diferenças de formatação e redação equivalentes para a conferência.
- Datas diferentes e conteúdo diferente: cadastrar separadamente na data correta. Se não houver data em nova avaliação de recepção, usar a data do envio.
- Conteúdo idêntico, mesmo em datas diferentes: bloquear o cadastro e alertar no início da resposta sobre possível duplicidade. Em casos ambíguos, preservar o histórico e pedir confirmação antes de sobrescrever ou duplicar.
- Exemplo confirmado: 307B Arra 15, 2ª viagem em 27/11/2026 e 2ª viagem em 04/12/2026, com resultados distintos; ambas são válidas.

## Titulação — abrangência da amostragem e histórico de colheita (04/12/2026)
- Ausência de ruas, início em intervalo intermediário, lacunas ou cobertura parcial não constituem erro por si só. Uma titulação pode abranger exclusivamente as ruas ainda disponíveis para amostragem.
- Antes de emitir alerta, consultar as titulações anteriores do mesmo ciclo, situação da área, registros de colheita, recepção, pausas e retomadas. Considerar que a colheita pode ter avançado parcialmente e sido interrompida por Brix insuficiente ou outra condição de maturação; novas titulações podem acompanhar Brix e acidez das ruas restantes para orientar a retomada.
- Interpretar a abrangência com base no contexto, sem afirmar quais ruas foram colhidas ou por qual motivo a colheita parou sem evidência específica. Não preencher lacunas, extrapolar medições ou impor uma sequência completa. A mera ausência de ruas não gera alerta de erro; sinalizar somente divergências concretas sustentadas pela fonte ou pelo contexto.
- 206A, BRS Vitória, avaliações de 25/11, 01/12 e 04/12/2026: intervalos 1 a 8, 9 a 16, 17 a 20, 25 a 32 e 33 a 40 nas duas condições. Usuário confirmou que a ausência de ruas é compatível com as ruas disponíveis para titulação e não constitui erro. Retiradas as sinalizações indevidas de 01/12 e 04/12 sem alterar medições. Commit: 738c1c1127ce85ab5936af123fdb7582f6341bdc.

## Interface e autonomia de correção (04/12/2026)
- Corrigir diretamente defeitos confirmados de apresentação, código e erros de dados inequívocos, sem pedir autorização adicional. Comunicar correções, preservar histórico e não inventar dados; ambiguidades materiais continuam pendentes de confirmação.
- Integrar as seções ao cartão da área, evitando cabeçalhos repetidos, cartões aninhados desnecessários e informações soltas. Manter navegação responsiva e recursos de titulação, incluindo visão geral, evolução e medições.
- Destacar possibilidade de embalamento e detalhamento de embalagem na recepção somente quando informados. Não inventar classificação, peso ou percentual.
- Exibir indicação de pré-limpeza somente no acompanhamento de campo; não reproduzir a recomendação na recepção.
- Apresentar histórico operacional próximo à identidade da área, em componente expansível com datas, eventos e contagem de pausas e retomadas, preservando registros e observações originais. Não deduzir datas exatas de eventos não confirmados.
- Exibir números de qualidade com até duas casas decimais, sem zeros decimais desnecessários (0,752 → 0,75; 0,870 → 0,87; 1,120 → 1,12; 16,00 → 16). Preservar precisão original em dados e cálculos.
- Alterações de apresentação: commits 2f7c9227bc52f8f5917d9e2df959d4b264503e70 e 3c81b1e2ec39bf98a4d4ba84367558cce1e7283c. Verificação de código: 129 titulações detalhadas e 1.279 leituras preservadas. Não implica validação visual do site autenticado.

- Na titulação, não exibir contadores redundantes de leituras, avaliações ou datas nos cabeçalhos e grupos. Preservar datas selecionáveis, medições e gráficos. Evitar repetir a coloração já indicada pela aba ativa. Cabeçalhos internos discretos, sem cartões coloridos desnecessários. Manter concordância: Acidez média. (04/12/2026)

## Evolução de titulação e histórico operacional — refinamento (04/12/2026)
- A aba Evolução compara exclusivamente a data selecionada com a avaliação imediatamente anterior do mesmo ciclo, inclusive ao selecionar datas antigas. Nunca acumular três ou mais datas no gráfico. Na primeira avaliação, indicar ausência de comparação; não usar data futura. Se a amostragem ou variedade for incompatível, não simular comparação. Usar médias históricas cadastradas quando não houver medições individuais, sem inventar leituras.
- Histórico da colheita é independente da titulação: componente discreto e expansível próximo à identificação da área, com linha do tempo de movimentos, datas e distinção entre eventos efetivos, programados ou apenas confirmados. Preservar movimentos repetidos no mesmo dia e observações não redundantes; manter datas e informações originais. Não misturar recepção ou titulação com alterações operacionais.

## Classificação comercial e potencial geral de exportação (07/12/2026)
- Regra operacional permanente confirmada pelo usuário: toda Campesita é exportação, mas nem toda exportação é Campesita; toda exportação atende ao padrão Extra A, mas nem toda Extra A é exportação; Extra permanece Extra.
- As classes são hierárquicas quanto à elegibilidade comercial. Na distribuição percentual de um relatório, tratar as parcelas informadas como categorias de classificação daquele relatório, sem dupla contagem. O potencial geral de exportação pode incluir somente parte da Extra A, conforme os defeitos e a aceitação do mercado. Não exigir que potencial seja a soma integral de Campesita/Exportação e Extra A, nem confundir diferença de aproveitamento com erro. Não incluir Extra no potencial.
- Exemplo: Exportação 50%, Extra A 40%, Extra 10%, potencial geral 80%: 50% já classificados para exportação + 30 pontos percentuais aproveitáveis da Extra A. Os outros 10 pontos percentuais da Extra A não são aproveitáveis para exportação. Não inventar qual defeito determinou a exclusão. A composição inferida por diferença, quando inequívoca, deve ser identificada como calculada, não medição original.
- Auditar soma das parcelas quando forem mutuamente exclusivas, coerência entre a parcela já classificada para exportação e o potencial declarado e eventual composição escrita. Se a composição escrita apresentar erro aritmético ou de digitação, preservar o potencial declarado quando compatível com as classes e corrigir somente a composição inequivocamente dedutível, registrando a fonte original.
- 206A, BRS Vitória, 04/12/2026, PDF ACOMPANHAMENTO_DE_AREA_PRE_-_COLHEITA-1796644038858-pt_BR.pdf: Campesita 50%, Extra A 30%, Extra 20%, potencial declarado 70% válido. Composição calculada: 50% Campesita + 20% Extra A, sem alterar os percentuais originais. A fórmula literal do PDF (70% Campesita + 10% Extra A = 70%) permanece registrada como erro de preenchimento; não é a diferença de aproveitamento da Extra A que constitui erro. Commit de atualização: 78022c487fec02b81bae0c8fc834f2e72aee4613.
