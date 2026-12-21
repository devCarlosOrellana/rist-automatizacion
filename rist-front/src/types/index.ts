/* ═══════════════════════════════════════════════════════════
   RIST Frontend — Type Definitions
   Espejo de los modelos Prisma del backend
   ═══════════════════════════════════════════════════════════ */

// ─── Auth ─────────────────────────────────────────────────
export type Role = 'ADMIN' | 'CLIENT';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  tenantId: string;
  tenant?: Tenant;
  tenantName?: string;  // Backend login/me returns flat field
  tenantSlug?: string;  // Backend /auth/me returns flat field
  createdAt?: string;   // Not returned by login/me endpoints
  updatedAt?: string;   // Not returned by login/me endpoints
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string; // Backend returns "token", not "access_token"
  user: User;
}

// ─── Tenant ───────────────────────────────────────────────
export interface Tenant {
  id: string;
  name: string;
  slug: string;
  phone: string;
  token: string;
  plan: string;
  active: boolean;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    users: number;
    contacts: number;
    products: number;
  };
}

// ─── Contact (CRM) ───────────────────────────────────────
export type ContactStatus = 'new' | 'attending' | 'hot' | 'closed' | 'dead';
export type ContactStep = 'greeting' | 'city' | 'package' | 'use' | 'price' | 'close' | 'levanta';

export interface Contact {
  id: string;
  tenantId: string;
  name: string;
  phone?: string;
  city?: string;
  product?: string;
  step?: ContactStep;
  status: ContactStatus;
  source?: string;
  adProduct?: string;
  welcomed: boolean;
  lmCount: number;
  notes?: string;
  lastIncoming?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactStats {
  total: number;
  nuevo: number; // Backend returns "nuevo", not "new"
  attending: number;
  hot: number;
  closed: number;
  dead: number;
}

// ─── Product ──────────────────────────────────────────────
export interface Product {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  active: boolean;
  order: number;
  models?: ProductModel[];
  packages?: MediaPackage[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductModel {
  id: string;
  productId: string;
  name: string;
  price: number;
  cashPrice?: number;
  creditPrice?: number;
  stock: number;
  active: boolean;
  order: number;
}

// ─── Template ─────────────────────────────────────────────
export interface Template {
  id: string;
  tenantId: string;
  step: string;
  product?: string;
  content: string;
  order: number;
  active: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Appointment ──────────────────────────────────────────
export type AppointmentStatus = 'scheduled' | 'confirmed' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  tenantId: string;
  contactName: string;
  date: string;
  location?: string;
  product?: string;
  status: AppointmentStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Metric ───────────────────────────────────────────────
export interface MetricEvent {
  id: string;
  tenantId: string;
  type: string;
  product?: string;
  contactName?: string;
  createdAt: string;
}

export interface DailyMetrics {
  date: string;
  nuevo: number;
  respondido: number;
  caliente: number;
  contesto: number;
  levanta: number;
  cita: number;
  total: number;
}

// ─── BusinessHours ────────────────────────────────────────
export interface BusinessHours {
  id: string;
  tenantId: string;
  location: string;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
}

// ─── Rule ─────────────────────────────────────────────────
export interface Rule {
  id: string;
  tenantId: string;
  key: string;
  value: string;
  active: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Promotion ────────────────────────────────────────────
export interface Promotion {
  id: string;
  tenantId: string;
  name: string;
  content: string;
  active: boolean;
  startsAt: string;
  endsAt: string;
  createdAt: string;
  updatedAt: string;
}

// ─── WhatsApp Session ─────────────────────────────────────
export interface WhatsAppSession {
  id: string;
  tenantId: string;
  type: string;
  status: string;
  phone?: string;
  lastPing?: string;
  userAgent?: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

// ─── AI Config ────────────────────────────────────────────
export interface AiConfig {
  id: string;
  tenantId: string;
  provider: string;
  model: string;
  apiKey: string;
  priority: number;
  active: boolean;
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Package ──────────────────────────────────────────────
export interface MediaPackage {
  id: string;
  tenantId: string;
  productId?: string;
  name: string;
  type: string; // "product", "audio", "greeting", "levanta", "offer"
  active: boolean;
  files?: MediaFile[];
  createdAt: string;
  updatedAt: string;
}

export interface MediaFile {
  id: string;
  packageId: string;
  filename: string;
  path: string;
  mimeType: string;
  size: number;
  order: number;
  caption?: string;
  step?: string;
  createdAt?: string;
}

// ─── API Response Generics ────────────────────────────────
export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
