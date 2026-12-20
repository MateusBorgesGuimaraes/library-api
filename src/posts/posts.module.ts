import { Module } from '@nestjs/common';
import { PostsService } from './posts.service.js';
import { PostsController } from './posts.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity.js';
import { Post } from './entities/post.entity.js';
import { PostCategory } from './entities/post-category.entity.js';
import { PostCategoriesController } from './post-categories.controller.js';
import { PostCategoriesService } from './post-categories.service.js';
import { ImageStorageService } from '../common/storage/image-storage.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, Post, PostCategory])],
  controllers: [PostsController, PostCategoriesController],
  providers: [PostsService, PostCategoriesService, ImageStorageService],
})
export class PostsModule {}
