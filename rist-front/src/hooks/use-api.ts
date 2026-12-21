import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type {
  Contact, ContactStats, Product, Template, Appointment,
  DailyMetrics, BusinessHours, Rule, Promotion,
  WhatsAppSession, AiConfig, MediaPackage, Tenant,
} from '@/types';

/* ═══════════════════════════════════════════════════════════
   Reusable API Hooks — TanStack Query
   ═══════════════════════════════════════════════════════════ */

// ─── Generic helpers ─────────────────────────────────────

function useList<T>(key: string, url: string, enabled = true) {
  return useQuery<T[]>({
    queryKey: [key],
    queryFn: () => api.get(url).then((r) => r.data),
    enabled,
  });
}

function useDetail<T>(key: string, url: string, id?: string) {
  return useQuery<T>({
    queryKey: [key, id],
    queryFn: () => api.get(`${url}/${id}`).then((r) => r.data),
    enabled: !!id,
  });
}

function useCreate<T>(key: string, url: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<T>) => api.post(url, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
  });
}

function useUpdate<T>(key: string, url: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<T> & { id: string }) =>
      api.patch(`${url}/${id}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
  });
}

function useRemove(key: string, url: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`${url}/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
  });
}

// ─── Contacts ────────────────────────────────────────────

export function useContacts() { return useList<Contact>('contacts', '/contacts'); }
export function useContact(id?: string) { return useDetail<Contact>('contacts', '/contacts', id); }
export function useContactStats() {
  return useQuery<ContactStats>({
    queryKey: ['contacts', 'stats'],
    queryFn: () => api.get('/contacts/stats').then((r) => r.data),
  });
}
export function useCreateContact() { return useCreate<Contact>('contacts', '/contacts'); }
export function useUpdateContact() { return useUpdate<Contact>('contacts', '/contacts'); }
export function useDeleteContact() { return useRemove('contacts', '/contacts'); }

// ─── Products ────────────────────────────────────────────

export function useProducts() { return useList<Product>('products', '/products'); }
export function useProduct(id?: string) { return useDetail<Product>('products', '/products', id); }
export function useCreateProduct() { return useCreate<Product>('products', '/products'); }
export function useUpdateProduct() { return useUpdate<Product>('products', '/products'); }
export function useDeleteProduct() { return useRemove('products', '/products'); }

// ─── Templates ───────────────────────────────────────────

export function useTemplates() { return useList<Template>('templates', '/templates'); }
export function useCreateTemplate() { return useCreate<Template>('templates', '/templates'); }
export function useUpdateTemplate() { return useUpdate<Template>('templates', '/templates'); }
export function useDeleteTemplate() { return useRemove('templates', '/templates'); }

// Templates por tenant (admin)
export function useTemplatesByTenant(tenantId?: string) {
  return useQuery<Template[]>({
    queryKey: ['templates', 'tenant', tenantId],
    queryFn: () => api.get(`/templates?tenantId=${tenantId}`).then((r) => r.data),
    enabled: !!tenantId,
  });
}

// Plantillas por defecto (admin)
export function useDefaultTemplates() {
  return useList<Template>('templates-defaults', '/templates/defaults');
}
export function useCreateDefaultTemplate() {
  return useCreate<Template>('templates-defaults', '/templates/defaults');
}
export function useUpdateDefaultTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<Template> & { id: string }) =>
      api.patch(`/templates/defaults/${id}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates-defaults'] }),
  });
}
export function useDeleteDefaultTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/templates/defaults/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates-defaults'] }),
  });
}

// Deploy defaults a un tenant (admin)
export function useDeployDefaults() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tenantId: string) =>
      api.post(`/templates/deploy/${tenantId}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });
}

