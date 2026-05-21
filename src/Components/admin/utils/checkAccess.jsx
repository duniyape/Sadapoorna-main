export function hasAccess(role, allowedRoles = []) {
  if (!role) return false;
  return allowedRoles.map(r => r.toLowerCase()).includes(role.toLowerCase());
}
