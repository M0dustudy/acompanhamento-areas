# VITRA — Regras críticas de manutenção

Estas regras se aplicam a qualquer alteração, inclusive correções pequenas.

## Integridade
- Consultar a versão atual de main e o SHA antes de editar. Manter uma referência recuperável da versão anterior.
- Nunca apagar, sobrescrever ou duplicar avaliações, medições por rua, viagens, feedbacks, PDFs ou produções anteriores.
- Separar apresentação dos dados de origem. Corrigir redação, rótulos e formatação sem modificar resultados originais. Dados faltantes exigem o documento original; nunca estimar.
- Conferir IDs, vínculos, contagens e datas. Conferir também eventos administrativos pendentes antes de abrir novas produções.
- A ausência de um dado no cadastro não prova sua ausência no relatório original.

## Barreira crítica contra regressões
- Antes de publicar, executar `node scripts/vitra-auditoria.mjs`. Qualquer falha deve bloquear a publicação.
- Validar a interface real em navegador, com a versão proposta, nas larguras 360, 412, 768, 1024, 1366 e 1920 px. A geração de HTML em teste estrutural não substitui essa etapa.
- Conferir Acompanhamento, Colheita, Pausadas, Finalizadas, Estoque e Recepção Externa. Testar áreas com e sem avaliações, com histórico de produções, mudança de aba, abertura de medições por rua, pesquisa, filtros e links de PDFs.
- Nos cartões de área, Campo, Titulação e Recepção devem permanecer na região destinada às avaliações. Um novo elemento de grade não pode comprimir, cortar, sobrepor ou deslocar esses painéis. Em telas estreitas, empilhar os painéis quando necessário, sem rolagem horizontal do cartão inteiro.
- Não aprovar mudança com palavras quebradas letra por letra, percentuais sobrepostos, controles cortados ou espaços inutilizados por colunas comprimidas.
- Se não houver acesso ao navegador ou aos relatórios originais, declarar a validação correspondente como pendente; não declarar auditoria integral concluída.
- Após publicar, confirmar o commit e a versão efetivamente servida pelo GitHub Pages. Se surgir uma regressão crítica, interromper novas alterações, recuperar a última versão estável sem perder dados cadastrados e corrigir em mudança isolada.

## Auditoria de 30/11/2026
Foram revisados estruturalmente 38 cadastros de áreas, 88 avaliações de campo, 144 titulações, 62 recepções próprias, 1 recepção externa, 1.179 medições por rua e 528 avaliações de estoque. A revisão da apresentação foi publicada sem alteração das coleções originais. Há 73 registros de estoque sem detalhamento individual de caixas cadastrado; a conferência de cada PDF original continua pendente. A validação visual em navegador também continua pendente. Os números acima são históricos; recalcular na próxima auditoria.

## Regra crítica — sequência das avaliações de campo (03/12/2026)
- Cada área/ciclo deve exibir exclusivamente as etapas efetivamente cadastradas, na ordem 21 → 14 → 07 dias, sem criar botões para etapas ausentes ou futuras. Calcular a etapa pela semana (segunda-feira) da data real da avaliação em relação à semana prevista para colheita, sem alterar datas originais.
- Não misturar avaliações sem cachos de uma previsão anterior nem registros adicionais com as três etapas operacionais. Preservá-los em histórico separado. Não repetir o botão de etapa nem usar "Reavaliação" como etapa principal.
- Antes de cadastrar, verificar todos os PDFs daquele ciclo, datas, previsão, etapa e vínculo; não presumir que uma lacuna significa avaliação realizada. Se faltar documento, não exibir botão, aviso ou etapa fictícia no cartão da área. Acompanhar as lacunas apenas na auditoria interna, sem simular medições. Uma avaliação válida posterior não deve ser perdida por ausência de etapa anterior.
- Conferir todo o calendário e os quatro blocos de áreas antes de publicar. Manter as áreas sem avaliação cadastrada visíveis. A auditoria estrutural deve validar a ordem das etapas existentes, a ausência de botões duplicados ou fictícios, a cobertura de todos os registros e o vínculo individual com o PDF. Divergências de etapa/data de novos documentos devem bloquear a publicação até conferência.
- As sete avaliações de 30/11 a 02/12 removidas em 03/12 por autorização do usuário aguardam substituição; as duas válidas 104A e 306B foram mantidas. A versão anterior do Git preserva a trilha de auditoria.

## Regra crítica — atualização do aplicativo instalado (03/12/2026)
- Nunca tratar a primeira resposta online como confirmação de que a página local é atual. Comparar o script de dados realmente carregado com o HTML publicado, usando consulta que não dependa do cache nem do serviço de autenticação.
- Disponibilizar Atualizar dados na conta. Se a publicação falhar, preservar a versão local, PDFs e sessão; não apagar dados para forçar atualização. A reconexão deve verificar imediatamente a publicação.
- Testar a regressão de aplicativo que abre com HTML antigo enquanto a publicação já é mais recente, além de reabertura offline e retorno da rede. Não declarar implantação no celular sem teste correspondente.

