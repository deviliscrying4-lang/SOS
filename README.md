# SafeSignal — React Native (Expo)

A personal safety app. This is the React Native port of the web build.

## Project Structure

```
safesignal-rn/
├── App.js                          # Root — navigation setup
├── app.json                        # Expo config (permissions, bundle ID)
├── package.json                    # Dependencies
├── src/
│   ├── theme.js                    # Design tokens (colors, radius, spacing)
│   ├── utils/
│   │   └── storage.js              # AsyncStorage helpers
│   ├── screens/
│   │   ├── HomeScreen.js           # SOS, location, quick actions, contacts
│   │   ├── MapsScreen.js           # Map + nearby places + place panel
│   │   ├── AssistantScreen.js      # AI chat (Anthropic API)
│   │   └── SettingsScreen.js       # Profile, contacts, API key, preferences
│   └── components/
│       └── BottomNav.js            # Shared tab bar (used by custom nav if needed)
```

## Setup

```bash
npm install
npx expo start
```

Scan the QR code with **Expo Go** (iOS/Android) to run instantly.

## Google Maps (Android)
Replace `YOUR_GOOGLE_MAPS_KEY_HERE` in `app.json` with a Maps SDK key from
[Google Cloud Console](https://console.cloud.google.com). iOS uses Apple Maps by default.

## AI Assistant
The Assistant screen reads the Anthropic API key from Settings → AI Assistant.
Add your key from [console.anthropic.com](https://console.anthropic.com).

## Key dependencies

| Package | Purpose |
|---|---|
| `expo-location` | GPS location |
| `expo-haptics` | Vibration feedback |
| `react-native-maps` | Map view |
| `@react-navigation/bottom-tabs` | Tab navigation |
| `@react-native-async-storage/async-storage` | Persistent storage |
