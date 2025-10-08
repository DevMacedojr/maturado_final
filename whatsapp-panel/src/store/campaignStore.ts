import { create } from 'zustand';
import { Campaign, PhoneNumber, Message, LogEntry, CampaignStats, CampaignSettings } from '@/types';

interface CampaignStore {
  // State
  currentCampaign: Campaign | null;
  phoneNumbers: PhoneNumber[];
  messages: Message[];
  logs: LogEntry[];
  stats: CampaignStats;
  settings: CampaignSettings;
  isConnected: boolean;
  
  // Actions
  setCurrentCampaign: (campaign: Campaign | null) => void;
  setPhoneNumbers: (numbers: PhoneNumber[]) => void;
  addPhoneNumber: (number: PhoneNumber) => void;
  removePhoneNumber: (id: string) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  removeMessage: (id: string) => void;
  reorderMessages: (messages: Message[]) => void;
  setLogs: (logs: LogEntry[]) => void;
  addLog: (log: LogEntry) => void;
  setStats: (stats: CampaignStats) => void;
  setSettings: (settings: CampaignSettings) => void;
  updateSettings: (settings: Partial<CampaignSettings>) => void;
  setIsConnected: (connected: boolean) => void;
  reset: () => void;
}

const defaultSettings: CampaignSettings = {
  intervalMs: 5000,
  retries: 3,
  ignoreDuplicates: true,
  useVerifiedNumbers: false,
};

const defaultStats: CampaignStats = {
  total: 0,
  sent: 0,
  completed: 0,
  failed: 0,
  successRate: 0,
};

export const useCampaignStore = create<CampaignStore>((set) => ({
  // Initial State
  currentCampaign: null,
  phoneNumbers: [],
  messages: [],
  logs: [],
  stats: defaultStats,
  settings: defaultSettings,
  isConnected: false,
  
  // Actions
  setCurrentCampaign: (campaign) => set({ currentCampaign: campaign }),
  
  setPhoneNumbers: (numbers) => set({ phoneNumbers: numbers }),
  
  addPhoneNumber: (number) => set((state) => ({
    phoneNumbers: [...state.phoneNumbers, number]
  })),
  
  removePhoneNumber: (id) => set((state) => ({
    phoneNumbers: state.phoneNumbers.filter(n => n.id !== id)
  })),
  
  setMessages: (messages) => set({ messages }),
  
  addMessage: (message) => set((state) => ({
    messages: [...state.messages, message]
  })),
  
  removeMessage: (id) => set((state) => ({
    messages: state.messages.filter(m => m.id !== id)
  })),
  
  reorderMessages: (messages) => set({ messages }),
  
  setLogs: (logs) => set({ logs }),
  
  addLog: (log) => set((state) => ({
    logs: [log, ...state.logs]
  })),
  
  setStats: (stats) => set({ stats }),
  
  setSettings: (settings) => set({ settings }),
  
  updateSettings: (newSettings) => set((state) => ({
    settings: { ...state.settings, ...newSettings }
  })),
  
  setIsConnected: (connected) => set({ isConnected: connected }),
  
  reset: () => set({
    currentCampaign: null,
    phoneNumbers: [],
    messages: [],
    logs: [],
    stats: defaultStats,
    settings: defaultSettings,
  }),
}));
