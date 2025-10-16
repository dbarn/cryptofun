export interface HealthStatusDto {
  status: 'ok' | 'degraded';
  uptime: number;
  services: {
    database: 'ok' | 'unavailable';
  };
}
