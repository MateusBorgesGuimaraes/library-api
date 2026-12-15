import { SetMetadata } from '@nestjs/common';
import { RoutePolicies } from '../enum/route-policies.enum.js';
import { ROUTE_POLICY_KEY } from '../auth.constants.js';

export const SetRoutePolicy = (policy: RoutePolicies) => {
  return SetMetadata(ROUTE_POLICY_KEY, policy);
};
