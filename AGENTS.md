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

## Programação de campo — revisões do calendário de poda (17/12/2026)
- Nome da interface atualizado: Calendário de poda (subtítulo Programação semanal). Mostrar área, variedade, data de poda, situação (Pendente/Concluída) e previsão de colheita por grupo; não exibir nome do avaliador, horário ou data da conclusão. Manter auditoria de autor e horário exclusivamente interna, sem apagar eventos. A revisão do calendário permanece nos metadados internos; não exibir data de revisão no cabeçalho nem rodapé longo.
- O calendário de poda é uma fonte de planejamento revisável em qualquer data, não comprovação da existência de cachos, do ciclo produtivo nem de colheita realizada. Ao receber uma revisão, conservar o PDF e as versões anteriores, extrair e validar todas as linhas/colunas, comparar adições, remoções e alterações de área, variedade, poda e previsão. Não publicar dados de uma revisão sem conferência. Poda de formação ou ausência de uva confirmada em campo deve impedir interpretação de uma previsão como avaliação produtiva; registrar observação/fonte e confirmar a programação correta com o usuário.
- Preservar todas as conclusões anteriores na trilha histórica. Uma conclusão pode ser mantida na nova programação somente quando a área, variedade, ciclo/poda, previsão e etapa/semana forem verificados como a mesma atividade; alteração real da previsão ou ciclo exige replanejamento, sem marcar automaticamente a nova tarefa. A retirada da programação não muda a situação operacional da área.
- O calendário serve também de referência para o Acompanhamento de áreas: conferir o ciclo verdadeiro, área, variedade, data de poda e idade na data da avaliação. Calcular idade em dias a partir da poda confirmada naquela produção. Nunca sobrescrever datas/idades originais de avaliações ou substituir a poda real por previsão divergente; se houver conflito de ciclo, produtor, variedade, formação ou poda, apresentar para conferência e atualizar somente o dado efetivamente confirmado. Não transferir conclusões da programação para resultados formais.


## Calendário de poda — apresentação e auditoria visual (17/12/2026)
- Nome visível do módulo: **Calendário de poda**. Subtítulo: **Programação semanal**, centralizado no bloco e no cabeçalho da tela. Não mostrar data da revisão nesse cabeçalho nem no rodapé; preservar metadados internamente. Manter as datas operacionais de cada semana, poda e previsão de colheita.
- Na entrada, manter os cartões em grade uniforme, com ícones, rótulos e indicadores centralizados e alinhados, contraste legível também na seleção ativa, áreas de toque e navegação preservadas. Respeitar as permissões existentes.
- Em cada auditoria, além de dados e funções, verificar a experiência visual (contraste, alinhamento, legibilidade, espaçamentos, consistência e toque em telefone e computador). Apresentar sugestões concretas de melhoria, diferenciando defeitos comprovados de propostas de evolução; não redesenhar módulos alheios sem necessidade, nem sacrificar a integridade dos dados.


