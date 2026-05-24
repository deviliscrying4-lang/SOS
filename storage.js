// storage.js — AsyncStorage helpers
import AsyncStorage from '@react-native-async-storage/async-storage';

export const KEYS = {
  profile:  'ss_profile',
  contacts: 'ss_contacts',
  apiKey:   'ss_api_key',
  prefs:    'ss_prefs',
};

export const DEFAULT_CONTACTS = [
  { id: 1, name: 'Mom — Jane', phone: '', role: 'Primary Contact', hue: 195 },
  { id: 2, name: 'Rahul S.',   phone: '', role: 'Trusted Friend',  hue: 160 },
];

export const DEFAULT_PREFS = { vibrate: true, autoShare: true, silent: false };

export async function getJSON(key, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

export async function setJSON(key, value) {
  try { await AsyncStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

export const removeKey   = (k)  => AsyncStorage.removeItem(k).catch(() => {});
export const getProfile  = ()   => getJSON(KEYS.profile,  {});
export const setProfile  = (v)  => setJSON(KEYS.profile,  v);
export const getContacts = ()   => getJSON(KEYS.contacts, DEFAULT_CONTACTS);
export const setContacts = (v)  => setJSON(KEYS.contacts, v);
export const getApiKey   = ()   => AsyncStorage.getItem(KEYS.apiKey).catch(() => null);
export const setApiKey   = (k)  => AsyncStorage.setItem(KEYS.apiKey, k).catch(() => {});
export const getPrefs    = ()   => getJSON(KEYS.prefs, DEFAULT_PREFS);
export const setPrefs    = (v)  => setJSON(KEYS.prefs, v);
export const clearAll    = ()   => Promise.all(Object.values(KEYS).map(removeKey));
