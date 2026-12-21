import { UserRole } from '../../users/entities/user.entity.js';
import { RoutePolicies } from '../enum/route-policies.enum.js';

const userPermissions = [
  RoutePolicies.USER_READ_OWN,
  RoutePolicies.USER_UPDATE_OWN,

  RoutePolicies.BOOK_READ,

  RoutePolicies.RESERVATION_CREATE,
  RoutePolicies.RESERVATION_READ_OWN,
  RoutePolicies.RESERVATION_CANCEL_OWN,

  RoutePolicies.EVENT_REGISTER,
  RoutePolicies.EVENT_CANCEL_OWN,
];

const editorPermissions = [
  ...userPermissions,

  RoutePolicies.POST_CREATE,
  RoutePolicies.POST_UPDATE,
  RoutePolicies.POST_DELETE,
  RoutePolicies.POST_PUBLISH,
  RoutePolicies.POST_PUBLISH,
  RoutePolicies.POST_READ_ALL,
  RoutePolicies.POST_CATEGORY_MANAGE,

  RoutePolicies.EVENT_CREATE,
  RoutePolicies.EVENT_UPDATE,
  RoutePolicies.EVENT_DELETE,
  RoutePolicies.EVENT_PUBLISH,
  RoutePolicies.EVENT_READ_ALL,
  RoutePolicies.EVENT_MANAGE_REGISTRATIONS,
];

export const rolePermissions: Record<UserRole, RoutePolicies[]> = {
  [UserRole.USER]: userPermissions,

  [UserRole.EDITOR]: editorPermissions,

  [UserRole.ADMIN]: Object.values(RoutePolicies),
};
