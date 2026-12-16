import {
  Controller,
  Get,
  Patch,
  Param,
  Delete,
  UseGuards,
  Body,
  Query,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { AuthTokenGuard } from '../auth/guards/auth-token.guard.js';
import { TokenPayloadParam } from '../auth/params/token-payload.param.js';
import { TokenPayloadDto } from '../auth/dto/token-payload.dto.js';
import { SetRoutePolicy } from '../auth/decorators/set-route-policy.decorator.js';
import { RoutePolicies } from '../auth/enum/route-policies.enum.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';

@UseGuards(AuthTokenGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @SetRoutePolicy(RoutePolicies.USER_READ_ALL)
  findAll(@Query() paginationQueryDto: PaginationQueryDto) {
    return this.usersService.findAll(paginationQueryDto);
  }

  @Get('me')
  @SetRoutePolicy(RoutePolicies.USER_READ_OWN)
  findMe(@TokenPayloadParam() tokenPayload: TokenPayloadDto) {
    return this.usersService.findOne(tokenPayload.sub);
  }

  @Patch('me')
  @SetRoutePolicy(RoutePolicies.USER_UPDATE_OWN)
  update(
    @TokenPayloadParam() tokenPayload: TokenPayloadDto,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    return this.usersService.update(tokenPayload.sub, updateProfileDto);
  }

  @Get(':id')
  @SetRoutePolicy(RoutePolicies.USER_READ_ALL)
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id/role')
  @SetRoutePolicy(RoutePolicies.USER_UPDATE_ROLE)
  updateRole(
    @Param('id') id: string,
    @Body() updateUserRoleDto: UpdateUserRoleDto,
  ) {
    return this.usersService.updateRole(id, updateUserRoleDto);
  }

  @Patch(':id/status')
  @SetRoutePolicy(RoutePolicies.USER_UPDATE_STATUS)
  updateStatus(
    @Param('id') id: string,
    @Body() updateUserStatusDto: UpdateUserStatusDto,
  ) {
    return this.usersService.updateStatus(id, updateUserStatusDto);
  }
}
