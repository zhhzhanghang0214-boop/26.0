
export interface FlowerPot {
  id: string;
  name: string; // e.g., "我的花盆 1"
  imageUrl?: string; // Base64 or URL
  battery: number; // %
  waterLevel: number; // %
  soilMoisture: number; // %
  temperature: number; // Celsius
  lastUpdated: number;
}

export interface PotSettings {
  startHumidity: number; // 0-80
  stopHumidity: number; // 10-95
  autoStop: boolean;
  waterAmount: number; // 5-20 ml
  ledEnabled: boolean;
}

export interface HistoryPoint {
  timestamp: number; // Changed from string to number (Unix ms) for better handling
  value: number;
}

export interface JournalEntry {
  id: string;
  deviceId: string;
  date: string; // YYYY-MM-DD
  topic: string; // e.g., "施肥", "开花"
  content: string;
  imageUrl?: string;
  timestamp: number;
}