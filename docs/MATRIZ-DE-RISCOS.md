# Matriz de riscos — InfasCare

Prob./Sev.: B=baixa, M=média, A=alta.

| # | Risco | Causa | Impacto | Prob. | Sev. | Prevenção / correção aplicada | Responsável |
|---|---|---|---|---|---|---|---|
| 1 | App mostra "criança presente" sem estar | Estado travado, cache, ESP32 offline | Falsa segurança (crítico) | M | A | Fonte única `estadoPresenca`; offline após 75 s; cache ⇒ desconhecido; janela deslizante no firmware; testes | Dev |
| 2 | Alerta não chega ao responsável | Functions não implantadas, sem Blaze, sem token, push só em dev build | Responsável não é avisado | A (até configurar) | A | Estados pendente/enviado/entregue/falhou no histórico, sem "enviado" falso; configurar Blaze/EAS | Dev + Titular |
| 3 | Sensor FSR desconectado não detectado | Pull-down 10 kΩ: fio solto lê 0 = "ausente" | Confunde desconexão com ausência | M | M | Limite do hardware documentado; exigir resistor/divisor com leitura de falha ou sensor com pino de checagem | Hardware |
| 4 | Conta de pessoa embutida no ESP32 + `setInsecure()` | Atalho de prototipagem | Vazamento de credenciais; MITM | M | A | Regras limitam ao dono; **a fazer**: conta dedicada do dispositivo, pinning de certificado/CA raiz | Dev |
| 5 | Regras do Firestore frouxas | Regras não publicadas | Acesso indevido a dados de menores | M | A | `firestore.rules` restritivo (dono); **publicar** e testar no emulator (não testado aqui) | Dev |
| 6 | Dado de criança em excesso (CPF etc.) | Coleta além do necessário | Não conformidade LGPD art. 6º/14 | M | M | Inventário; candidato a remoção do CPF | Titular/DPO |
| 7 | Textos legais incorretos | Rascunho sem revisão | Risco jurídico | A | M | Marcados como rascunho + [PENDENTE]; revisão jurídica | Jurídico |
| 8 | Falso positivo/negativo por ruído do FSR | Picos, contato ruim | Alertas indevidos ou perdidos | M | M | Histerese + janela 70%/20%; simulação com ruído | Dev/Hardware |
| 9 | Notificação duplicada | Reentrega de trigger | Ruído | B | B | IDs determinísticos de notificação | Dev |
| 10 | Expectativa errada de "monitoramento" | Marketing | Descuido de adultos | M | A | Aviso em Termos/Privacidade: não substitui a supervisão | Titular |
| 11 | Retenção indefinida de eventos | Sem job de limpeza | Dados guardados além do necessário | A | B | **A implementar** (Scheduled Function) após definir prazo | Dev |
| 12 | Wi-Fi/Firestore indisponível | Rede | Sem telemetria | M | M | Estado "offline" no app; retentativas no firmware | Dev |
| 13 | RSSI interpretado como distância exata | Sinal varia com obstáculos | Falsa confiança sobre onde está a cadeirinha | A | M | Texto "estimativa"; 3 faixas; "não encontrada" após 15 s; último local rotulado como do celular | Dev |
| 14 | BLE não funciona no Expo Go / permissões negadas | Módulo nativo | Sem proximidade | M | B | Mensagem clara de estado (indisponível/sem permissão/BT desligado); exige dev build | Dev |
| 15 | Queda do ESP32 sem aviso | A placa não consegue avisar que caiu | Responsável acha que está tudo bem | M | A | `verificarDispositivos` (servidor) alerta após 75 s sem sinal, crítico se havia criança; atraso de até 5 min entre verificações; depende de Functions/Blaze | Dev |
| 16 | Esquecimento de criança no carro | Sem sensor de carro/GPS | Não detectado automaticamente | M | A | **Não coberto**: o sistema só sabe presença e proximidade BLE; próximo passo: alerta de afastamento do celular com criança presente | Dev/Produto |
