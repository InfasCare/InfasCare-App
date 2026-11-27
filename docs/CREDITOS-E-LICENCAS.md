# Créditos e licenças — InfasCare

> Documento de transparência. Itens marcados **[A CONFIRMAR]** precisam de confirmação do titular antes da publicação.

## Dependências diretas do app (licenças lidas dos pacotes instalados)

| Pacote | Versão | Licença |
|---|---|---|
| @expo/vector-icons | 15.1.1 | MIT |
| @react-native-async-storage/async-storage | 2.2.0 | MIT |
| @react-navigation/elements | 2.9.25 | MIT |
| @react-navigation/bottom-tabs | 7.18.2 | MIT |
| @react-navigation/native | 7.3.3 | MIT |
| expo | 54.0.35 | MIT |
| expo-av | 16.0.8 | MIT |
| expo-constants | 18.0.13 | MIT |
| expo-font | 14.0.12 | MIT |
| expo-haptics | 15.0.8 | MIT |
| expo-image | 3.0.11 | MIT |
| expo-linking | 8.0.12 | MIT |
| expo-local-authentication | 17.0.8 | MIT |
| expo-location | 19.0.8 | MIT |
| expo-notifications | 0.32.17 | MIT |
| expo-router | 6.0.24 | MIT |
| expo-splash-screen | 31.0.13 | MIT |
| expo-status-bar | 3.0.9 | MIT |
| expo-symbols | 1.0.8 | MIT |
| expo-system-ui | 6.0.9 | MIT |
| expo-web-browser | 15.0.11 | MIT |
| firebase | 12.19.0 | Apache-2.0 |
| lucide-react-native | 1.21.0 | ISC |
| react | 19.1.0 | MIT |
| react-dom | 19.1.0 | MIT |
| react-native | 0.81.5 | MIT |
| react-native-gesture-handler | 2.28.0 | MIT |
| react-native-maps | 1.20.1 | MIT |
| react-native-masked-text | 1.13.0 | ISC |
| react-native-reanimated | 4.1.7 | MIT |
| react-native-safe-area-context | 5.6.2 | MIT |
| react-native-screens | 4.16.0 | MIT |
| react-native-svg | 15.12.1 | MIT |
| react-native-web | 0.21.2 | MIT |
| react-native-worklets | 0.5.1 | MIT |

Todas as dependências diretas usam licenças permissivas (MIT, ISC, Apache-2.0). Entre as ~940 dependências transitivas predominam MIT (744), Apache-2.0 (78), ISC (44) e BSD; há 3 pacotes com MPL-2.0 (copyleft fraco, por arquivo) e 3 sem campo de licença declarado — **[A CONFIRMAR]** com `npx license-checker --production` antes de publicar nas lojas. Apache-2.0 e MIT exigem manter os avisos de copyright ao redistribuir.

## Firmware (ESP32)
- ArduinoJson v7 — MIT (Benoît Blanchon).
- Arduino-ESP32 core (WiFi, HTTPClient, WiFiClientSecure) — LGPL-2.1 / Apache-2.0 conforme módulo.
- Biblioteca DHT (se `ENABLE_TEMPERATURE=1`) — MIT (Adafruit) **[A CONFIRMAR a biblioteca exata usada]**.

## Fontes
- Poppins (Regular, Medium, SemiBold) — SIL Open Font License 1.1 (Indian Type Foundry). Uso e redistribuição permitidos; não vender a fonte isoladamente.

## Imagens, ícones e sons (`assets/`)
- Ícones de interface: `@expo/vector-icons` (conjuntos Ionicons — MIT; demais conforme cada conjunto) e `lucide-react-native` (ISC).
- Imagens de `assets/images` (ícone do app, cadeirinha, marcadores de mapa) e sons de `assets/sounds`: **origem/autoria [A CONFIRMAR]**. Se não foram criadas pela equipe, é preciso registrar autor, licença e link aqui, ou substituí-las. Nada foi copiado de terceiros por esta revisão.

## Mapas
- Mapas exibidos via `react-native-maps` (Google Maps no Android; Apple Maps no iOS). Os termos e a atribuição do provedor de mapa valem para o uso em produção.

## Serviços de terceiros
- Firebase (Google LLC): Authentication, Firestore, Cloud Functions, Cloud Messaging.
- Expo Push Service (650 Industries, Inc.): entrega de notificações.
Estão listados também em `Compartilhamento` (tela legal do app).

## Autoria
Código do projeto InfasCare: titular **[PENDENTE: razão social / nome do responsável]**.
