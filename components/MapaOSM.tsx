// components/MapaOSM.tsx
//
// Mapa estático com OpenStreetMap + Leaflet dentro de um WebView.
// NÃO precisa de chave nem de conta do Google (substitui o react-native-maps).
// Precisa de internet para baixar o mapa. Use dentro de uma View com altura definida.

import { useMemo } from 'react';
import { Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';

type Props = {
  latitude: number;
  longitude: number;
  /** Raio de precisão em metros (desenha um círculo ao redor do ponto). */
  precisaoM?: number | null;
  /** Texto usado ao abrir no app de mapas. */
  titulo?: string;
  zoom?: number;
};

function abrirNoApp(lat: number, lng: number, titulo: string) {
  const web = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
  const nativo =
    Platform.OS === 'android'
      ? `geo:${lat},${lng}?q=${lat},${lng}(${encodeURIComponent(titulo)})`
      : `http://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(titulo)}`;
  Linking.openURL(nativo).catch(() => Linking.openURL(web).catch(() => {}));
}

export default function MapaOSM({ latitude, longitude, precisaoM, titulo = 'Local', zoom = 17 }: Props) {
  const html = useMemo(() => {
    const raio = precisaoM != null && Number.isFinite(precisaoM) ? Math.max(5, Math.round(precisaoM)) : 0;
    return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; background: #e8e6f0; }
  .leaflet-control-attribution { font-size: 9px; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<script>
  var pos = [${latitude}, ${longitude}];
  var map = L.map('map', {
    zoomControl: false, dragging: false, scrollWheelZoom: false,
    doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false
  }).setView(pos, ${zoom});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  ${raio > 0 ? `L.circle(pos, { radius: ${raio}, color: '#6A5AE0', weight: 1, fillColor: '#6A5AE0', fillOpacity: 0.15 }).addTo(map);` : ''}
  L.circleMarker(pos, {
    radius: 9, color: '#FFFFFF', weight: 3, fillColor: '#6A5AE0', fillOpacity: 1
  }).addTo(map);
</script>
</body>
</html>`;
  }, [latitude, longitude, precisaoM, zoom]);

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* pointerEvents="none": o mapa é só para ver; o toque continua rolando a tela */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <WebView
          originWhitelist={['*']}
          source={{ html }}
          javaScriptEnabled
          scrollEnabled={false}
          style={styles.web}
        />
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Abrir no aplicativo de mapas"
        activeOpacity={0.85}
        style={styles.botao}
        onPress={() => abrirNoApp(latitude, longitude, titulo)}
      >
        <Text style={styles.botaoTexto}>Abrir no mapa</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: 'transparent' },
  botao: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: '#6A5AE0',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  botaoTexto: { color: '#FFFFFF', fontFamily: 'Poppins-SemiBold', fontSize: 12 },
});