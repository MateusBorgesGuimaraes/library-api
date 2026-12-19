import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { BooksModule } from '../books/books.module.js';
import { ReservationsModule } from '../reservations/reservations.module.js';
import { EventsModule } from '../events/events.module.js';
import { PostsModule } from '../posts/posts.module.js';
import { UsersModule } from '../users/users.module.js';
import { CategoriesModule } from '../categories/categories.module.js';
import { APP_GUARD } from '@nestjs/core';
import { RoutePolicyGuard } from '../auth/guards/route-policy.guard.js';
import { AuthTokenGuard } from '../auth/guards/auth-token.guard.js';
import { AuthorsModule } from '../authors/authors.module.js';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DATABASE_HOST'),
        port: configService.get<number>('DATABASE_PORT'),
        username: configService.get<string>('DATABASE_USERNAME'),
        database: configService.get<string>('DATABASE_DATABASE'),
        password: configService.get<string>('DATABASE_PASSWORD'),
        autoLoadEntities:
          configService.get<string>('DATABASE_AUTOLOADENTITIES') === '1',
        synchronize: configService.get<string>('DATABASE_SYNCHRONIZE') === '1',
      }),
    }),
    AuthModule,
    BooksModule,
    ReservationsModule,
    EventsModule,
    PostsModule,
    UsersModule,
    AuthorsModule,
    CategoriesModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: AuthTokenGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RoutePolicyGuard,
    },
  ],
})
export class AppModule {}
