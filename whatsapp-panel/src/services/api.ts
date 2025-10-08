import { StartCampaignPayload, CampaignControlPayload, LogEntry } from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

export class ApiService {
  private static async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }));
      throw new Error(error.message || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  }

  // Maturador endpoints
  static async startMaturador(payload: StartCampaignPayload) {
    return this.request('/maturador/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  static async pauseMaturador(payload: CampaignControlPayload) {
    return this.request('/maturador/pause', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  static async stopMaturador(payload: CampaignControlPayload) {
    return this.request('/maturador/stop', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Disparador endpoints
  static async startDisparador(payload: StartCampaignPayload) {
    return this.request('/disparador/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  static async pauseDisparador(payload: CampaignControlPayload) {
    return this.request('/disparador/pause', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  static async stopDisparador(payload: CampaignControlPayload) {
    return this.request('/disparador/stop', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Logs
  static async getCampaignLogs(
    campaignId: string,
    limit: number = 100,
    filter?: string
  ): Promise<LogEntry[]> {
    const params = new URLSearchParams({
      limit: limit.toString(),
      ...(filter && { filter }),
    });
    
    return this.request(`/campaigns/${campaignId}/logs?${params}`);
  }

  // Export logs
  static getExportLogsUrl(campaignId: string): string {
    return `${API_BASE_URL}/campaigns/${campaignId}/logs/export`;
  }
}

export default ApiService;
