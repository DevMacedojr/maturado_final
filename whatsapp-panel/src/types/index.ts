export interface Campaign {
  id: string;
  name: string;
  type: 'maturador' | 'disparador';
  status: 'idle' | 'running' | 'paused' | 'stopped' | 'completed';
  createdAt: Date;
  scheduledAt?: Date;
}

export interface CampaignSettings {
  intervalMs: number;
  retries: number;
  ignoreDuplicates: boolean;
  useVerifiedNumbers: boolean;
}

export interface Message {
  id: string;
  content: string;
  order: number;
}

export interface PhoneNumber {
  id: string;
  number: string;
  status: 'pending' | 'sent' | 'failed' | 'verified';
  error?: string;
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  campaignId: string;
  phoneNumber: string;
  status: 'success' | 'failed' | 'pending';
  message?: string;
  error?: string;
}

export interface CampaignStats {
  total: number;
  sent: number;
  completed: number;
  failed: number;
  successRate: number;
}

export interface StartCampaignPayload {
  campaignId: string;
  numbers: string[];
  messages: string[];
  settings: CampaignSettings;
  scheduleAt?: string;
}

export interface CampaignControlPayload {
  campaignId: string;
}

export interface WebSocketMessage {
  type: 'log' | 'status' | 'stats';
  data: any;
}

export type FilterType = 'all' | 'success' | 'failed' | 'pending';