// Crear/editar plantilla en tenant específico (admin)
export function useCreateTemplateForTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, ...data }: Partial<Template> & { tenantId: string }) =>
      api.post(`/templates?tenantId=${tenantId}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });
}
export function useUpdateTemplateForTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, tenantId, ...data }: Partial<Template> & { id: string; tenantId: string }) =>
      api.patch(`/templates/${id}?tenantId=${tenantId}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });
}
export function useDeleteTemplateForTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, tenantId }: { id: string; tenantId: string }) =>
      api.delete(`/templates/${id}?tenantId=${tenantId}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });
}

// ─── Appointments ────────────────────────────────────────

export function useAppointments() { return useList<Appointment>('appointments', '/appointments'); }
export function useCreateAppointment() { return useCreate<Appointment>('appointments', '/appointments'); }
export function useUpdateAppointment() { return useUpdate<Appointment>('appointments', '/appointments'); }
export function useDeleteAppointment() { return useRemove('appointments', '/appointments'); }

// ─── Metrics ─────────────────────────────────────────────

export function useDailyMetrics() {
  return useQuery<DailyMetrics[]>({
    queryKey: ['metrics', 'daily'],
    queryFn: () => api.get('/metrics/daily').then((r) => r.data),
  });
}

// ─── Business Hours ──────────────────────────────────────

export function useBusinessHours() { return useList<BusinessHours>('business-hours', '/business-hours'); }
export function useUpdateBusinessHours() { return useUpdate<BusinessHours>('business-hours', '/business-hours'); }

// ─── Rules ───────────────────────────────────────────────

export function useRules() { return useList<Rule>('rules', '/rules'); }
export function useCreateRule() { return useCreate<Rule>('rules', '/rules'); }
export function useUpdateRule() { return useUpdate<Rule>('rules', '/rules'); }
export function useDeleteRule() { return useRemove('rules', '/rules'); }

// Reglas por tenant (admin)
export function useRulesByTenant(tenantId?: string) {
  return useQuery<Rule[]>({
    queryKey: ['rules', 'tenant', tenantId],
    queryFn: () => api.get(`/rules?tenantId=${tenantId}`).then((r) => r.data),
    enabled: !!tenantId,
  });
}

// Reglas por defecto (admin)
export function useDefaultRules() {
  return useList<Rule>('rules-defaults', '/rules/defaults');
}
export function useCreateDefaultRule() {
  return useCreate<Rule>('rules-defaults', '/rules/defaults');
}
export function useUpdateDefaultRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<Rule> & { id: string }) =>
      api.patch(`/rules/defaults/${id}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rules-defaults'] }),
  });
}
export function useDeleteDefaultRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/rules/defaults/${id}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rules-defaults'] }),
  });
}

// Deploy defaults a un tenant (admin)
export function useDeployDefaultRules() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tenantId: string) =>
      api.post(`/rules/deploy/${tenantId}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rules'] }),
  });
}

// Crear/editar regla en tenant específico (admin)
export function useCreateRuleForTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, ...data }: Partial<Rule> & { tenantId: string }) =>
      api.post(`/rules?tenantId=${tenantId}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rules'] }),
  });
}
export function useUpdateRuleForTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, tenantId, ...data }: Partial<Rule> & { id: string; tenantId: string }) =>
      api.patch(`/rules/${id}?tenantId=${tenantId}`, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rules'] }),
  });
}
export function useDeleteRuleForTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, tenantId }: { id: string; tenantId: string }) =>
      api.delete(`/rules/${id}?tenantId=${tenantId}`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rules'] }),
  });
}

// ─── Promotions ──────────────────────────────────────────

export function usePromotions() { return useList<Promotion>('promotions', '/promotions'); }
export function useCreatePromotion() { return useCreate<Promotion>('promotions', '/promotions'); }
export function useUpdatePromotion() { return useUpdate<Promotion>('promotions', '/promotions'); }
export function useDeletePromotion() { return useRemove('promotions', '/promotions'); }

// ─── Sessions ────────────────────────────────────────────

export function useSessions() { return useList<WhatsAppSession>('sessions', '/sessions'); }
export function useCreateSession() { return useCreate<WhatsAppSession>('sessions', '/sessions'); }
export function useUpdateSession() { return useUpdate<WhatsAppSession>('sessions', '/sessions'); }
export function useDeleteSession() { return useRemove('sessions', '/sessions'); }
export function usePingSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/sessions/${id}/ping`).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sessions'] }),
  });
}

// ─── AI Config ───────────────────────────────────────────

export function useAiConfigs() { return useList<AiConfig>('ai-config', '/ai-config'); }
export function useCreateAiConfig() { return useCreate<AiConfig>('ai-config', '/ai-config'); }
export function useUpdateAiConfig() { return useUpdate<AiConfig>('ai-config', '/ai-config'); }
export function useDeleteAiConfig() { return useRemove('ai-config', '/ai-config'); }
export function useTestAiConfig() {
  return useMutation({
    mutationFn: ({ id, message }: { id: string; message?: string }) =>
      api.post(`/ai-config/${id}/test`, { message }).then((r) => r.data),
  });
}

// ─── Media Packages ──────────────────────────────────────

export function usePackages() { return useList<MediaPackage>('packages', '/packages'); }
export function usePackage(id?: string) { return useDetail<MediaPackage>('packages', '/packages', id); }
export function useCreatePackage() { return useCreate<MediaPackage>('packages', '/packages'); }
export function useUpdatePackage() { return useUpdate<MediaPackage>('packages', '/packages'); }
export function useDeletePackage() { return useRemove('packages', '/packages'); }

// ─── Tenants (Admin) ─────────────────────────────────────

export function useTenants() { return useList<Tenant>('tenants', '/tenants'); }
export function useTenant(id?: string) { return useDetail<Tenant>('tenants', '/tenants', id); }
export function useCreateTenant() { return useCreate<Tenant>('tenants', '/tenants'); }
export function useUpdateTenant() { return useUpdate<Tenant>('tenants', '/tenants'); }
export function useDeleteTenant() { return useRemove('tenants', '/tenants'); }
