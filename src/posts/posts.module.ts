import { Module } from '@nestjs/common';
import { PostsService } from './posts.service.js';
import { PostsController } from './posts.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity.js';
import { Post } from './entities/post.entity.js';
import { PostCategory } from './entities/post-category.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, Post, PostCategory])],
  controllers: [PostsController],
  providers: [PostsService],
})
export class PostsModule {}
