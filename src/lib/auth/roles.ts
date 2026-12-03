export const ACCESS_LEVELS = ["administrator", "employee"] as const;

export type AccessLevel = (typeof ACCESS_LEVELS)[number];

export const EMPLOYEE_ROLES = [
  "operations_manager",
  "team_leader",
  "quality_assurance",
  "customer_service_agent",
] as const;

export type EmployeeRole = (typeof EMPLOYEE_ROLES)[number];

export const EMPLOYEE_ROLE_LABELS: Record<EmployeeRole, string> = {
  operations_manager: "Operations Manager",
  team_leader: "Team Leader",
  quality_assurance: "Quality Assurance",
  customer_service_agent: "Customer Service Agent",
};
