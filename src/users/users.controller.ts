import {
  Controller,
  Get,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { AuthTokenGuard } from '../auth/guards/auth-token.guard.js';
import { TokenPayloadParam } from '../auth/params/token-payload.param.js';
import { TokenPayloadDto } from '../auth/dto/token-payload.dto.js';

@UseGuards(AuthTokenGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @Get('me')
  findMe(@TokenPayloadParam() tokenPayload: TokenPayloadDto) {
    console.log(tokenPayload?.sub);
    if (!tokenPayload?.sub) {
      throw new UnauthorizedException('Usruario não logado');
    }
    return this.usersService.findOne(tokenPayload.sub);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string) {
    return this.usersService.update(+id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.remove(+id);
  }
}
