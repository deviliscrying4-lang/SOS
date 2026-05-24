import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  Switch, StyleSheet, Alert, Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';
import {
  getProfile, setProfile,
  getContacts, setContacts,
  getApiKey, setApiKey,
  getPrefs, setPrefs,
  clearAll,
} from '../utils/storage';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();

  /* ── State ── */
  const [name,       setName]       = useState('');
  const [phone,      setPhone]      = useState('');
  const [homeAddr,   setHomeAddr]   = useState('');
  const [workAddr,   setWorkAddr]   = useState('');
  const [apiKey,     setApiKeyState]= useState('');
  const [keyVisible, setKeyVisible] = useState(false);
  const [contacts,   setContactsState] = useState([]);
  const [prefs,      setPrefsState] = useState({ vibrate: true, autoShare: true, silent: false });
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName,    setNewName]    = useState('');
  const [newPhone,   setNewPhone]   = useState('');
  const [newRole,    setNewRole]    = useState('');
  const [toast,      setToast]      = useState({ msg: '', visible: false, type: '' });
  const toastTimer = useRef(null);

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    const [p, c, k, pr] = await Promise.all([getProfile(), getContacts(), getApiKey(), getPrefs()]);
    setName(p.name || ''); setPhone(p.phone || '');
    setHomeAddr(p.home || ''); setWorkAddr(p.work || '');
    setContactsState(c);
    setApiKeyState(k || '');
    setPrefsState(pr);
  }

  const showToast = useCallback((msg, type = '') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, visible: true, type });
    toastTimer.current = setTimeout(() => setToast(t => ({ ...t, visible: false })), 2600);
  }, []);

  async function saveAll() {
    await Promise.all([
      setProfile({ name: name.trim(), phone: phone.trim(), home: homeAddr.trim(), work: workAddr.trim() }),
      apiKey.trim() ? setApiKey(apiKey.trim()) : null,
      setPrefs(prefs),
    ]);
    showToast('Settings saved', 'success');
  }

  /* ── Contacts ── */
  function addContact() {
    if (!newName.trim()) { showToast('Please enter a name', 'warning'); return; }
    const updated = [...contacts, {
      id: Date.now(), name: newName.trim(), phone: newPhone.trim(),
      role: newRole.trim() || 'Contact', hue: Math.floor(Math.random() * 360),
    }];
    setContactsState(updated);
    setContacts(updated);
    setNewName(''); setNewPhone(''); setNewRole('');
    setShowAddModal(false);
    showToast(`${newName.trim()} added`, 'success');
  }

  function removeContact(id) {
    Alert.alert('Remove Contact', 'Remove this emergency contact?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: () => {
          const updated = contacts.filter(c => c.id !== id);
          setContactsState(updated);
          setContacts(updated);
          showToast('Contact removed', '');
        },
      },
    ]);
  }

  function handleClearAll() {
    Alert.alert('Clear All Data', 'This will erase all your SafeSignal data. Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear Everything', style: 'destructive',
        onPress: async () => {
          await clearAll();
          showToast('All data cleared', 'warning');
          setTimeout(() => loadAll(), 1200);
        },
      },
    ]);
  }

  const initials = name.trim()
    ? name.trim().split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
    : '?';

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Text style={styles.logoMark}>⬡</Text>
          <Text style={styles.logoText}>SafeSignal</Text>
        </View>
        <TouchableOpacity style={styles.saveHeaderBtn} onPress={saveAll}>
          <Text style={styles.saveHeaderBtnText}>SAVE ALL</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── Profile ── */}
        <Section label="PROFILE">
          <View style={styles.profileRow}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
            <View style={styles.profileFields}>
              <TextInput style={[styles.input, styles.nameInput]} value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={colors.textMuted} />
              <Text style={styles.profileSub}>{phone || 'SafeSignal User'}</Text>
            </View>
          </View>
          <FieldRow label="PHONE NUMBER">
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="+91 00000 00000" placeholderTextColor={colors.textMuted} keyboardType="phone-pad" />
          </FieldRow>
        </Section>

        {/* ── Saved Addresses ── */}
        <Section label="SAVED ADDRESSES">
          <FieldRow label="🏠 HOME ADDRESS">
            <TextInput style={styles.input} value={homeAddr} onChangeText={setHomeAddr} placeholder="e.g. Bandra West, Mumbai" placeholderTextColor={colors.textMuted} />
          </FieldRow>
          <FieldRow label="🏢 WORKPLACE ADDRESS">
            <TextInput style={styles.input} value={workAddr} onChangeText={setWorkAddr} placeholder="e.g. BKC, Mumbai" placeholderTextColor={colors.textMuted} />
          </FieldRow>
          <Text style={styles.hint}>These addresses help the AI suggest personalised safe routes and relevant nearby places.</Text>
        </Section>

        {/* ── Emergency Contacts ── */}
        <Section label="EMERGENCY CONTACTS" action={<TouchableOpacity onPress={() => setShowAddModal(true)}><Text style={styles.addBtn}>+ ADD</Text></TouchableOpacity>}>
          {contacts.map(c => {
            const ci = c.name.split(' ').slice(0, 2).map(w => w[0] || '').join('').toUpperCase().slice(0, 2);
            return (
              <View key={c.id} style={styles.contactRow}>
                <View style={[styles.contactAvatar, { backgroundColor: `hsl(${c.hue},50%,12%)`, borderColor: `hsl(${c.hue},60%,28%)` }]}>
                  <Text style={[styles.contactInitials, { color: `hsl(${c.hue},70%,70%)` }]}>{ci}</Text>
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactName}>{c.name}</Text>
                  <Text style={styles.contactRole}>{c.role}</Text>
                </View>
                <TouchableOpacity style={styles.delBtn} onPress={() => removeContact(c.id)}>
                  <Text style={styles.delBtnText}>✕</Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </Section>

        {/* ── AI Assistant ── */}
        <Section label="AI ASSISTANT">
          <FieldRow label="ANTHROPIC API KEY">
            <View style={styles.keyWrap}>
              <TextInput
                style={[styles.input, { paddingRight: 48 }]}
                value={apiKey}
                onChangeText={setApiKeyState}
                placeholder="sk-ant-api03-…"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!keyVisible}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity style={styles.eyeBtn} onPress={() => setKeyVisible(v => !v)}>
                <Text style={styles.eyeIcon}>{keyVisible ? '🙈' : '👁'}</Text>
              </TouchableOpacity>
            </View>
          </FieldRow>
          <Text style={styles.hint}>Required for AI safety assistance. Get yours at <Text style={{ color: colors.cyan }}>console.anthropic.com</Text>. Stored on device only.</Text>
        </Section>

        {/* ── Preferences ── */}
        <Section label="PREFERENCES">
          {[
            { key: 'vibrate',   title: 'Vibration Alerts',     desc: 'Haptic feedback on SOS & alerts' },
            { key: 'autoShare', title: 'Auto-Share Location',   desc: 'Share location when SOS is triggered' },
            { key: 'silent',    title: 'Silent Mode',           desc: 'Suppress audio, send silent alerts only' },
          ].map(pref => (
            <View key={pref.key} style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>{pref.title}</Text>
                <Text style={styles.toggleDesc}>{pref.desc}</Text>
              </View>
              <Switch
                value={prefs[pref.key]}
                onValueChange={v => setPrefsState(p => ({ ...p, [pref.key]: v }))}
                trackColor={{ false: colors.bgDeep, true: colors.cyanDim }}
                thumbColor={prefs[pref.key] ? colors.cyan : colors.textMuted}
                ios_backgroundColor={colors.bgDeep}
              />
            </View>
          ))}
        </Section>

        {/* ── Save ── */}
        <TouchableOpacity style={styles.saveBtn} onPress={saveAll} activeOpacity={0.8}>
          <Text style={styles.saveBtnText}>SAVE SETTINGS</Text>
        </TouchableOpacity>

        {/* ── Danger zone ── */}
        <Section label="DANGER ZONE">
          <TouchableOpacity style={styles.dangerBtn} onPress={handleClearAll} activeOpacity={0.8}>
            <Text style={styles.dangerBtnText}>CLEAR ALL DATA</Text>
          </TouchableOpacity>
        </Section>

        <Text style={styles.version}>SAFESIGNAL v1.0 · HACKATHON BUILD</Text>
      </ScrollView>

      {/* Add contact modal */}
      <Modal visible={showAddModal} transparent animationType="slide" onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>ADD CONTACT</Text>
            {[
              { label: 'NAME',         val: newName,  set: setNewName,  ph: 'Full name',           kb: 'default' },
              { label: 'PHONE',        val: newPhone, set: setNewPhone, ph: '+91 00000 00000',      kb: 'phone-pad' },
              { label: 'RELATIONSHIP', val: newRole,  set: setNewRole,  ph: 'e.g. Sister, Friend',  kb: 'default' },
            ].map(f => (
              <View key={f.label} style={styles.modalField}>
                <Text style={styles.fieldLabel}>{f.label}</Text>
                <TextInput style={styles.input} value={f.val} onChangeText={f.set} placeholder={f.ph} placeholderTextColor={colors.textMuted} keyboardType={f.kb} />
              </View>
            ))}
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, styles.modalConfirm]} onPress={addContact}>
                <Text style={[styles.modalBtnText, { color: colors.mint }]}>✓ ADD CONTACT</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.modalCancel]} onPress={() => setShowAddModal(false)}>
                <Text style={[styles.modalBtnText, { color: colors.textMuted }]}>✕ CANCEL</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Toast */}
      {toast.visible && (
        <View style={[styles.toast, toast.type === 'success' && styles.toastSuccess, toast.type === 'warning' && styles.toastWarning]}>
          <Text style={[styles.toastText, toast.type === 'success' && { color: colors.mint }, toast.type === 'warning' && { color: colors.alertRed }]}>{toast.msg}</Text>
        </View>
      )}
    </View>
  );
}

