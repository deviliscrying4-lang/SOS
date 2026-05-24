import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  Animated, Share, Linking, ActivityIndicator,
} from 'react-native';
import MapView, { Marker, Circle, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { colors, radius, spacing, shadow } from '../theme';

// ── Category config (mirrors CATEGORIES in mapsc.js) ──
const CATEGORIES = {
  hospital: { label: 'Hospital',     color: colors.mint,  icon: '🏥', osmTag: 'amenity=hospital'      },
  police:   { label: 'Police',       color: colors.cyan,  icon: '🚔', osmTag: 'amenity=police'         },
  fire:     { label: 'Fire Station', color: '#ffb347',    icon: '🚒', osmTag: 'amenity=fire_station'   },
  pharmacy: { label: 'Pharmacy',     color: colors.blue,  icon: '💊', osmTag: 'amenity=pharmacy'       },
};

const FILTERS = ['all', 'hospital', 'police', 'fire', 'pharmacy'];

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function mockNearby(lat, lon) {
  return [
    { name: 'Lilavati Hospital',           type: 'hospital',  dlat:  0.012, dlon:  0.008 },
    { name: 'Breach Candy Hospital',        type: 'hospital',  dlat: -0.018, dlon:  0.003 },
    { name: 'Bandra Police Station',        type: 'police',    dlat:  0.006, dlon: -0.011 },
    { name: 'Khar Police Station',          type: 'police',    dlat: -0.009, dlon:  0.014 },
    { name: 'Bandra Fire Station',          type: 'fire',      dlat:  0.014, dlon: -0.006 },
    { name: 'MedPlus Pharmacy',             type: 'pharmacy',  dlat:  0.003, dlon:  0.005 },
    { name: 'Apollo Pharmacy',              type: 'pharmacy',  dlat: -0.007, dlon: -0.009 },
  ].map((p, i) => ({
    id: i, name: p.name, type: p.type,
    lat: lat + p.dlat, lon: lon + p.dlon,
    dist: haversine(lat, lon, lat + p.dlat, lon + p.dlon),
  })).sort((a, b) => a.dist - b.dist);
}

export default function MapsScreen() {
  const insets = useSafeAreaInsets();
  const mapRef = useRef(null);

  const [userLat, setUserLat]     = useState(19.076);
  const [userLon, setUserLon]     = useState(72.8777);
  const [locReady, setLocReady]   = useState(false);
  const [loading, setLoading]     = useState(true);
  const [places, setPlaces]       = useState([]);
  const [filter, setFilter]       = useState('all');
  const [selected, setSelected]   = useState(null);
  const panelAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => { initLocation(); }, []);

  async function initLocation() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    let lat = 19.076, lon = 72.8777;
    if (status === 'granted') {
      try {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        lat = pos.coords.latitude; lon = pos.coords.longitude;
      } catch { /* fallback */ }
    }
    setUserLat(lat); setUserLon(lon); setLocReady(true);
    mapRef.current?.animateToRegion({ latitude: lat, longitude: lon, latitudeDelta: 0.04, longitudeDelta: 0.04 }, 400);
    fetchNearby(lat, lon);
  }

  async function fetchNearby(lat, lon) {
    const radius = 2000;
    const q = Object.values(CATEGORIES).map(c => `node[${c.osmTag}](around:${radius},${lat},${lon});`).join('');
    const query = `[out:json][timeout:10];(${q});out body;`;
    try {
      const res  = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
      const data = await res.json();
      const items = (data.elements || [])
        .filter(el => el.lat && el.lon)
        .map(el => {
          const type = detectType(el.tags || {});
          if (!type) return null;
          return { id: el.id, name: el.tags?.name || CATEGORIES[type]?.label, type, lat: el.lat, lon: el.lon, dist: haversine(lat, lon, el.lat, el.lon) };
        })
        .filter(Boolean)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 20);
      setPlaces(items.length > 0 ? items : mockNearby(lat, lon));
    } catch {
      setPlaces(mockNearby(lat, lon));
    } finally {
      setLoading(false);
    }
  }

  function detectType(tags) {
    if (tags.amenity === 'hospital')       return 'hospital';
    if (tags.amenity === 'police')         return 'police';
    if (tags.amenity === 'fire_station')   return 'fire';
    if (tags.amenity === 'pharmacy')       return 'pharmacy';
    return null;
  }

  const showPanel = useCallback((place) => {
    setSelected(place);
    Animated.spring(panelAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 10 }).start();
  }, [panelAnim]);

  const hidePanel = useCallback(() => {
    Animated.timing(panelAnim, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setSelected(null));
  }, [panelAnim]);

  const filtered = filter === 'all' ? places : places.filter(p => p.type === filter);

  const panelTranslate = panelAnim.interpolate({ inputRange: [0, 1], outputRange: [240, 0] });

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Text style={styles.logoMark}>⬡</Text>
          <Text style={styles.logoText}>SafeSignal</Text>
        </View>
        <View style={styles.nearbyBadge}>
          <View style={styles.nearbyDot} />
          <Text style={styles.nearbyLabel}>NEARBY SAFE PLACES</Text>
        </View>
      </View>

      {/* Filter chips */}
      <ScrollView
        horizontal
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
        showsHorizontalScrollIndicator={false}
      >
        {FILTERS.map(f => {
          const active = filter === f;
          const cfg = CATEGORIES[f];
          const chipColor = cfg ? cfg.color : colors.cyan;
          return (
            <TouchableOpacity
              key={f}
              style={[styles.chip, active && { backgroundColor: `${chipColor}18`, borderColor: `${chipColor}55` }]}
              onPress={() => setFilter(f)}
              activeOpacity={0.7}
            >
              {cfg && <Text style={styles.chipDot}>{cfg.icon}</Text>}
              <Text style={[styles.chipText, active && { color: chipColor }]}>
                {f === 'all' ? 'ALL' : cfg.label.toUpperCase()}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Map */}
      <View style={styles.mapWrap}>
        {loading && (
          <View style={styles.loader}>
            <ActivityIndicator color={colors.cyan} size="large" />
            <Text style={styles.loaderText}>LOCATING YOU…</Text>
          </View>
        )}
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          customMapStyle={darkMapStyle}
          initialRegion={{ latitude: 19.076, longitude: 72.8777, latitudeDelta: 0.04, longitudeDelta: 0.04 }}
          onPress={hidePanel}
          showsUserLocation={false}
          showsCompass={false}
          showsMyLocationButton={false}
        >
          {/* User marker */}
          {locReady && (
            <>
              <Marker coordinate={{ latitude: userLat, longitude: userLon }} anchor={{ x: 0.5, y: 0.5 }}>
                <View style={styles.userDot} />
              </Marker>
              <Circle
                center={{ latitude: userLat, longitude: userLon }}
                radius={80}
                strokeColor="rgba(255,95,109,0.5)"
                fillColor="rgba(255,95,109,0.06)"
                strokeWidth={1}
              />
            </>
          )}

          {/* Place markers */}
          {filtered.map(p => {
            const cfg = CATEGORIES[p.type];
            return (
              <Marker
                key={p.id}
                coordinate={{ latitude: p.lat, longitude: p.lon }}
                anchor={{ x: 0.5, y: 0.5 }}
                onPress={() => showPanel(p)}
              >
                <View style={[styles.placeMarker, { borderColor: cfg.color, backgroundColor: `${cfg.color}18` }]}>
                  <Text style={styles.placeMarkerIcon}>{cfg.icon}</Text>
                </View>
              </Marker>
            );
          })}
        </MapView>
      </View>

      {/* Place detail panel */}
      {selected && (
        <Animated.View style={[styles.panel, { transform: [{ translateY: panelTranslate }] }]}>
          <View style={styles.panelHandle} />
          <Text style={[styles.panelType, { color: CATEGORIES[selected.type]?.color }]}>
            {CATEGORIES[selected.type]?.label.toUpperCase()}
          </Text>
          <Text style={styles.panelName}>{selected.name}</Text>
          <Text style={styles.panelDist}>
            {selected.dist < 1000 ? `${Math.round(selected.dist)}m away` : `${(selected.dist / 1000).toFixed(1)} km away`}
          </Text>
          <View style={styles.panelActions}>
            <TouchableOpacity
              style={[styles.panelBtn, styles.panelBtnNav]}
              onPress={() => Linking.openURL(`https://maps.google.com/?q=${selected.lat},${selected.lon}&saddr=${userLat},${userLon}`)}
            >
              <Text style={[styles.panelBtnText, { color: colors.cyan }]}>▶ NAVIGATE</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.panelBtn, styles.panelBtnShare]}
              onPress={() => Share.share({ message: `SafeSignal — ${selected.name}: https://maps.google.com/?q=${selected.lat},${selected.lon}` })}
            >
              <Text style={[styles.panelBtnText, { color: colors.textSecondary }]}>⇪ SHARE</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

// Google Maps dark style matching CartoDB Dark Matter used on web
const darkMapStyle = [
  { elementType: 'geometry',        stylers: [{ color: '#060c1a' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#040810' }] },
  { elementType: 'labels.text.fill',   stylers: [{ color: '#334d66' }] },
  { featureType: 'road',            elementType: 'geometry', stylers: [{ color: '#0a1525' }] },
  { featureType: 'road',            elementType: 'geometry.stroke', stylers: [{ color: '#060d1e' }] },
  { featureType: 'road.highway',    elementType: 'geometry', stylers: [{ color: '#0d1f3a' }] },
  { featureType: 'water',           elementType: 'geometry', stylers: [{ color: '#030810' }] },
  { featureType: 'poi',             stylers: [{ visibility: 'off' }] },
  { featureType: 'transit',         elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative',  elementType: 'geometry.stroke', stylers: [{ color: '#0a1525' }] },
];

const styles = StyleSheet.create({
  screen:       { flex: 1, backgroundColor: colors.bgDeep },
  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  logoRow:      { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoMark:     { fontSize: 18, color: colors.cyan },
  logoText:     { fontSize: 16, fontWeight: '600', color: colors.textPrimary, letterSpacing: 0.8 },
  nearbyBadge:  { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 11, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderBright, backgroundColor: colors.cyanGlow },
  nearbyDot:    { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.mint },
  nearbyLabel:  { fontFamily: 'Courier New', fontSize: 9, color: colors.mint, letterSpacing: 1 },
  filterScroll: { flexGrow: 0 },
  filterContent:{ paddingHorizontal: spacing.lg, paddingBottom: 10, gap: 7, flexDirection: 'row' },
  chip:         { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgCard },
  chipDot:      { fontSize: 11 },
  chipText:     { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 0.8, color: colors.textMuted },
  mapWrap:      { flex: 1, position: 'relative' },
  map:          { flex: 1 },
  loader:       { ...StyleSheet.absoluteFillObject, zIndex: 10, backgroundColor: colors.bgDeep, alignItems: 'center', justifyContent: 'center', gap: 14 },
  loaderText:   { fontFamily: 'Courier New', fontSize: 11, color: colors.textMuted, letterSpacing: 1.2 },
  userDot:      { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.alertRed, borderWidth: 2.5, borderColor: 'rgba(255,255,255,0.85)' },
  placeMarker:  { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  placeMarkerIcon:{ fontSize: 14 },
  panel:        { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(6,10,24,0.97)', borderTopWidth: 1, borderTopColor: colors.borderBright, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, paddingBottom: spacing.xl, ...shadow.card },
  panelHandle:  { width: 36, height: 3, borderRadius: 2, backgroundColor: colors.borderBright, alignSelf: 'center', marginBottom: 14 },
  panelType:    { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1.4, marginBottom: 4 },
  panelName:    { fontSize: 18, fontWeight: '600', color: colors.textPrimary, marginBottom: 4 },
  panelDist:    { fontFamily: 'Courier New', fontSize: 11, color: colors.textMuted, marginBottom: 16 },
  panelActions: { flexDirection: 'row', gap: 10 },
  panelBtn:     { flex: 1, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1, alignItems: 'center' },
  panelBtnNav:  { backgroundColor: colors.cyanGlow, borderColor: 'rgba(92,224,255,0.35)' },
  panelBtnShare:{ backgroundColor: colors.bgCard, borderColor: colors.border },
  panelBtnText: { fontFamily: 'Courier New', fontSize: 11, letterSpacing: 0.8 },
});
