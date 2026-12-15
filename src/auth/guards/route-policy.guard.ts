import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';

import { RoutePolicies } from '../enum/route-policies.enum.js';
import {
  ROUTE_POLICY_KEY,
  REQUEST_TOKEN_PAYLOAD_KEY,
} from '../auth.constants.js';

import { UserRole } from '../../users/entities/user.entity.js';
import { rolePermissions } from '../permissions/role-permissions.js';

interface TokenPayload {
  id: string;
  email: string;
  role: UserRole;
}

type AuthenticatedRequest = Request & {
  [REQUEST_TOKEN_PAYLOAD_KEY]?: TokenPayload;
};

@Injectable()
export class RoutePolicyGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPolicy = this.reflector.getAllAndOverride<
      RoutePolicies | undefined
    >(ROUTE_POLICY_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredPolicy) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const payload = request[REQUEST_TOKEN_PAYLOAD_KEY];

    if (!payload) {
      throw new UnauthorizedException('Não autenticado');
    }

    const permissions = rolePermissions[payload.role];

    if (!permissions?.includes(requiredPolicy)) {
      throw new ForbiddenException(
        'Você não tem permissão para acessar este recurso',
      );
    }

    return true;
  }
}
