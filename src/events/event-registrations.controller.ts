import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  EventRegistrationsService,
  type EventActor,
} from './event-registrations.service.js';
import { FindRegistrationsDto } from './dto/find-registrations.dto.js';
import { SetRoutePolicy } from '../auth/decorators/set-route-policy.decorator.js';
import { RoutePolicies } from '../auth/enum/route-policies.enum.js';
import { rolePermissions } from '../auth/permissions/role-permissions.js';
import { TokenPayloadDto } from '../auth/dto/token-payload.dto.js';
import { TokenPayloadParam } from '../auth/params/token-payload.param.js';
import type { UserRole } from '../users/entities/user.entity.js';

type AuthPayload = TokenPayloadDto & { role: UserRole };

@Controller()
export class EventRegistrationsController {
  constructor(
    private readonly registrationsService: EventRegistrationsService,
  ) {}

  @Post('events/:eventId/registrations')
  @SetRoutePolicy(RoutePolicies.EVENT_REGISTER)
  register(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @TokenPayloadParam() payload: AuthPayload,
  ) {
    return this.registrationsService.register(eventId, payload.sub);
  }

  @Get('events/:eventId/registrations')
  @SetRoutePolicy(RoutePolicies.EVENT_MANAGE_REGISTRATIONS)
  findByEvent(
    @Param('eventId', ParseUUIDPipe) eventId: string,
    @Query() findRegistrationsDto: FindRegistrationsDto,
  ) {
    return this.registrationsService.findByEvent(eventId, findRegistrationsDto);
  }

  @Get('event-registrations/me')
  @SetRoutePolicy(RoutePolicies.EVENT_CANCEL_OWN)
  findMine(
    @Query() findRegistrationsDto: FindRegistrationsDto,
    @TokenPayloadParam() payload: AuthPayload,
  ) {
    return this.registrationsService.findMine(
      findRegistrationsDto,
      payload.sub,
    );
  }

  @Patch('event-registrations/:id/cancel')
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @TokenPayloadParam() payload: AuthPayload,
  ) {
    return this.registrationsService.cancel(id, this.toActor(payload));
  }

  private toActor(payload: AuthPayload): EventActor {
    return {
      userId: payload.sub,
      policies: rolePermissions[payload.role] ?? [],
    };
  }
}
