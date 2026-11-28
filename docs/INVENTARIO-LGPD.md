# Inventário de dados pessoais (LGPD) — InfasCare

Versão do rascunho: 2026-11-27. Base legal e retenção são **propostas técnicas** a validar com assessoria jurídica / encarregado (DPO) **[PENDENTE]**.

| Dado | Titular | Finalidade | Onde fica | Quem acessa | Retenção proposta | Compartilhado com | Observação |
|---|---|---|---|---|---|---|---|
| Nome, e-mail, senha (hash) | Responsável | Conta/login | Firebase Auth + `usuarios` | Próprio usuário | Enquanto a conta existir | Google (Firebase) como operador | Senha nunca visível ao app/equipe |
| CPF | Responsável | Cadastro | `usuarios` | Próprio usuário | Enquanto a conta existir | Google (operador) | **Candidato a remoção**: não há finalidade técnica clara (minimização, art. 6º III). Decisão **[PENDENTE]** |
| Telefone | Responsável / contato | Contato de alerta | `usuarios`, `responsaveis` (E.164) | Dono da conta | Até exclusão do contato/conta | Google (operador) | Só enviamos a quem o usuário cadastrou, com consentimento declarado |
| Nome/e-mail/telefone de responsáveis adicionais | Terceiro | Receber alertas | `responsaveis` | Dono da conta | Até exclusão | Google (operador) | Exige confirmação de consentimento do terceiro (`consentimento`, `consentimentoEm`) |
| Dados da criança (nome, idade/nascimento, observações) | Criança (art. 14) | Identificar quem usa a cadeirinha | `criancas` | Dono da conta | Até exclusão | Google (operador) | Dado de menor: consentimento específico do responsável legal. Evitar campos de saúde |
| Estado da cadeirinha (presença, FSR bruto, temperatura, Wi-Fi/RSSI, lastSeenAt) | Criança/uso | Funcionamento e alertas | `dispositivos` | Dono | Só o último estado (sobrescrito) | Google (operador) | Sem GPS; sem localização da cadeirinha |
| Eventos de presença/ausência | Criança/uso | Histórico real | `eventos` | Dono | **[PENDENTE]** sugerido 90 dias (job de limpeza ainda não implementado) | Google (operador) | Excluídos junto da conta |
| Alertas e notificações | Responsável | Avisar riscos | `alertas`, `notificacoes` | Dono / destinatário | **[PENDENTE]** sugerido 90 dias | Google (FCM), Expo Push | Estado: pendente/enviado/entregue/falhou |
| Métricas agregadas e anonimizadas do histórico (horários, tipos de evento/alerta, temperaturas, contagens) | Criança/uso | Gerar a "Análise com IA" do Histórico, sob demanda | Calculadas no aparelho; **não gravadas** | Google (API Gemini, `gemini-2.5-flash`) | Nenhuma no app; retenção/uso pelo Google conforme os termos da API **[PENDENTE: validar com jurídico]** | Google Gemini (operador/terceiro) | Enviado só ao tocar em "Gerar Análise com IA". **Sem** nome, e-mail, CPF, telefone, uid, deviceId ou localização. Chave em `EXPO_PUBLIC_GEMINI_API_KEY` (fica embutida no app: usar chave restrita/gratuita; avaliar mover para Cloud Function) |
| Token de push | Dispositivo do responsável | Entregar notificação | `usuarios/{uid}/tokensPush` | Dono (+ Functions) | Até logout/exclusão | Expo Push, Google/Apple | |
| Localização do celular | Responsável | Mostrar no mapa (opcional) | **Só na tela, não gravada** | Próprio usuário | Nenhuma | Provedor de mapa (renderização) | Rotulada "localização do celular" |
| Último local do celular ao detectar a cadeirinha por BLE | Responsável | Ajudar a achar/lembrar onde a cadeirinha foi vista | **Só no aparelho** (AsyncStorage, 1 registro por cadeirinha) | Próprio usuário | Até limpar dados do app / trocar de aparelho | Ninguém (mapa só renderiza) | Não é a posição da cadeirinha; sem GPS |
| Sinal BLE (RSSI) da cadeirinha | Uso | Estimar proximidade | Memória, não gravado | App | Nenhuma | — | Anúncio apenas; sem pareamento nem dados trocados |
| Solicitações LGPD | Titular | Atender direitos (art. 18) | `solicitacoesLGPD` | Titular + equipe **[PENDENTE: fluxo da equipe]** | Prazo legal/registro de prestação de contas | — | Exclusão em autoatendimento também é registrada |
| Credenciais do ESP32 (e-mail/senha de uma conta) | Responsável | Autenticar o dispositivo | `secrets.h` no firmware | Quem tiver o dispositivo físico | — | — | **Risco**: usar conta dedicada; ver matriz de riscos |

## Terceiros de IA
A análise do Histórico usa a API do Google Gemini. O envio é manual (botão), agregado e anonimizado; ver a linha correspondente na tabela. Pendências: confirmar base legal/consentimento específico para esse envio, a política de retenção do provedor na camada gratuita e se a chave deve ficar no servidor.

## Sem rastreadores
Não há SDK de analytics, publicidade ou rastreamento no `package.json`. Cookies: o app móvel não usa; versão web (Expo) usa apenas armazenamento local necessário à sessão.

## Direitos já atendidos no app
Acesso/portabilidade (exportar meus dados em JSON), correção (perfil/crianças/responsáveis), eliminação (excluir conta com reautenticação), revogação de consentimento e demais pedidos (formulário que grava em `solicitacoesLGPD`), informação (telas legais).

## Pendências
Canal do encarregado, dados da empresa, política de retenção automática (job), revisão jurídica, decisão sobre o CPF, atendimento das solicitações pela equipe (painel ou processo manual).
