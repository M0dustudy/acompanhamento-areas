# VITRA para Android — protótipo isolado

Branch de desenvolvimento: `feature/vitra-android-preview`. **Não altera o site publicado nem as avaliações.**

## Funcionamento proposto

- A instalação contém uma cópia de leitura dos dados e dos recursos web do VITRA, sem PDFs.
- Ao entrar com internet, o app pode consultar a versão oficial publicada no repositório `main` e guardar a versão atualizada localmente. A sincronização troca o conjunto de recursos de forma atômica.
- O visualizador do APK utiliza uma cópia local do PDF.js; cada PDF é solicitado somente quando o usuário o abre e guardado em IndexedDB. A nova abertura reutiliza o mesmo arquivo, inclusive offline.
- Os relatórios originais permanecem no GitHub; apagar o aplicativo não altera documentos oficiais.
- A autenticação permanece com o servidor Supabase. **Este protótipo requer internet para entrar novamente após fechar o app; não implementa login offline em uma nova sessão.** Nunca contornar permissões de usuário.
- O protótipo deve ser testado no aparelho antes de ser considerado produção. Mudanças na estrutura do VITRA oficial podem precisar de nova versão do APK.
- O pacote gerado por CI é um `debug APK`, assinado para testes; não é uma versão de loja.

## Compilar

No GitHub: Actions → **VITRA Android — APK de teste** → última execução → Artifacts → `VITRA-Android-Preview-APK`.

Ou no PC com Node 22, JDK 21, Android SDK e Java/Gradle:

```sh
cd android-app
npm install
npx cap add android
node prepare.mjs
npx cap sync android
cd android
./gradlew assembleDebug
```

O APK será gerado em `android/app/build/outputs/apk/debug/app-debug.apk`.

Os arquivos de estoque **não** são incluídos no APK. Há arquivos públicos do site no APK, como já ocorre no repositório; o aplicativo não deve ser usado como barreira de confidencialidade dos dados embutidos.

## Atualização de interface (24/11/2026)

- Aplicativo denominado **VITRA**, mantendo identificador de pacote para futuras atualizações assinadas.
- Sem barra superior duplicada nem botão Atualizar; puxar a tela no topo confere novas versões.
- Sem mensagens brancas persistentes; indicador discreto apenas durante sincronização.
- Verificação automática a cada 90 segundos quando em primeiro plano e ao retomar o uso.
- Controle de áreas somente pelo administrador, diretamente em cada cartão: iniciar, pausar, retomar e finalizar.
- Mostrar apenas datas realmente documentadas, preservando os valores históricos originais.
- PDF consultado pela primeira vez é salvo no armazenamento privado do aplicativo; aberturas seguintes usam a cópia local.
- Versões de teste com assinaturas diferentes podem exigir desinstalação. Atualizações futuras dependem de assinatura Android permanente.

## V4 — correção de 03/12/2026
- A branch incorpora a versão oficial de main (147bc832b0da9aad7f4a2d1ab3e441b48f50dc48), mantendo o identificador Android e os bancos locais existentes. A autorização offline oficial exige um login online válido antes da consulta e expira após sete dias; não há contorno de autenticação.
- O sincronizador não depende mais da antiga estrutura textual da autenticação. Usa SHA fixo quando disponível e recurso direto de main como alternativa. A cópia local só é substituída após reunir e verificar todos os arquivos.
- Gesto no topo, verificação automática e retorno de conexão acionam a sincronização. O aplicativo retém dados e PDFs em caso de falha. PDFs sob demanda usam o banco existente.
- APK v4 precisa ser instalado sobre a versão anterior com a mesma assinatura Android. A assinatura da instalação anterior precisa ser confirmada; não desinstalar nem limpar dados para forçar atualização.

## Regra permanente de 09/12/2026
- Toda sincronização confirmada salva integralmente os dados no IndexedDB antes de apresentá-los; reabertura offline utiliza a última cópia válida. Movimentações são sincronizadas separadamente e falhas não devem ser anunciadas como sucesso integral.
- PDFs continuam sob demanda; não pré-baixar relatórios nem limpar o armazenamento existente. Testar revisão B e falha de C e layout em todas as áreas/estoques no pipeline Android. Validação em WebView simulada não substitui instalação em aparelho real.
