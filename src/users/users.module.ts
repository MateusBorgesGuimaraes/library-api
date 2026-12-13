import { Module } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UsersController } from './users.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity.js';
import { Reservation } from '../reservations/entities/reservation.entity.js';
import { EventRegistration } from '../events/entities/event-registration.entity.js';
import { Post } from '../posts/entities/post.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Reservation, EventRegistration, Post]),
  ],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
