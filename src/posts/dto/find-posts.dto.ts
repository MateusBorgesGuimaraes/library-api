import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';
import { PostStatus } from '../entities/post.entity.js';

export enum PostSortBy {
  TITLE = 'title',
  CREATED_AT = 'createdAt',
}

export class FindPostsDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(180)
  search?: string;

  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

  @IsOptional()
  @IsUUID('4')
  categoryId?: string;

  @IsOptional()
  @IsEnum(PostSortBy)
  sortBy: PostSortBy = PostSortBy.TITLE;
}
