export interface HealthResponse {
  status: string;
}

export interface ReadinessResponse {
  status: string;
  services: {
    database: string;
    redis: string;
  };
}