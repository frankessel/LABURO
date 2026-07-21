import type { PreventiveTemplate } from "@/store/useAppStore";

export const DEFAULT_TEMPLATE_IDS = ["default-battery", "default-motor", "default-inspection"];

export function matchesTemplateOrganization(template: PreventiveTemplate, currentOrganizationId?: string | null) {
  return !currentOrganizationId || template.organizationId === currentOrganizationId || (!template.organizationId && !currentOrganizationId);
}
