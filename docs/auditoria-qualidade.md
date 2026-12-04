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
- 208A, 21/11/2026: lacuna 6 a 10; 206A, 25/11 e 01/12/2026: lacuna 21 a 24. Conferir se eram exclusões de amostragem.
- Auditoria numérica preliminar: 126 leituras em 35 avaliações com diferença absoluta superior a 1,1 entre ratio registrado e Brix/acidez. Não substituir os números originais sem conferir os documentos e a metodologia.

Commit original da auditoria (a alteração de 208A foi posteriormente revertida): 6ce018449d277c38dda8394840102df73b90d8ac. Esta auditoria analisou 126 avaliações de titulação e 1.249 leituras cadastradas; não equivale à revisão individual de todos os documentos originais dos outros módulos.