## Regra crítica — correspondência 1:1 dos PDFs e APK Android (03/12/2026)
- Cada PDF de acompanhamento de campo em main deve corresponder a exatamente uma avaliação cadastrada e vinculada, contando também ciclos arquivados. Não confundir ponteiros auxiliares do mesmo registro com documentos distintos. Não apagar arquivos de infraestrutura nem avaliações sem autorização; remover somente PDFs excedentes de campo identificados por comparação individual quando autorizado. Em 03/12 foram confirmados 67 PDFs e 67 vínculos distintos, nenhum excedente.
- O APK nativo é mantido em `feature/vitra-android-preview` e não é o service worker do site. Alterações em autenticação ou estrutura do HTML devem ser testadas também no montador de snapshots Android. Não manter adaptação de autenticação por substituição textual de código antigo. Preservar armazenamento privado de PDFs, sessão autorizada e última versão válida. Testar gesto de puxar para atualizar, falha da API GitHub, reabertura offline e reconexão.
- Não declarar nova versão Android disponível sem compilação concluída e verificação de compatibilidade da assinatura da instalação anterior. Não instruir desinstalação ou limpeza de dados como solução de sincronização.

## Apresentação das etapas — revisão de 03/12/2026
- Não mostrar "Aguardando substituição", "Prevista" ou "Não registrada" como abas de campo. Mostrar somente os resultados existentes; áreas novas sem avaliação continuam cadastradas, sem abas de campo artificiais.
- Os sete relatórios retirados pertencem exclusivamente à semana de 30/11 a 06/12/2026. 301A e 206A: 07 dias; 308A e 301B: 14 dias; 308B, 104B e 304B: primeira avaliação de 21 dias, sem avaliações posteriores cadastradas. Manter o controle interno sem expor mensagens ao usuário. Não confundir com lacunas históricas.


## Regras permanentes obrigatórias — 09/12/2026
### Sincronização online e offline
- Site e APK: toda sincronização bem-sucedida deve atualizar a cópia local de consulta dos dados publicados. A próxima abertura offline deve mostrar a última revisão integralmente sincronizada, inclusive após fechar e reabrir. Não manter uma cópia offline antiga quando uma nova revisão foi confirmada.
- Preparar e validar todos os recursos necessários antes de substituir a revisão local. Em falha, falta de espaço ou rede interrompida, manter a última cópia íntegra e informar que a sincronização não foi concluída. Não confundir consulta online com gravação local confirmada.
- PDFs: nunca pré-baixar a coleção de relatórios. Salvar individualmente apenas os PDFs abertos com sucesso; conservar os já salvos durante atualizações, permitir sua reabertura offline e explicar quando um PDF ainda não foi baixado. A autenticação offline deve respeitar autorização e validade; operações de escrita, gestão de acessos e serviços remotos que não tenham cópia segura continuam online.
- Testar obrigatoriamente: revisão A online, revisão B sincronizada, corte de internet e reabertura com B, falha ao obter um recurso da revisão C preservando B, PDF aberto antes da atualização ainda disponível offline, PDF nunca aberto não baixado.
### Layout e auditoria
- Toda auditoria, sem exceção, deve verificar e corrigir regressões visuais comprovadas de todos os módulos e blocos, não somente campo e colheita: início, acompanhamento, colheita, pausa, finalizadas, titulação (todas as abas), recepção própria e externa, estoque (lista, busca, filtros, detalhes e caixas), visualizador de PDFs, etiquetas, gestão de acessos, login e controles/modais.
- Testar site e interface do APK em 320, 360/390, 412, 768, 1024, 1280/1366 e 1920 px conforme aplicável; considerar Android WebView em aparelho real. Não permitir sobreposição, corte de dados, textos ilegíveis, colunas afuniladas ou rolagem horizontal da página. Tabelas extensas podem ter rolagem interna explícita se preservarem a leitura.
- Corrigir o que for identificado junto da manutenção solicitada, sem alterar dados nem permissões indevidas. Registrar testes e pendências reais. Não declarar validação de APK físico ou de todos os estados se não foi possível executá-la.

## Regra crítica — movimentações de situação e sincronização (14/12/2026)
- O estado operacional confirmado no servidor é a referência para iniciar, pausar, retomar e finalizar áreas; a interface deve sincronizar esse estado antes da confirmação e após qualquer tentativa, inclusive em caso de conflito, sem exigir atualização manual repetitiva.
- Se o destino solicitado já estiver registrado, tratar como operação idempotente, devolver a movimentação original e atualizar a interface; não duplicar eventos, não modificar a data original nem atribuir novo autor. Se a data solicitada for diferente, informar a data efetivamente registrada, sem apresentar a nova como gravada. Não exibir a mensagem genérica “A situação mudou ou a operação já foi registrada. Atualize as avaliações antes de tentar novamente.” nem equivalentes que bloqueiem uma solicitação já satisfeita.
- Conflitos reais devem mostrar o estado confirmado, opções válidas e, se necessário, a data da última movimentação. Não executar automaticamente uma ação diferente daquela autorizada, não contornar permissões de edição ou de módulo e não ignorar conflitos de ciclo, data ou integridade. Preservar histórico e último estado íntegro quando a rede falhar.
- Teste de regressão obrigatório: duas sessões autorizadas (mestre e colaborador), mesma área e ação concorrente, segunda solicitação com identificador distinto e data igual/diferente, tela desatualizada, conflito de data, perda de conexão e retomada. Conferir uma única movimentação, estado atualizado nos dois dispositivos, preservação dos dados e autor, e recusa correta para usuário sem permissão. Validar também no APK e a incorporação dos eventos no GitHub.
- Caso de referência: 207B, evento 22, pausa registrada no servidor em 14/12/2026; tentativa pela tela que mostrava colheita e data 12/12/2026. Não alterar a data histórica sem autorização explícita. Correção do tratamento de repetição implantada na função vitra-areas v7; a validação autenticada nos dois dispositivos e a sincronização da interface permanecem necessárias.

