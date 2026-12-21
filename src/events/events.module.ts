import { Module } from '@nestjs/common';
import { EventsService } from './events.service.js';
import { EventsController } from './events.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity.js';
import { Event } from './entities/event.entity.js';
import { EventRegistration } from './entities/event-registration.entity.js';
import { EventRegistrationsController } from './event-registrations.controller.js';
import { EventRegistrationsService } from './event-registrations.service.js';
import { ImageStorageService } from '../common/storage/image-storage.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, Event, EventRegistration])],
  controllers: [EventsController, EventRegistrationsController],
  providers: [EventsService, EventRegistrationsService, ImageStorageService],
})
export class EventsModule {}
