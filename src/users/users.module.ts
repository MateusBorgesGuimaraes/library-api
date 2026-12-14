import { forwardRef, Module } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity.js';
import { Reservation } from '../reservations/entities/reservation.entity.js';
import { EventRegistration } from '../events/entities/event-registration.entity.js';
import { Post } from '../posts/entities/post.entity.js';
import { JwtService } from '@nestjs/jwt';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Reservation, EventRegistration, Post]),
    forwardRef(() => AuthModule),
  ],
  controllers: [UsersController],
  providers: [UsersService, JwtService],
  exports: [UsersService],
})
export class UsersModule {}
