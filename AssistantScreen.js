import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, KeyboardAvoidingView, Platform, Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';
import { getApiKey, getProfile } from '../utils/storage';

const MODEL      = 'claude-sonnet-4-20250514';
const MAX_TOKENS = 500;

const SYSTEM_PROMPT = `You are SafeSignal AI — a personal safety assistant designed to help users in dangerous or uncomfortable situations. Your primary purpose:
1. ESCAPE ROUTES: Help identify the safest exits and routes away from danger
2. SAFE LOCATIONS: Suggest nearest hospitals, police stations, pharmacies, busy public areas
3. EMERGENCY GUIDANCE: Give calm, clear, actionable step-by-step instructions
4. DISCREET SIGNALS: Advise on how to signal for help without alerting a threat
5. PREVENTIVE TIPS: Share safety strategies for solo travel, night travel, public spaces

CRITICAL RULES:
- Be CONCISE and CALM. No lengthy explanations in emergencies.
- In urgent situations, NUMBER your steps clearly (1. 2. 3.)
- Always mention calling 112 (India's emergency number) when appropriate
- Never be dismissive — every concern is valid
- If user mentions India, reference: 112, Nirbhaya helpline (1091), Women helpline (181)
- Keep responses under 200 words unless a detailed safety plan is explicitly needed
- End urgent responses with: "You are not alone. Help is on the way."`;

const QUICK_PROMPTS = [
  { label: '🚨 I feel unsafe',       text: 'I feel unsafe right now. What should I do?' },
  { label: '🗺 Safest exit route',   text: 'Find the safest route or exit from my current location.' },
  { label: '🏥 Find safe places',    text: 'Where are the nearest safe places I can go right now? Hospitals, police stations, or busy public areas.' },
  { label: '🤫 Silent help signal',  text: 'How can I discreetly signal for help without alerting someone nearby?' },
  { label: '🌙 Night travel tips',   text: 'Give me safety tips for travelling alone at night.' },
];

