import { PartialType } from '@nestjs/mapped-types';
import { IsIn, IsOptional } from 'class-validator';
import { CreateBookCopyDto } from './create-book-copy.dto.js';
import { BookCopyStatus } from '../entities/book-copy.entity.js';

export const MANUAL_COPY_STATUSES = [
  BookCopyStatus.AVAILABLE,
  BookCopyStatus.UNAVAILABLE,
] as const;

export class UpdateBookCopyDto extends PartialType(CreateBookCopyDto) {
  @IsOptional()
  @IsIn(MANUAL_COPY_STATUSES)
  status?: (typeof MANUAL_COPY_STATUSES)[number];
}
