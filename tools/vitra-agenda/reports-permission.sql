-- Somente catálogo; nenhuma permissão é concedida, nenhum dado é alterado.
begin;
insert into public.vitra_action_catalog(key,label,description,module_label,sort_order)
values
 ('reports_write','Registrar avaliações','Criar e salvar avaliações de degrana no histórico local da própria conta.','Relatórios',310),
 ('reports_export','Exportar relatórios','Gerar PDF, copiar relatório e exportar backup da própria conta.','Relatórios',320),
 ('reports_restore','Restaurar histórico','Importar backup exclusivo da própria conta, sem substituir registros existentes.','Relatórios',330)
on conflict(key) do nothing;
commit;