export default function AssistantScreen() {
  const insets  = useSafeAreaInsets();
  const listRef = useRef(null);

  const [messages,  setMessages]  = useState([]);
  const [input,     setInput]     = useState('');
  const [loading,   setLoading]   = useState(false);
  const [apiKey,    setApiKey_]   = useState('');
  const [history,   setHistory]   = useState([]);
  const [toast,     setToast]     = useState({ msg: '', visible: false, type: '' });
  const toastTimer = useRef(null);

  useEffect(() => {
    getApiKey().then(k => setApiKey_(k || ''));
    // Welcome message
    setMessages([{
      id: 'intro', role: 'ai', type: 'intro',
      text: 'Your Safety Assistant',
      body: "I'm here to help you stay safe. Ask me about escape routes, nearby safe locations, or what to do in an emergency. Your wellbeing is my priority.",
    }]);
  }, []);

  const showToast = useCallback((msg, type = '') => {
    clearTimeout(toastTimer.current);
    setToast({ msg, visible: true, type });
    toastTimer.current = setTimeout(() => setToast(t => ({ ...t, visible: false })), 2800);
  }, []);

  async function sendMessage(text) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setInput('');

    const userMsg = { id: Date.now().toString(), role: 'user', text: trimmed };
    const newMessages = [...messages.filter(m => m.id !== 'intro'), userMsg];
    setMessages(newMessages);

    const newHistory = [...history, { role: 'user', content: trimmed }];
    setHistory(newHistory);

    if (!apiKey) {
      setMessages(m => [...m, {
        id: `ai-${Date.now()}`, role: 'ai',
        text: 'Please add your Anthropic API key in Settings to enable AI responses.\n\n⚡ In an emergency, call 112 immediately.',
      }]);
      return;
    }

    setLoading(true);

    // Get profile for location context
    const profile = await getProfile();
    let systemWithCtx = SYSTEM_PROMPT;
    const parts = [];
    if (profile.home) parts.push(`Home: ${profile.home}`);
    if (profile.work) parts.push(`Workplace: ${profile.work}`);
    if (parts.length) systemWithCtx += `\n\n[User context: ${parts.join(', ')}]`;

    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type':  'application/json',
          'x-api-key':     apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, system: systemWithCtx, messages: newHistory }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      const reply = data.content?.[0]?.text || 'Could not generate a response. Please try again.';
      setHistory(h => [...h, { role: 'assistant', content: reply }]);
      setMessages(m => [...m, { id: `ai-${Date.now()}`, role: 'ai', text: reply }]);
    } catch (err) {
      let msg = 'Connection error. In an emergency, call 112 immediately.';
      if (err.message?.includes('401')) msg = 'Invalid API key. Please check Settings.\n\nIn an emergency, call 112 immediately.';
      else if (err.message?.includes('429')) msg = 'Too many requests. Please wait a moment.\n\nIn an emergency, call 112 immediately.';
      setMessages(m => [...m, { id: `ai-${Date.now()}`, role: 'ai', text: msg }]);
      showToast('Error connecting to AI', 'warning');
    } finally {
      setLoading(false);
    }
  }

  function renderMessage({ item }) {
    if (item.type === 'intro') {
      return (
        <View style={styles.introCard}>
          <View style={styles.introIcon}><Text style={styles.introIconText}>🛡</Text></View>
          <Text style={styles.introTitle}>{item.text}</Text>
          <Text style={styles.introBody}>{item.body}</Text>
        </View>
      );
    }
    const isUser = item.role === 'user';
    return (
      <View style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAI]}>
        {!isUser && <Text style={styles.aiLabel}>SAFE·AI</Text>}
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAI]}>
          <Text style={styles.bubbleText}>{item.text}</Text>
        </View>
        <Text style={styles.msgTime}>
          {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Text style={styles.logoMark}>⬡</Text>
          <Text style={styles.logoText}>SafeSignal</Text>
        </View>
        <View style={styles.safeAiBadge}>
          <View style={styles.safeAiDot} />
          <Text style={styles.safeAiLabel}>SAFE·AI</Text>
        </View>
      </View>

      {/* API key warning */}
      {!apiKey && (
        <View style={styles.apiBanner}>
          <Text style={styles.apiBannerText}>
            ⓘ API key not set.{' '}
            <Text style={styles.apiBannerLink} onPress={() => Linking.openURL('https://console.anthropic.com')}>
              Get one at console.anthropic.com
            </Text>
          </Text>
        </View>
      )}

      {/* Quick prompts */}
      <FlatList
        horizontal
        data={QUICK_PROMPTS}
        keyExtractor={p => p.label}
        contentContainerStyle={styles.quickList}
        showsHorizontalScrollIndicator={false}
        style={styles.quickScroll}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.quickChip}
            onPress={() => sendMessage(item.text)}
            activeOpacity={0.75}
          >
            <Text style={styles.quickChipText}>{item.label}</Text>
          </TouchableOpacity>
        )}
      />

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => m.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messageList}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        showsVerticalScrollIndicator={false}
      />

      {/* Typing indicator */}
      {loading && (
        <View style={styles.typingRow}>
          {[0, 1, 2].map(i => <View key={i} style={[styles.typingDot, { opacity: 0.4 + i * 0.2 }]} />)}
        </View>
      )}

      {/* Input bar */}
      <View style={[styles.inputBar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Describe your situation…"
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={500}
          returnKeyType="send"
          onSubmitEditing={() => sendMessage(input)}
          blurOnSubmit={false}
        />
        <TouchableOpacity
          style={[styles.sendBtn, loading && styles.sendBtnDisabled]}
          onPress={() => sendMessage(input)}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Text style={styles.sendBtnIcon}>➤</Text>
        </TouchableOpacity>
      </View>

      {/* Toast */}
      {toast.visible && (
        <View style={[styles.toast, toast.type === 'warning' && styles.toastWarning]}>
          <Text style={[styles.toastText, toast.type === 'warning' && styles.toastTextWarning]}>{toast.msg}</Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen:       { flex: 1, backgroundColor: colors.bgDeep },
  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  logoRow:      { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoMark:     { fontSize: 18, color: colors.cyan },
  logoText:     { fontSize: 16, fontWeight: '600', color: colors.textPrimary, letterSpacing: 0.8 },
  safeAiBadge:  { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 11, borderRadius: radius.full, borderWidth: 1, borderColor: 'rgba(78,232,176,0.3)', backgroundColor: 'rgba(78,232,176,0.06)' },
  safeAiDot:    { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.mint },
  safeAiLabel:  { fontFamily: 'Courier New', fontSize: 9, color: colors.mint, letterSpacing: 1 },
  apiBanner:    { marginHorizontal: spacing.md, marginTop: spacing.sm, padding: 11, backgroundColor: 'rgba(255,200,87,0.08)', borderRadius: radius.md, borderWidth: 1, borderColor: 'rgba(255,200,87,0.25)' },
  apiBannerText:{ fontSize: 11, color: colors.amber, lineHeight: 18 },
  apiBannerLink:{ textDecorationLine: 'underline' },
  quickScroll:  { flexGrow: 0, borderBottomWidth: 1, borderBottomColor: colors.border },
  quickList:    { paddingHorizontal: spacing.md, paddingVertical: 10, gap: 7 },
  quickChip:    { paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgCard },
  quickChipText:{ fontFamily: 'Courier New', fontSize: 9, letterSpacing: 0.7, color: colors.textSecondary },
  messageList:  { padding: spacing.md, gap: 14, paddingBottom: 8 },
  msgRow:       { maxWidth: '88%', gap: 4 },
  msgRowUser:   { alignSelf: 'flex-end', alignItems: 'flex-end' },
  msgRowAI:     { alignSelf: 'flex-start', alignItems: 'flex-start' },
  aiLabel:      { fontFamily: 'Courier New', fontSize: 8, color: colors.mint, letterSpacing: 1.4, marginBottom: 2 },
  bubble:       { padding: 11, borderRadius: radius.md, borderWidth: 1 },
  bubbleUser:   { backgroundColor: colors.cyanDim, borderColor: 'rgba(92,224,255,0.22)', borderBottomRightRadius: 4 },
  bubbleAI:     { backgroundColor: colors.bgCard, borderColor: colors.border, borderBottomLeftRadius: 4 },
  bubbleText:   { fontSize: 13, color: colors.textPrimary, lineHeight: 20 },
  msgTime:      { fontFamily: 'Courier New', fontSize: 8, color: colors.textMuted, letterSpacing: 0.5 },
  introCard:    { backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, alignItems: 'center', gap: spacing.sm },
  introIcon:    { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.mintDim, borderWidth: 1, borderColor: 'rgba(78,232,176,0.35)', alignItems: 'center', justifyContent: 'center' },
  introIconText:{ fontSize: 22 },
  introTitle:   { fontSize: 15, fontWeight: '600', color: colors.textPrimary, letterSpacing: 0.3 },
  introBody:    { fontSize: 12, color: colors.textSecondary, lineHeight: 19, textAlign: 'center' },
  typingRow:    { flexDirection: 'row', gap: 5, paddingHorizontal: spacing.md, paddingBottom: 8 },
  typingDot:    { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.mint },
  inputBar:     { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: spacing.md, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: 'rgba(5,9,26,0.97)' },
  input:        { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.full, paddingVertical: 10, paddingHorizontal: 16, fontSize: 14, color: colors.textPrimary, borderWidth: 1, borderColor: colors.border, maxHeight: 100 },
  sendBtn:      { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.mintDim, borderWidth: 1, borderColor: 'rgba(78,232,176,0.35)', alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled:{ opacity: 0.4 },
  sendBtnIcon:  { fontSize: 16, color: colors.mint },
  toast:        { position: 'absolute', bottom: 90, alignSelf: 'center', paddingVertical: 9, paddingHorizontal: 18, backgroundColor: 'rgba(8,15,32,0.96)', borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderBright },
  toastWarning: { borderColor: 'rgba(255,95,109,0.35)' },
  toastText:    { fontFamily: 'Courier New', fontSize: 10, color: colors.cyan, letterSpacing: 0.5 },
  toastTextWarning:{ color: colors.alertRed },
});
