# VITRA — permissões de acesso e ações operacionais

Atualização de 04/12/2026.

## Gestão de acessos
A conta mestre controla separadamente a visualização (module_access) e as edições (action_access). Os demais usuários não podem administrar permissões. A exclusão definitiva de registros e a gestão de contas continuam exclusivas da conta mestre.

- area_status: iniciar, pausar, retomar e finalizar colheitas, com datas e auditoria.
- label_save: registrar conferências e amostras de etiquetas.
- label_archive: ocultar e restaurar conferências sem exclusão definitiva.

O servidor consulta a identidade autenticada, o estado ativo da conta e a permissão específica no banco. As permissões de visualização anteriores foram preservadas. Nenhuma edição é concedida automaticamente a novos colaboradores. Tamires mantém a autorização anterior para movimentar áreas.

## Regra obrigatória para novas funcionalidades
Toda nova operação manual que grava ou modifica dados operacionais deve ter uma chave própria no catálogo public.vitra_action_catalog (key, label, description, module_label, sort_order). Inserir a chave no catálogo faz a opção aparecer automaticamente na tela Edições da Gestão de acessos. O administrador pode então concedê-la e revogá-la por usuário.

A implementação da operação deve verificar a permissão em dois níveis:
1. Interface: window.VITRA_ACTION_ALLOWED(chave) para exibir/habilitar os controles, além da permissão do módulo correspondente.
2. Servidor: verificar JWT, consultar o perfil ativo no banco e exigir role master ou action_access[chave] === true, além da autorização do módulo pertinente. Nunca confiar em permissões enviadas pelo navegador. Negar por padrão, registrar o autor e preservar o histórico.

O catálogo não cria operações por si só. Cada nova edição precisa implementar e testar a respectiva autorização no servidor. Não reutilizar role master para delegações operacionais nem dar permissão de gestão de usuários aos colaboradores. Testar concessão, revogação, conta bloqueada e ausência de autorização antes da publicação.

As permissões dos módulos existentes controlam a interface; arquivos estáticos públicos do GitHub Pages não são dados privados protegidos por essa ocultação. Não armazenar informações confidenciais nesses arquivos.

## Agenda de pré-colheita (17/12/2026)
- Visualização: chave `agenda`, negada por padrão a colaboradores; somente conta mestre pode conceder ou revogar individualmente. A agenda não é armazenada no HTML público nem disponibilizada offline.
- Edição: chave `agenda_complete`, exclusiva de marcação/desmarcação da agenda e dependente também da visualização. A API valida a identidade autenticada, perfil ativo e permissões atuais; o banco valida a etapa e registra autor/data. Nenhuma conclusão movimenta área ou altera avaliação cadastrada.


## Índices de desempenho (19/12/2026)
- Visualização: chave `performance`, exclusiva da conta mestre ou colaborador ativo explicitamente autorizado pela conta mestre. Negada por padrão, inclusive quando a chave não existe. A concessão/revogação usa a Gestão de Acessos e a validação JWT já existente. O bloco não é exibido em sessão offline ou sem autorização.
- Não há gravação de dados operacionais por este módulo. O cálculo usa os registros já publicados. O GitHub Pages continua estático: a restrição controla a apresentação, não torna os relatórios de origem confidenciais. Dados privados futuros devem residir em serviço autenticado.


## Relatórios e novos módulos (28/12/2026)
- Todo módulo novo começa exclusivo da conta titular; o catálogo de módulos retornado pela API à Gestão de acessos inclui a chave de visualização, mas nenhum colaborador recebe autorização por omissão. O frontend e o servidor devem exigir `module_access[chave] === true`, ou a identidade da conta titular, para os novos módulos. Chaves inexistentes não autorizam; as permissões legadas dos módulos anteriores permanecem como já estavam.
- `reports`: concede somente visualização de avaliações da própria conta, nunca as avaliações privadas do titular. `reports_write`, `reports_export` e `reports_restore`: ações independentes e cumulativas com a visualização. A API `reports_permission` confere JWT, estado ativo, identidade e permissões atuais antes de abrir ou executar uma ação.
- O histórico atual de Relatórios continua local, separado por conta e aparelho. O servidor verifica a autorização de uso, mas não recebe os registros locais e não pode impedir acesso manual a dados já armazenados no navegador de quem controla esse dispositivo. Exportações já feitas não são revogáveis. Não sincronizar nem transferir os registros privados do titular sem autorização adicional e armazenamento autenticado com controles no servidor.
- Para um módulo futuro, cadastrar chave de visualização no catálogo `moduleCatalog` de `vitra-access` e ações no catálogo de edições, manter acesso opt-in, verificar todas as ações no servidor e testar ausência de autorização, concessão, revogação, bloqueio, isolamento de dados e clientes antigos.
