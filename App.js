import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Text, View, StyleSheet, Platform } from 'react-native';

import HomeScreen      from './src/screens/HomeScreen';
import MapsScreen      from './src/screens/MapsScreen';
import AssistantScreen from './src/screens/AssistantScreen';
import SettingsScreen  from './src/screens/SettingsScreen';
import { colors, radius } from './src/theme';

const Tab = createBottomTabNavigator();

// Tab icon symbols (unicode, no extra library needed)
const ICONS = {
  Home:      { default: '⌂', active: '⌂' },
  Maps:      { default: '◎', active: '◎' },
  Assistant: { default: '⬡', active: '⬡' },
  Settings:  { default: '⚙', active: '⚙' },
};

function TabIcon({ name, focused }) {
  const sym = ICONS[name]?.[focused ? 'active' : 'default'] ?? '•';
  return (
    <View style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}>
      <Text style={[tabStyles.icon, focused && tabStyles.iconActive]}>{sym}</Text>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor={colors.bgDeep} />
      <NavigationContainer theme={navTheme}>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
            tabBarLabel: ({ focused }) => (
              <Text style={[tabStyles.label, focused && tabStyles.labelActive]}>
                {route.name.toUpperCase()}
              </Text>
            ),
            tabBarStyle:            tabStyles.bar,
            tabBarItemStyle:        tabStyles.item,
            tabBarBackground: () => <View style={tabStyles.barBg} />,
          })}
        >
          <Tab.Screen name="Home"      component={HomeScreen} />
          <Tab.Screen name="Maps"      component={MapsScreen} />
          <Tab.Screen name="Assistant" component={AssistantScreen} />
          <Tab.Screen name="Settings"  component={SettingsScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

// Navigation container theme (dark)
const navTheme = {
  dark: true,
  colors: {
    primary:        colors.cyan,
    background:     colors.bgDeep,
    card:           'rgba(8,15,32,0.97)',
    text:           colors.textPrimary,
    border:         colors.border,
    notification:   colors.alertRed,
  },
};

const tabStyles = StyleSheet.create({
  bar: {
    backgroundColor:  'rgba(8,15,32,0.97)',
    borderTopWidth:    1,
    borderTopColor:    colors.border,
    height:            Platform.OS === 'ios' ? 82 : 64,
    paddingTop:        8,
    paddingHorizontal: 8,
    // Compositor layer — prevents nav repaints causing stutter
    ...(Platform.OS === 'android' ? { elevation: 12 } : {
      shadowColor:   '#000',
      shadowOpacity: 0.4,
      shadowRadius:  16,
      shadowOffset:  { width: 0, height: -4 },
    }),
  },
  item: {
    borderRadius:    radius.md,
    paddingVertical:  2,
    marginHorizontal: 2,
  },
  barBg: {
    flex: 1,
    backgroundColor: 'rgba(8,15,32,0.97)',
  },
  iconWrap: {
    width: 28, height: 28,
    alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.sm,
  },
  iconWrapActive: {
    backgroundColor: colors.cyanDim,
  },
  icon: {
    fontSize:    16,
    color:       colors.textMuted,
    lineHeight:  20,
  },
  iconActive: {
    color: colors.cyan,
  },
  label: {
    fontFamily:    'Courier New',
    fontSize:       8,
    letterSpacing:  0.7,
    color:          colors.textMuted,
    marginTop:      2,
  },
  labelActive: {
    color: colors.cyan,
  },
});
