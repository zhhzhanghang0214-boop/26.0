import { SERVER_URL } from '../constants';
import { PotSettings } from '../types';

// Helper to simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const sendDeviceId = async (deviceId: string): Promise<boolean> => {
  try {
    console.log(`[API] Sending Device ID ${deviceId} to ${SERVER_URL}/register`);
    // In a real app, this would be:
    // await fetch(`${SERVER_URL}/register`, { method: 'POST', body: JSON.stringify({ deviceId }) });
    
    // Simulate network delay
    await delay(1000); 
    return true;
  } catch (error) {
    console.error("API Error", error);
    return false;
  }
};

export const sendSettings = async (deviceId: string, settings: PotSettings): Promise<boolean> => {
  try {
    console.log(`[API] Sending Settings for ${deviceId} to ${SERVER_URL}/settings`, settings);
    // await fetch(`${SERVER_URL}/settings`, { method: 'POST', body: JSON.stringify({ deviceId, settings }) });
    await delay(800);
    return true;
  } catch (error) {
    console.error("API Error", error);
    return false;
  }
};

export const fetchDeviceData = async (deviceId: string) => {
  // Simulate server pushing data back
  await delay(500);
  return {
    battery: 20, 
    waterLevel: 20,
    soilMoisture: 20,
    temperature: 20
  };
};