## Regra crítica — calendário semanal de pré-colheita (17/12/2026)
- Para planejar cada semana, usar a segunda-feira local (America/Recife) como data de referência. No calendário de poda vigente, identificar a variedade pelo cabeçalho vertical e ler horizontalmente a previsão de colheita correspondente ao bloco da variedade (112, 119, 126, 133 ou 140 dias, conforme a fonte). Examinar todas as colunas e todas as páginas; não confundir data de poda com previsão de colheita nem usar indiscriminadamente a primeira coluna de datas.
- A partir da segunda-feira S, programar 21 dias para colheita prevista em S+21, 14 dias para S+14 e 07 dias para S+7. Na segunda-feira seguinte, mantendo a mesma previsão vigente, o grupo de 21 dias passa a 14; o de 14 passa a 07; o de 07 sai da agenda de pré-colheita; entram os novos casos de 21 dias. A saída da agenda não comprova colheita efetiva nem autoriza alteração de situação. Se houver novo calendário, recalcular todos os grupos com base na nova fonte e sinalizar mudanças, preservando histórico.
- A data de poda é dado técnico importante para identificar o ciclo no VITRA e deve permanecer disponível, mas a divulgação semanal para WhatsApp deve destacar apenas a semana de referência, os três grupos (21, 14 e 07), a previsão de colheita e área | variedade, uma linha por área em lista vertical copiável (bloco de texto com quebras reais), sem caixas de marcação, salvo pedido expresso. Informar total e revisar a lista antes de enviar.
- Fonte vigente em 17/12/2026: `PODA EXPO 14DEZ2026.pdf` (duas páginas). Exemplo validado para 14/12/2026: 21 dias, 04/01/2027 — 111A Vitória, 111B Vitória, 309B Arra 15, 209A Sugar Crisp; 14 dias, 28/12/2026 — 309A Arra 15; 07 dias, 21/12/2026 — 304B Vitória, 104B Arra 15, 308B Arra 15. Total 8.
- Teste de continuidade com a mesma fonte, segunda-feira 21/12/2026: 21 dias, 11/01/2027 — 105A Arra 15 e 209B Sugar Crisp; 14 dias, 04/01/2027 — 111A Vitória, 111B Vitória, 309B Arra 15, 209A Sugar Crisp; 07 dias, 28/12/2026 — 309A Arra 15. Total 7. Não repetir semana anterior nem inferir novas áreas por memória sem reconferir a fonte vigente.

## Compatibilidade da agenda com o Android instalado (17/12/2026)
- A versão Android já instalada monta a revisão com uma lista fixa de recursos de acesso, áreas e etiquetas. A agenda deve ser entregue dentro de `vitra-access.js` e `vitra-access.css`, sem depender de novos recursos externos; manter os arquivos-fonte `vitra-agenda.js/css` idênticos aos trechos distribuídos e testar a montagem existente antes de publicar. Não exigir reinstalação nem apagar o cache privado.
- Manter o bloco Agenda pré-colheita em posição visível na tela inicial e no menu da conta somente para administrador ou colaborador com concessão explícita. Conclusões sincronizadas no servidor para todos os usuários autorizados, com permissão de edição independente; a consulta offline não pode expor os dados privados.

## Agenda de avaliações — conclusão e cópia (17/12/2026)
- Usar a linha inteira como botão nativo acessível de conclusão, com estado confirmado pelo servidor, alvo de toque adequado no Android e progresso calculado exclusivamente pelas marcações confirmadas. Não re-renderizar uma programação idêntica durante a atualização periódica; nunca perder as conclusões já registradas. Testar toque real de navegador com emulação móvel, contador, reabertura e sincronização em duas sessões.
- A ação `agenda_copy` é independente de `agenda_complete` e da visualização `agenda`. Administrador sempre pode copiar; colaboradores só recebem o botão Copiar por concessão explícita, e apenas se também tiverem acesso ao módulo. A gestão dentro da Agenda é administrativa e deve modificar apenas a chave de cópia, com auditoria e sem remover outras permissões. Não apresentar ocultação de botão como proteção contra cópia manual da informação já visível. O calendário, as previsões e as conclusões não são alterados pela atualização de layout.