// ── Small helper components ──────────────
function Section({ label, children, action }) {
  return (
    <View style={sStyles.section}>
      <View style={sStyles.sectionHeader}>
        <Text style={sStyles.sectionLabel}>{label}</Text>
        {action}
      </View>
      {children}
    </View>
  );
}

function FieldRow({ label, children }) {
  return (
    <View style={sStyles.fieldRow}>
      <Text style={sStyles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

const sStyles = StyleSheet.create({
  section:       { gap: 8 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  sectionLabel:  { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1.6, color: colors.textMuted },
  fieldRow:      { gap: 5 },
  fieldLabel:    { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1, color: colors.textSecondary },
});

const styles = StyleSheet.create({
  screen:        { flex: 1, backgroundColor: colors.bgDeep },
  header:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  logoRow:       { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoMark:      { fontSize: 18, color: colors.cyan },
  logoText:      { fontSize: 16, fontWeight: '600', color: colors.textPrimary, letterSpacing: 0.8 },
  saveHeaderBtn: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderBright, backgroundColor: colors.cyanGlow },
  saveHeaderBtnText:{ fontFamily: 'Courier New', fontSize: 9, letterSpacing: 0.8, color: colors.cyan },
  scroll:        { flex: 1 },
  scrollContent: { padding: spacing.lg, gap: spacing.xl, paddingBottom: 40 },
  profileRow:    { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  avatar:        { width: 56, height: 56, borderRadius: 28, backgroundColor: 'hsl(200,50%,10%)', borderWidth: 1.5, borderColor: 'hsl(200,60%,26%)', alignItems: 'center', justifyContent: 'center' },
  avatarText:    { fontSize: 20, fontWeight: '600', color: 'hsl(200,70%,70%)' },
  profileFields: { flex: 1, gap: 4 },
  profileSub:    { fontFamily: 'Courier New', fontSize: 10, color: colors.textMuted, letterSpacing: 0.6 },
  nameInput:     { borderColor: 'transparent', borderBottomWidth: 1, borderBottomColor: colors.border, borderRadius: 0, paddingHorizontal: 0, paddingBottom: 4, fontSize: 16, fontWeight: '600' },
  input:         { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 11, paddingHorizontal: 14, fontSize: 14, color: colors.textPrimary },
  hint:          { fontFamily: 'Courier New', fontSize: 9, color: colors.textMuted, lineHeight: 16, letterSpacing: 0.4 },
  addBtn:        { fontFamily: 'Courier New', fontSize: 9, color: colors.cyan, letterSpacing: 0.8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderBright, backgroundColor: colors.cyanGlow },
  contactRow:    { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: colors.bgCard, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  contactAvatar: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  contactInitials:{ fontSize: 11, fontWeight: '600' },
  contactInfo:   { flex: 1 },
  contactName:   { fontSize: 13, fontWeight: '500', color: colors.textPrimary },
  contactRole:   { fontFamily: 'Courier New', fontSize: 9, color: colors.textMuted, letterSpacing: 0.5, marginTop: 2 },
  delBtn:        { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  delBtnText:    { fontSize: 12, color: colors.textMuted },
  keyWrap:       { position: 'relative' },
  eyeBtn:        { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' },
  eyeIcon:       { fontSize: 14 },
  toggleRow:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 13, backgroundColor: colors.bgCard, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  toggleTitle:   { fontSize: 14, color: colors.textPrimary, marginBottom: 2 },
  toggleDesc:    { fontFamily: 'Courier New', fontSize: 9, color: colors.textMuted, letterSpacing: 0.4 },
  saveBtn:       { paddingVertical: 13, backgroundColor: colors.cyanGlow, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(92,224,255,0.3)', alignItems: 'center' },
  saveBtnText:   { fontFamily: 'Courier New', fontSize: 12, letterSpacing: 1.2, color: colors.cyan, fontWeight: '500' },
  dangerBtn:     { paddingVertical: 12, backgroundColor: colors.alertDim, borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,95,109,0.3)', alignItems: 'center' },
  dangerBtnText: { fontFamily: 'Courier New', fontSize: 11, letterSpacing: 1, color: colors.alertRed },
  version:       { textAlign: 'center', fontFamily: 'Courier New', fontSize: 9, color: colors.textMuted, letterSpacing: 0.8 },
  modalOverlay:  { flex: 1, backgroundColor: 'rgba(4,8,15,0.85)', justifyContent: 'flex-end' },
  modalCard:     { backgroundColor: colors.bgPanel, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderTopWidth: 1, borderTopColor: colors.borderBright, padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  modalTitle:    { fontFamily: 'Courier New', fontSize: 10, letterSpacing: 1.6, color: colors.textMuted, marginBottom: 4 },
  modalField:    { gap: 5 },
  modalActions:  { flexDirection: 'row', gap: 10, marginTop: 4 },
  modalBtn:      { flex: 1, paddingVertical: 11, borderRadius: radius.md, borderWidth: 1, alignItems: 'center' },
  modalConfirm:  { backgroundColor: colors.mintDim, borderColor: 'rgba(78,232,176,0.4)' },
  modalCancel:   { backgroundColor: colors.bgDeep, borderColor: colors.border },
  modalBtnText:  { fontFamily: 'Courier New', fontSize: 10, letterSpacing: 0.8 },
  toast:         { position: 'absolute', bottom: 24, alignSelf: 'center', paddingVertical: 9, paddingHorizontal: 18, backgroundColor: 'rgba(8,15,32,0.96)', borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderBright },
  toastSuccess:  { borderColor: 'rgba(78,232,176,0.3)' },
  toastWarning:  { borderColor: 'rgba(255,95,109,0.3)' },
  toastText:     { fontFamily: 'Courier New', fontSize: 10, color: colors.cyan, letterSpacing: 0.5 },
  fieldLabel:    { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1, color: colors.textSecondary },
});
