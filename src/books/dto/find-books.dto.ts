import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  IsEnum,
} from 'class-validator';

import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export enum BookSortBy {
  TITLE = 'title',
  CREATED_AT = 'createdAt',
}

export class FindBooksDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(180)
  search?: string;

  @IsOptional()
  @IsUUID('4')
  categoryId?: string;

  @IsOptional()
  @IsUUID('4')
  authorId?: string;

  @IsOptional()
  @IsEnum(BookSortBy)
  sortBy: BookSortBy = BookSortBy.TITLE;
}
