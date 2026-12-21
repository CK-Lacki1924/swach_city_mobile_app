import { ComponentType, Ref, useEffect, useMemo, useRef, useState } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { WebView as RNWebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';
import { Colors } from '../theme';

// OpenStreetMap via Leaflet in a WebView: no API key, no billing account, and it runs in Expo
// Go as well as in the APK (Google Maps needs a paid-account key). Same map as the web dashboard.
// For heavy production traffic, point TILE_URL at a tile provider instead of the OSM servers.
// react-native-webview's class typing (`Component<WebViewProps & P>`, P = undefined) collapses the
// props to `never` under this TypeScript version, so give it a plain component type.
type WebViewHandle = { injectJavaScript: (script: string) => void };
const WebView = RNWebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewHandle> }>;

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; OpenStreetMap contributors';

export interface Coords {
  latitude: number;
  longitude: number;
}

export interface MapMarker extends Coords {
  id: string;
  color: string;
  title: string;
  subtitle?: string;
}

interface Props {
  center: Coords;
  zoom?: number;
  // Coloured dots with a popup; tapping the popup's link calls onOpenMarker(id)
  markers?: MapMarker[];
  openLabel?: string;
  onOpenMarker?: (id: string) => void;
  // A single draggable pin (report location); tapping the map moves it too
  pin?: Coords | null;
  onPinChange?: (coords: Coords) => void;
  style?: StyleProp<ViewStyle>;
}

const html = (center: Coords, zoom: number, interactivePin: boolean) => `<!doctype html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { height: 100%; margin: 0; background: #e8eef0; }
  .popup-title { font: 600 14px sans-serif; margin-bottom: 2px; }
  .popup-sub { font: 12px sans-serif; color: #555; margin-bottom: 6px; }
  .popup-open { font: 600 13px sans-serif; color: ${Colors.primary}; text-decoration: none; }
</style>
</head><body><div id="map"></div><script>
  const send = (msg) => window.ReactNativeWebView.postMessage(JSON.stringify(msg));
  const map = L.map('map', { zoomControl: false }).setView([${center.latitude}, ${center.longitude}], ${zoom});
  L.tileLayer('${TILE_URL}', { maxZoom: 19, attribution: '${ATTRIBUTION}' }).addTo(map);
  const layer = L.layerGroup().addTo(map);
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  window.setMarkers = (markers, openLabel) => {
    layer.clearLayers();
    markers.forEach((m) => {
      L.circleMarker([m.latitude, m.longitude], { radius: 9, color: '#fff', weight: 2, fillColor: m.color, fillOpacity: 1 })
        .bindPopup('<div class="popup-title">' + esc(m.title) + '</div><div class="popup-sub">' + esc(m.subtitle) +
          '</div><a href="#" class="popup-open" onclick="send({ type: \\'open\\', id: \\'' + m.id + '\\' }); return false;">' + esc(openLabel) + '</a>')
        .addTo(layer);
    });
  };

  const pinIcon = L.divIcon({
    className: '', iconSize: [30, 42], iconAnchor: [15, 42],
    html: '<svg width="30" height="42" viewBox="0 0 30 42"><path d="M15 0C6.7 0 0 6.7 0 15c0 11 15 27 15 27s15-16 15-27C30 6.7 23.3 0 15 0z" fill="${Colors.primary}"/><circle cx="15" cy="15" r="6" fill="#fff"/></svg>',
  });
  let pin = null;
  window.setPin = (lat, lng, fly) => {
    if (!pin) {
      pin = L.marker([lat, lng], { icon: pinIcon, draggable: true }).addTo(map);
      pin.on('dragend', () => { const p = pin.getLatLng(); send({ type: 'pin', latitude: p.lat, longitude: p.lng }); });
    } else {
      pin.setLatLng([lat, lng]);
    }
    if (fly) map.setView([lat, lng], 17);
  };
  if (${interactivePin}) {
    map.on('click', (e) => { window.setPin(e.latlng.lat, e.latlng.lng, false); send({ type: 'pin', latitude: e.latlng.lat, longitude: e.latlng.lng }); });
  }
  send({ type: 'ready' });
</script></body></html>`;

export default function OsmMap({ center, zoom = 12, markers, openLabel = 'Open', onOpenMarker, pin, onPinChange, style }: Props) {
  const webView = useRef<WebViewHandle>(null);
  const [ready, setReady] = useState(false);
  // Pin positions we reported ourselves (drag / tap) don't need to be sent back to the map
  const lastSentPin = useRef<string | null>(null);

  // Built once: later changes go through injectJavaScript so the map keeps its position
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const source = useMemo(() => ({ html: html(center, zoom, !!onPinChange) }), []);

  useEffect(() => {
    if (ready && markers) {
      webView.current?.injectJavaScript(`window.setMarkers(${JSON.stringify(markers)}, ${JSON.stringify(openLabel)}); true;`);
    }
  }, [ready, markers, openLabel]);

  useEffect(() => {
    if (!ready || !pin) return;
    const key = `${pin.latitude},${pin.longitude}`;
    if (key === lastSentPin.current) return;
    webView.current?.injectJavaScript(`window.setPin(${pin.latitude}, ${pin.longitude}, true); true;`);
  }, [ready, pin]);

  const onMessage = (event: WebViewMessageEvent) => {
    const msg = JSON.parse(event.nativeEvent.data);
    if (msg.type === 'ready') setReady(true);
    if (msg.type === 'open') onOpenMarker?.(msg.id);
    if (msg.type === 'pin') {
      lastSentPin.current = `${msg.latitude},${msg.longitude}`;
      onPinChange?.({ latitude: msg.latitude, longitude: msg.longitude });
    }
  };

  return (
    <WebView
      ref={webView}
      style={style}
      source={source}
      originWhitelist={['*']}
      onMessage={onMessage}
      javaScriptEnabled
      domStorageEnabled
      setSupportMultipleWindows={false}
      // Inside a ScrollView (report screen) the map should keep its own pan/zoom gestures
      nestedScrollEnabled
    />
  );
}
