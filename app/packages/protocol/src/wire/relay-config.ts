/** `GET /api/config`: the lifetimes the Home screen may offer (API spec section 2, PRD R37). */
export interface RelayConfig {
  lifetimeOptionsHours: number[];
  defaultLifetimeHours: number;
  maxLifetimeHours: number;
}
