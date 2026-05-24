// BottomNav.js — shared tab bar, replaces bottom-nav in all HTML pages
import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';

const TABS = [
  {
    key: 'Home',
    label: 'Home',
    // SVG path as unicode fallback — rendered via Text emoji in pure RN
    icon: (active) => <TabIcon active={active} paths={['house']} />,
  },
  { key: 'Maps',      label: 'Maps',      icon: (a) => <TabIcon active={a} paths={['map']} /> },
  { key: 'Assistant', label: 'Assistant', icon: (a) => <TabIcon active={a} paths={['chat']} /> },
  { key: 'Settings',  label: 'Settings',  icon: (a) => <TabIcon active={a} paths={['gear']} /> },
];

// Simple unicode symbol fallback (avoids react-native-svg dependency in shared nav)
const SYMBOLS = { house: '⌂', map: '◎', chat: '⬡', gear: '⚙' };

function TabIcon({ active, paths }) {
  const sym = SYMBOLS[paths[0]] ?? '•';
  return (
    <Text style={{ fontSize: 16, color: active ? colors.cyan : colors.textMuted }}>
      {sym}
    </Text>
  );
}

export default function BottomNav({ currentTab, navigation }) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.nav, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map(tab => {
        const active = currentTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={[styles.btn, active && styles.btnActive]}
            onPress={() => navigation.navigate(tab.key)}
            activeOpacity={0.7}
          >
            {tab.icon(active)}
            <Text style={[styles.label, active && styles.labelActive]}>
              {tab.label.toUpperCase()}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    flexDirection:  'row',
    backgroundColor:'rgba(8,15,32,0.95)',
    borderTopWidth:  1,
    borderTopColor:  colors.border,
    paddingTop:      10,
    paddingHorizontal: 8,
    gap: 4,
  },
  btn: {
    flex: 1,
    alignItems:    'center',
    justifyContent:'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius:   radius.md,
    borderWidth:    1,
    borderColor:    'transparent',
  },
  btnActive: {
    backgroundColor: colors.cyanDim,
    borderColor:     'rgba(92,224,255,0.18)',
  },
  label: {
    fontFamily:    'Courier New',
    fontSize:       9,
    letterSpacing: 0.8,
    color:          colors.textMuted,
  },
  labelActive: {
    color: colors.cyan,
  },
});