## Painel operacional e apresentação das avaliações (17/12/2026)
- Tela inicial sem banners institucionais redundantes: calendário, grupo de áreas (quatro estados) e controle de qualidade (câmara fria e recepção externa). Manter navegação direta, indicadores derivados do cadastro, acesso conforme permissões já existentes, sem valores fictícios. Os módulos usam navegação compacta; não ocultar os destinos autorizados.
- Campo e recepção compartilham o componente de classificação, com percentuais originais e escala visual individual de 0–100%; não normalizar, completar nem recalcular as classes. Potencial de exportação de campo é informação distinta, preservar detalhe e origem.
- Danos e observações: preservar texto e fonte original; usar triagem operacional separada. Pré-limpeza indicada quando houver registro positivo de podridão/baga podre, mosca-da-fruta, baga dura, toquinhos, baga rachada/rompida/perfurada ou aguada; retirar apenas partes afetadas, conforme inspeção. Não inferir intensidade, área inteira comprometida, rejeição, classificação ou alteração de laudo.
- Não gerar alerta apenas por cicatrizes, desuniformidade de tamanho/cor, manchas foliares, cigarrinha, cachos ralos/enganchados/compactos ou translucidez sem dano removível confirmado. Translucidez alta pode justificar conferência de seleção/embalamento, em indicação separada. Negação, hipótese, ausência ou termos incertos não são confirmação. Preservar indicação/dispensa explícita do relatório; quando houver conflito com dano registrado, sinalizar conferência. Recepção: tratar seleção/limpeza antes de acondicionamento, não sugerir que pré-colheita já realizada será refeita.
- Referências técnicas: Embrapa Semiárido, Colheita de uvas de mesa (https://www.embrapa.br/en/web/agencia-de-informacao-tecnologica/cultivos/uva-de-mesa/producao/colheita); UNECE FFV-19 Table Grapes 2023 (https://unece.org/sites/default/files/2024-03/FFV-19_Table_grapes_2023_e.pdf). Regras específicas de baga dura/toquinho são critérios operacionais do usuário, não equivalência a classificação internacional.

## Preferência visual confirmada pelo usuário (17/12/2026, após revisão)
- Restaurada a identidade anterior: banner fotográfico superior, seis cartões independentes centralizados, calendário de poda em cartão destacado e rodapé. Otimizar somente a altura e o espaçamento do cartão inferior de boas-vindas; não removê-lo. Evitar redesenho geral sem solicitação.
- Preservar o componente unificado de percentuais de campo e recepção, aprovado pelo usuário.
- Danos: restaurar cartão original com descrição integral dos danos destacados e suas intensidades registradas. Não duplicar os danos em etiquetas nem adicionar orientações genéricas de limpeza. Mostrar apenas o sinalizador compacto de pré-limpeza em campo para orientação registrada ou critérios operacionais confirmados; manter a triagem conservadora anterior e não reproduzir aviso de pré-colheita na recepção. A recepção mantém todos os danos e observações.
- Exibir calendário como cartão único nos módulos: remover atalho duplicado no menu de conta. Manter o módulo em Gestão de acessos, permissões de visualização/conclusão/cópia, controles de semana e os registros existentes.

## Refinamento visual aprovado (17/12/2026)
- Preservar os seis cartões individuais e sua ordem, os dados, os módulos e o calendário. Banner superior conserva a fotografia original e apresenta a mensagem `Precisão em cada etapa` em linha única, com dimensionamento responsivo. Faixa inferior centralizada, compacta, somente `Qualidade e rastreabilidade`, sem subtítulo. Refinar sombras e tonalidades dos ícones sem alterar a estrutura ou a semântica dos módulos.

## Início e calendário na consulta local (17/12/2026)
- Esta revisão substitui as instruções visuais anteriores sobre o banner e a faixa. Manter o vinhedo no cabeçalho da marca, sem banner separado, o Calendário de poda em faixa horizontal acima dos seis cartões e a assinatura compacta “Inteligência e rastreabilidade”. Em cada cartão, alinhar o ícone à esquerda do rótulo e centralizar o total com a unidade abaixo. A marca permanece VITRA até nova decisão.
- Sincronizar o calendário depois da autenticação autorizada, mesmo sem abrir o bloco. Guardar somente os ciclos validados e o estado das conclusões necessárias para consulta, isolados por conta, com a validade da autorização local e sem nomes ou horários dos avaliadores. Manter a última cópia íntegra em caso de falha de rede. Limpar na saída e ao detectar perda de acesso. Não expor o calendário em recursos públicos nem enviar dados privados para os testes.
- Sem conexão, permitir consulta e navegação semanal pela segunda-feira de Recife. Mostrar a data da sincronização e bloquear edições e gestão de permissões. A marcação exige confirmação do servidor. Testar reabertura do site e da montagem Android, troca de semana, retorno da rede, sessão encerrada, permissão revogada e expiração.


## Fluxo de conferência e desktop — 17/12/2026
- Avisar sempre sobre inconsistências materiais encontradas nos originais (área, data, relatório, campo e valores quando disponíveis). Preservar o registro de origem e cadastrar diretamente quando a identificação estiver clara. Evitar perguntas e menus de opções repetitivos; solicitar decisão apenas quando houver dúvida impeditiva ou correção que dependa de autorização. Não alterar silenciosamente o laudo.
- A versão para computador deve manter os painéis de Campo, Titulação e Recepção independentes, com largura útil moderada e agrupamentos internos responsivos. Restaurar o nome VITRA na marca e o atalho Calendário de poda na lateral respeitando a autorização. Preservar o layout móvel até solicitação específica. Alterar a marca somente após aprovação expressa.


## Revisão de identidade visual desktop — 17/12/2026
- O usuário pediu uma mudança estética perceptível, não apenas reagrupamento. No desktop, manter a fotografia original como panorama de toda a largura, com contraste atrás da marca e conta. Usar fundo verde-sálvia com motivos estilizados de videira discretos, superfícies de papel claro, cabeçalhos cromáticos e navegação lateral refinada. Não alterar dados, funções, identidade VITRA nem composição móvel. Evitar retorno a fundo branco dominante ou fotografia reduzida a uma miniatura.


## Identidade visual aprovada e aplicativo — 17/12/2026
- O usuário aprovou a composição desktop (panorama, fundo verde-sálvia e cachos, cartões tonais). Manter a estrutura e a marca. Substituir somente a assinatura inferior repetida por “Qualidade em cada etapa”. Adaptar o mesmo acabamento ao site móvel e APK instalado, preservando navegação por toque e layout responsivo, sem novos recursos obrigatórios, reinstalação, perda de cache, permissões ou dados. Testar a montagem real da lista fixa do APK.


## Identidade VITRA — 19/12/2026
- Manter VITRA e o subtítulo “Sistema Integrado de Controle de Qualidade”. A assinatura inferior aprovada é “Qualidade em sua essência.”, centralizada em superfície verde-sálvia clara com um traço curto verde acima, discreta, sem sombra pesada ou elementos redundantes. Esta decisão substitui as assinaturas inferiores anteriores.
- Manter o monograma V quadrado e centrado, nome e subtítulo alinhados à mesma margem, espaçamento uniforme, legibilidade e quebra natural do subtítulo no celular, sem alterar os módulos, dados, permissões ou a fotografia do cabeçalho.

- Refinamento posterior em 19/12/2026: assinatura inferior sem fundo próprio, com traço verde translúcido de 28px e texto discreto, mantendo contraste legível. No desktop, alinhar marca em grade de duas colunas (monograma quadrado e bloco de texto centrado verticalmente, com nome e subtítulo alinhados à esquerda). Confirmar também no celular. A folha distribuída `vitra-access.css` deve terminar exatamente com o conteúdo de `vitra-agenda.css`, inclusive refinamentos compartilhados, para preservar a montagem e o teste do APK.

## Harmonização e revisão integrada — 21/12/2026
- Nos seis cartões iniciais, manter o símbolo em posição fixa à esquerda do rótulo. Rótulo, número e unidade devem compartilhar o mesmo eixo de centralização na coluna livre; a unidade fica abaixo do número, sem deslocar a posição de valores com diferentes quantidades de dígitos. Manter margens, alturas, contraste e os botões horizontais consistentes em todas as larguras, preservando a ordem e as permissões.
- Ao corrigir um defeito visual solicitado, revisar também os componentes vizinhos e estados relacionados (alinhamento, fontes, espaçamento, toque, contraste e quebra de texto), corrigindo regressões comprovadas da mesma natureza na mesma alteração. Não modificar dados, permissões ou módulos alheios sem evidência e escopo adequado.
