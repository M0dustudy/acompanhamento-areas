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
