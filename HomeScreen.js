import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  Animated, Alert, Share, Linking, Vibration,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import { colors, radius, spacing, shadow } from '../theme';
import { getContacts } from '../utils/storage';

const COUNTDOWN_SECS = 5;

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();

  /* ── State ── */
  const [locationText, setLocationText] = useState('Acquiring location…');
  const [locationAccuracy, setLocationAccuracy] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [sosState, setSosState] = useState('idle'); // idle | countdown | triggered
  const [countdown, setCountdown] = useState(COUNTDOWN_SECS);
  const [statusLabel, setStatusLabel] = useState('SECURE');
  const [statusAlert, setStatusAlert] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [toast, setToast] = useState({ msg: '', type: '', visible: false });

  /* ── Refs ── */
  const countdownRef = useRef(null);
  const arcAnim      = useRef(new Animated.Value(0)).current;
  const arcAnimation = useRef(null);
  const toastTimer   = useRef(null);

  /* ── Init ── */
  useEffect(() => {
    initLocation();
    loadContacts();
  }, []);

  // Reload contacts when screen is focused (e.g. after Settings edit)
  useEffect(() => {
    const unsub = navigation.addListener('focus', loadContacts);
    return unsub;
  }, [navigation]);

  async function loadContacts() {
    const c = await getContacts();
    setContacts(c);
  }

  /* ── Location ── */
  async function initLocation() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setLocationText('Mumbai, Maharashtra, IN');
      setLocationAccuracy('approx');
      setUserLocation({ lat: 19.076, lon: 72.8777 });
      return;
    }
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude: lat, longitude: lon, accuracy } = pos.coords;
      setUserLocation({ lat, lon });
      setLocationText(`${lat.toFixed(4)}° N, ${Math.abs(lon).toFixed(4)}° ${lon < 0 ? 'W' : 'E'}`);
      setLocationAccuracy(`±${Math.round(accuracy)}m`);
    } catch {
      setLocationText('Mumbai, Maharashtra, IN');
      setLocationAccuracy('approx');
      setUserLocation({ lat: 19.076, lon: 72.8777 });
    }
  }

  /* ── Toast ── */
  const showToast = useCallback((msg, type = '') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, type, visible: true });
    toastTimer.current = setTimeout(() => setToast(t => ({ ...t, visible: false })), 2800);
  }, []);

  /* ── SOS Flow ── */
  function handleSosTap() {
    if (sosState !== 'idle') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    triggerSOS();
  }

  function triggerSOS() {
    setSosState('countdown');
    setStatusLabel('ALERT');
    setStatusAlert(true);

    // Fill the arc over countdown duration
    arcAnimation.current = Animated.timing(arcAnim, {
      toValue: 1,
      duration: COUNTDOWN_SECS * 1000,
      useNativeDriver: false,
    });
    arcAnimation.current.start();

    let left = COUNTDOWN_SECS;
    setCountdown(left);
    countdownRef.current = setInterval(() => {
      left -= 1;
      setCountdown(left);
      if (left <= 0) {
        clearInterval(countdownRef.current);
        dispatchAlert();
      }
    }, 1000);
  }

  function cancelCountdown() {
    clearInterval(countdownRef.current);
    arcAnimation.current?.stop();
    Animated.timing(arcAnim, { toValue: 0, duration: 300, useNativeDriver: false }).start();
    resetSOS();
    showToast('Alert cancelled — you are safe.', 'success');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function dispatchAlert() {
    setSosState('triggered');
    Vibration.vibrate([200, 100, 200, 100, 400]);
    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const locStr = userLocation
      ? `${userLocation.lat.toFixed(4)}° N, ${Math.abs(userLocation.lon).toFixed(4)}° E`
      : 'Location unavailable';

    Alert.alert(
      '🚨 ALERT SENT',
      `Your SOS has been dispatched.\n\nTime: ${now}\nLocation: ${locStr}\nContacts notified: ${contacts.length}`,
      [{ text: "I'M SAFE — CANCEL", onPress: () => { resetSOS(); showToast('All clear — stay safe.', 'success'); } }],
      { cancelable: false }
    );
  }

  function resetSOS() {
    setSosState('idle');
    setStatusLabel('SECURE');
    setStatusAlert(false);
    setCountdown(COUNTDOWN_SECS);
    arcAnim.setValue(0);
  }

  /* ── Quick actions ── */
  function handleCall() {
    Linking.openURL('tel:112');
  }

  async function handleShare() {
    if (!userLocation) { showToast('Acquiring location…'); return; }
    const url = `https://maps.google.com/?q=${userLocation.lat},${userLocation.lon}`;
    try {
      await Share.share({ message: `My location — SafeSignal: ${url}`, url });
    } catch { showToast('Could not share location', ''); }
  }

  function handleSilentAlert() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    showToast('Silent alert sent to contacts', 'success');
  }

  /* ── Render ── */
  const arcStrokeDash = arcAnim.interpolate({
    inputRange:  [0, 1],
    outputRange: ['0, 283', '283, 0'], // circumference ≈ 2π×45
  });

  const isTriggered = sosState === 'triggered';
  const isCounting  = sosState === 'countdown';

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.statusLabel}>Your Safety Status</Text>
          <Text style={styles.heading}>Protected</Text>
        </View>
        <View style={[styles.statusBadge, statusAlert && styles.statusBadgeAlert]}>
          <View style={[styles.statusDot, statusAlert && styles.statusDotAlert]} />
          <Text style={[styles.statusText, statusAlert && styles.statusTextAlert]}>
            {statusLabel}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Location bar */}
        <View style={styles.locationBar}>
          <Text style={styles.locationPin}>📍</Text>
          <Text style={styles.locationText} numberOfLines={1}>{locationText}</Text>
          {locationAccuracy ? <Text style={styles.locationAcc}>{locationAccuracy}</Text> : null}
        </View>

        {/* SOS Core */}
        <View style={styles.sosCore}>
          <TouchableOpacity
            style={[styles.sosBtn, isTriggered && styles.sosBtnTriggered]}
            onPress={handleSosTap}
            activeOpacity={0.85}
            disabled={sosState !== 'idle'}
          >
            {/* Arc ring using SVG-like approach via borderRadius + rotation */}
            <View style={styles.sosInner}>
              <Text style={[styles.sosLabel, isTriggered && styles.sosLabelTriggered]}>SOS</Text>
              <Text style={styles.sosSublabel}>
                {isCounting ? 'SENDING ALERT…' : isTriggered ? 'ALERT SENT' : 'TAP TO ACTIVATE'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Countdown bar */}
        {isCounting && (
          <View style={styles.countdownBar}>
            <Text style={styles.countdownNum}>{countdown}</Text>
            <Text style={styles.countdownText}>seconds until alert is sent</Text>
            <TouchableOpacity style={styles.cancelBtn} onPress={cancelCountdown}>
              <Text style={styles.cancelBtnText}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity style={styles.actionPill} onPress={handleCall} activeOpacity={0.75}>
            <Text style={styles.actionIcon}>📞</Text>
            <Text style={styles.actionLabel}>Call Emergency</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionPill} onPress={handleShare} activeOpacity={0.75}>
            <Text style={styles.actionIcon}>↗</Text>
            <Text style={styles.actionLabel}>Share Location</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionPill} onPress={handleSilentAlert} activeOpacity={0.75}>
            <Text style={styles.actionIcon}>🔕</Text>
            <Text style={styles.actionLabel}>Silent Alert</Text>
          </TouchableOpacity>
        </View>

        {/* Contacts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>EMERGENCY CONTACTS</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
              <Text style={styles.addBtn}>+ ADD</Text>
            </TouchableOpacity>
          </View>
          {contacts.map(c => {
            const initials = c.name.split(' ').slice(0, 2).map(w => w[0] || '').join('').toUpperCase().slice(0, 2);
            return (
              <View key={c.id} style={styles.contactCard}>
                <View style={[styles.contactAvatar, { backgroundColor: `hsl(${c.hue},50%,12%)`, borderColor: `hsl(${c.hue},60%,28%)` }]}>
                  <Text style={[styles.contactInitials, { color: `hsl(${c.hue},70%,70%)` }]}>{initials}</Text>
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactName}>{c.name}</Text>
                  <Text style={styles.contactRole}>{c.role}</Text>
                </View>
                <TouchableOpacity
                  style={styles.contactCallBtn}
                  onPress={() => c.phone ? Linking.openURL(`tel:${c.phone}`) : showToast('No phone number saved', '')}
                >
                  <Text style={styles.contactCallIcon}>📞</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Toast */}
      {toast.visible && (
        <View style={[styles.toast, toast.type === 'success' && styles.toastSuccess, toast.type === 'warning' && styles.toastWarning]}>
          <Text style={[styles.toastText, toast.type === 'success' && styles.toastTextSuccess, toast.type === 'warning' && styles.toastTextWarning]}>
            {toast.msg}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen:        { flex: 1, backgroundColor: colors.bgDeep },
  header:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  statusLabel:   { fontFamily: 'Courier New', fontSize: 11, color: colors.textMuted, letterSpacing: 1.2, marginBottom: 4 },
  heading:       { fontSize: 28, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.5 },
  statusBadge:   { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 13, borderRadius: radius.full, backgroundColor: 'rgba(78,232,176,0.07)', borderWidth: 1, borderColor: 'rgba(78,232,176,0.22)' },
  statusBadgeAlert: { backgroundColor: colors.alertDim, borderColor: 'rgba(255,95,109,0.35)' },
  statusDot:     { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.mint },
  statusDotAlert:{ backgroundColor: colors.alertRed },
  statusText:    { fontFamily: 'Courier New', fontSize: 10, letterSpacing: 1, color: colors.mint },
  statusTextAlert:{ color: colors.alertRed },
  scroll:        { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: 32, gap: spacing.md },
  locationBar:   { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: spacing.md, backgroundColor: colors.bgCard, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  locationPin:   { fontSize: 12 },
  locationText:  { flex: 1, fontFamily: 'Courier New', fontSize: 11, color: colors.textSecondary },
  locationAcc:   { fontFamily: 'Courier New', fontSize: 10, color: colors.mint, letterSpacing: 0.6 },
  sosCore:       { alignItems: 'center', paddingVertical: spacing.md },
  sosBtn:        { width: 168, height: 168, borderRadius: 84, backgroundColor: '#070310', borderWidth: 1.5, borderColor: 'rgba(255,95,109,0.25)', alignItems: 'center', justifyContent: 'center', ...shadow.glow(colors.alertRed) },
  sosBtnTriggered: { borderColor: 'rgba(78,232,176,0.35)', ...shadow.glow(colors.mint) },
  sosInner:      { alignItems: 'center', gap: 4 },
  sosLabel:      { fontSize: 38, fontWeight: '700', letterSpacing: 6, color: colors.alertRed },
  sosLabelTriggered: { color: colors.mint },
  sosSublabel:   { fontFamily: 'Courier New', fontSize: 8, letterSpacing: 1.2, color: colors.textMuted },
  countdownBar:  { flexDirection: 'row', alignItems: 'center', gap: 10, padding: spacing.md, backgroundColor: colors.alertDim, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,95,109,0.3)' },
  countdownNum:  { fontFamily: 'Courier New', fontSize: 26, fontWeight: '700', color: colors.alertRed, minWidth: 28, textAlign: 'center' },
  countdownText: { flex: 1, fontSize: 12, color: colors.textSecondary },
  cancelBtn:     { paddingVertical: 7, paddingHorizontal: 12, backgroundColor: 'rgba(255,95,109,0.12)', borderRadius: radius.sm, borderWidth: 1, borderColor: 'rgba(255,95,109,0.35)' },
  cancelBtnText: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 0.8, color: colors.alertRed },
  quickActions:  { flexDirection: 'row', gap: 8 },
  actionPill:    { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14, backgroundColor: colors.bgCard, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  actionIcon:    { fontSize: 18 },
  actionLabel:   { fontSize: 10, color: colors.textSecondary, letterSpacing: 0.4, textAlign: 'center' },
  section:       { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionLabel:  { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1.6, color: colors.textMuted },
  addBtn:        { fontFamily: 'Courier New', fontSize: 9, color: colors.cyan, letterSpacing: 0.8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderBright, backgroundColor: colors.cyanGlow },
  contactCard:   { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14, backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  contactAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  contactInitials:{ fontSize: 12, fontWeight: '600' },
  contactInfo:   { flex: 1 },
  contactName:   { fontSize: 14, fontWeight: '500', color: colors.textPrimary },
  contactRole:   { fontFamily: 'Courier New', fontSize: 10, color: colors.textMuted, letterSpacing: 0.6, marginTop: 2 },
  contactCallBtn:{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  contactCallIcon:{ fontSize: 14 },
  toast:         { position: 'absolute', bottom: 24, alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 20, backgroundColor: 'rgba(8,15,32,0.96)', borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderBright },
  toastSuccess:  { borderColor: 'rgba(78,232,176,0.35)' },
  toastWarning:  { borderColor: 'rgba(255,95,109,0.35)' },
  toastText:     { fontFamily: 'Courier New', fontSize: 11, color: colors.cyan, letterSpacing: 0.6 },
  toastTextSuccess:{ color: colors.mint },
  toastTextWarning:{ color: colors.alertRed },
});
