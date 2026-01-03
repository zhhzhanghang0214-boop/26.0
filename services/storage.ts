
import { FlowerPot, JournalEntry, HistoryPoint } from '../types';
import { DEFAULT_PREVIEW_VALUE } from '../constants';

const KEY_DEVICES = 'flowerpot_devices';
const KEY_JOURNALS = 'flowerpot_journals';
const KEY_HISTORY = 'flowerpot_history';

// A simple placeholder image for plants
const DEFAULT_IMAGE = "https://images.unsplash.com/photo-1459156212016-c812468e2115?auto=format&fit=crop&q=80&w=300&h=300";

export const getDevices = (): FlowerPot[] => {
  try {
    const data = localStorage.getItem(KEY_DEVICES);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Failed to load devices", e);
    return [];
  }
};

export const saveDevice = (id: string): FlowerPot => {
  const devices = getDevices();
  const existing = devices.find(d => d.id === id);
  if (existing) return existing;

  const newDevice: FlowerPot = {
    id,
    name: `智能花盆 ${id.substring(0, 4)}`,
    imageUrl: DEFAULT_IMAGE,
    battery: DEFAULT_PREVIEW_VALUE,
    waterLevel: DEFAULT_PREVIEW_VALUE,
    soilMoisture: DEFAULT_PREVIEW_VALUE,
    temperature: DEFAULT_PREVIEW_VALUE,
    lastUpdated: Date.now(),
  };

  devices.push(newDevice);
  localStorage.setItem(KEY_DEVICES, JSON.stringify(devices));
  
  // Seed initial history so the chart isn't empty
  seedInitialHistory(id);

  return newDevice;
};

export const updateDeviceStatus = (id: string, updates: Partial<FlowerPot>) => {
  const devices = getDevices();
  const index = devices.findIndex(d => d.id === id);
  if (index !== -1) {
    devices[index] = { ...devices[index], ...updates, lastUpdated: Date.now() };
    localStorage.setItem(KEY_DEVICES, JSON.stringify(devices));
  }
};

export const updateDeviceName = (id: string, name: string) => {
  const devices = getDevices();
  const index = devices.findIndex(d => d.id === id);
  if (index !== -1) {
    devices[index] = { ...devices[index], name, lastUpdated: Date.now() };
    localStorage.setItem(KEY_DEVICES, JSON.stringify(devices));
  }
};

export const updateDeviceImage = (id: string, imageUrl: string) => {
  const devices = getDevices();
  const index = devices.findIndex(d => d.id === id);
  if (index !== -1) {
    devices[index] = { ...devices[index], imageUrl, lastUpdated: Date.now() };
    try {
      localStorage.setItem(KEY_DEVICES, JSON.stringify(devices));
    } catch (e) {
      console.error("Storage full or error", e);
      alert("图片太大，无法保存，请重试");
    }
  }
};

// --- History Storage ---

interface HistoryStorage {
  [deviceId: string]: HistoryPoint[];
}

export const getDeviceHistory = (deviceId: string): HistoryPoint[] => {
  try {
    const data = localStorage.getItem(KEY_HISTORY);
    const storage: HistoryStorage = data ? JSON.parse(data) : {};
    return storage[deviceId] || [];
  } catch (e) {
    return [];
  }
};

export const addHistoryPoint = (deviceId: string, value: number) => {
  try {
    const data = localStorage.getItem(KEY_HISTORY);
    const storage: HistoryStorage = data ? JSON.parse(data) : {};
    
    if (!storage[deviceId]) storage[deviceId] = [];
    
    // Add new point
    storage[deviceId].push({
      timestamp: Date.now(),
      value
    });

    // Optional: Limit total history size to prevent localStorage overflow (e.g., keep last 500)
    if (storage[deviceId].length > 500) {
      storage[deviceId] = storage[deviceId].slice(-500);
    }

    localStorage.setItem(KEY_HISTORY, JSON.stringify(storage));
  } catch (e) {
    console.error("Failed to save history", e);
  }
};

const seedInitialHistory = (deviceId: string) => {
  try {
    const data = localStorage.getItem(KEY_HISTORY);
    const storage: HistoryStorage = data ? JSON.parse(data) : {};
    
    if (!storage[deviceId] || storage[deviceId].length === 0) {
      const seeds: HistoryPoint[] = [];
      const now = Date.now();
      // Create a few data points spread over the last 2 days
      for (let i = 5; i >= 0; i--) {
        seeds.push({
          timestamp: now - (i * 1000 * 60 * 60 * 5), // Every 5 hours roughly
          value: Math.floor(20 + Math.random() * 10)
        });
      }
      storage[deviceId] = seeds;
      localStorage.setItem(KEY_HISTORY, JSON.stringify(storage));
    }
  } catch (e) {
    console.error("Failed to seed history", e);
  }
};

// --- Journal Functions ---

export const getJournals = (deviceId: string): JournalEntry[] => {
  try {
    const data = localStorage.getItem(KEY_JOURNALS);
    const allJournals: JournalEntry[] = data ? JSON.parse(data) : [];
    return allJournals
      .filter(j => j.deviceId === deviceId)
      .sort((a, b) => b.timestamp - a.timestamp);
  } catch (e) {
    return [];
  }
};

export const saveJournal = (entry: JournalEntry) => {
  try {
    const data = localStorage.getItem(KEY_JOURNALS);
    let allJournals: JournalEntry[] = data ? JSON.parse(data) : [];
    
    // Check if updating existing entry
    const existingIndex = allJournals.findIndex(j => j.id === entry.id);
    if (existingIndex !== -1) {
      allJournals[existingIndex] = entry;
    } else {
      allJournals.push(entry);
    }
    
    localStorage.setItem(KEY_JOURNALS, JSON.stringify(allJournals));
  } catch (e) {
    console.error("Failed to save journal", e);
    alert("存储空间不足");
  }
};

export const deleteJournal = (entryId: string) => {
  try {
    const data = localStorage.getItem(KEY_JOURNALS);
    if (!data) return;
    let allJournals: JournalEntry[] = JSON.parse(data);
    allJournals = allJournals.filter(j => j.id !== entryId);
    localStorage.setItem(KEY_JOURNALS, JSON.stringify(allJournals));
  } catch (e) {
    console.error("Failed to delete journal", e);
  }
};
