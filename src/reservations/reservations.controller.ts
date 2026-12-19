import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ReservationsService,
  type ReservationActor,
} from './reservations.service.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { FindReservationsDto } from './dto/find-reservations.dto.js';
import { SetRoutePolicy } from '../auth/decorators/set-route-policy.decorator.js';
import { RoutePolicies } from '../auth/enum/route-policies.enum.js';
import { rolePermissions } from '../auth/permissions/role-permissions.js';
import { TokenPayloadDto } from '../auth/dto/token-payload.dto.js';
import { TokenPayloadParam } from '../auth/params/token-payload.param.js';
import type { UserRole } from '../users/entities/user.entity.js';

type AuthPayload = TokenPayloadDto & { role: UserRole };

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  @SetRoutePolicy(RoutePolicies.RESERVATION_CREATE)
  create(
    @Body() createReservationDto: CreateReservationDto,
    @TokenPayloadParam() payload: AuthPayload,
  ) {
    return this.reservationsService.create(createReservationDto, payload.sub);
  }

  @Get('me')
  @SetRoutePolicy(RoutePolicies.RESERVATION_READ_OWN)
  findMine(
    @Query() findReservationsDto: FindReservationsDto,
    @TokenPayloadParam() payload: AuthPayload,
  ) {
    return this.reservationsService.findAll(findReservationsDto, payload.sub);
  }

  @Get()
  @SetRoutePolicy(RoutePolicies.RESERVATION_MANAGE)
  findAll(@Query() findReservationsDto: FindReservationsDto) {
    return this.reservationsService.findAll(findReservationsDto);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @TokenPayloadParam() payload: AuthPayload,
  ) {
    return this.reservationsService.findOne(id, this.toActor(payload));
  }

  @Patch(':id/cancel')
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @TokenPayloadParam() payload: AuthPayload,
  ) {
    return this.reservationsService.cancel(id, this.toActor(payload));
  }

  @Patch(':id/fulfill')
  @SetRoutePolicy(RoutePolicies.RESERVATION_MANAGE)
  fulfill(@Param('id', ParseUUIDPipe) id: string) {
    return this.reservationsService.fulfill(id);
  }

  private toActor(payload: AuthPayload): ReservationActor {
    return {
      userId: payload.sub,
      policies: rolePermissions[payload.role] ?? [],
    };
  }
}
