import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { BookCopiesService } from './book-copies.service.js';
import { CreateBookCopyDto } from './dto/create-book-copy.dto.js';
import { UpdateBookCopyDto } from './dto/update-book-copy.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { SetRoutePolicy } from '../auth/decorators/set-route-policy.decorator.js';
import { RoutePolicies } from '../auth/enum/route-policies.enum.js';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';

@Controller()
export class BookCopiesController {
  constructor(private readonly bookCopiesService: BookCopiesService) {}

  @Public()
  @Get('books/:bookId/copies')
  findAllByBook(
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Query() paginationQueryDto: PaginationQueryDto,
  ) {
    return this.bookCopiesService.findAllByBook(bookId, paginationQueryDto);
  }

  @Post('books/:bookId/copies')
  @SetRoutePolicy(RoutePolicies.BOOK_COPY_MANAGE)
  create(
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Body() createBookCopyDto: CreateBookCopyDto,
  ) {
    return this.bookCopiesService.create(bookId, createBookCopyDto);
  }

  @Get('book-copies/:id')
  @SetRoutePolicy(RoutePolicies.BOOK_COPY_MANAGE)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookCopiesService.findOne(id);
  }

  @Patch('book-copies/:id')
  @SetRoutePolicy(RoutePolicies.BOOK_COPY_MANAGE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateBookCopyDto: UpdateBookCopyDto,
  ) {
    return this.bookCopiesService.update(id, updateBookCopyDto);
  }

  @Delete('book-copies/:id')
  @SetRoutePolicy(RoutePolicies.BOOK_COPY_MANAGE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookCopiesService.remove(id);
  }
}
