# Plano de testes — InfasCare

## Automatizados (rodados nesta revisão)
- `npm test` → 39 testes: estados de presença (inclui limite de 75 s, cache, nunca "ausente" quando offline), validação de telefone/e-mail, documentos legais completos sem dados inventados, ausência de dados fictícios no código.
- `firmware-tests/run.sh` → compila o firmware no PC e valida (inclui os alertas "detectada"/"retirada"): solto⇒0, pressionado⇒1, picos não travam o estado, toque curto ignorado.
- `npx tsc --noEmit` → apenas erros antigos conhecidos (ver relatório).

## Cenários do prompt (manuais)
| # | Cenário | Como testar | Precisa de | Resultado esperado |
|---|---|---|---|---|
| 1 | Criança presente | Pressionar o FSR; olhar Serial (`presenca=1`) e o app | ESP32 + Wi-Fi + app | Card "Presente" em poucos segundos |
| 2 | Criança removida | Soltar o FSR por ~3 s | idem | Serial `presenca=0`; app "Ausente"; evento no Histórico; alerta se `ALERT_ON_ABSENCE=1` |
| 3 | ESP32 offline | Desligar a placa/Wi-Fi e esperar >75 s | idem | App "Offline" (nunca presente/ausente) |
| 4 | Responsável recebe alerta | Cadastrar responsável com consentimento, forçar alerta | Functions (Blaze), dev build, EAS projectId, índice de `eventos` | Notificação no celular; estado "entregue" |
| 5 | Localização por Bluetooth | Dev build; ligar BT; aproximar/afastar a cadeirinha (~0,5 m / ~10 m); desligar o ESP32; desligar o BT do celular | ESP32 (firmware v1.3.0) + dev build | "Muito perto/Perto/Longe"; após ~15 s sem sinal "não encontrada"; "Bluetooth desligado"; último local aparece com rótulo "local do celular" |
| 4b | Alertas de presença | Pressionar o FSR (≥3 s) e depois soltar | ESP32 v1.4.0 + Functions + push | Alertas "Criança detectada" (verde) e "Criança retirada" na aba Alertas e push para dono e responsáveis com a preferência ligada |
| 4c | Cadeirinha sem comunicação | Pressionar o FSR e desligar o ESP32; esperar até ~6 min | Functions (`verificarDispositivos`, a cada 5 min) | Alerta **crítico** "sem comunicação (criança estava presente)"; sem criança: alerta de conexão só para o dono; um único alerta por queda |
| 6 | LGPD | Exportar dados, abrir solicitação, excluir conta de teste | app + Firebase | Registro em `solicitacoesLGPD`; dados removidos |

## Não foi possível testar aqui
Hardware real, Firestore/Functions reais, push em aparelho, emulador de regras (download bloqueado), leitor de tela real.
