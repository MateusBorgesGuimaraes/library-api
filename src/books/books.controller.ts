import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { BooksService } from './books.service.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';
import { FindBooksDto } from './dto/find-books.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { SetRoutePolicy } from '../auth/decorators/set-route-policy.decorator.js';
import { RoutePolicies } from '../auth/enum/route-policies.enum.js';
import { ImageUpload } from '../common/storage/image-upload.interceptor.js';

@Controller('books')
export class BooksController {
  constructor(private readonly booksService: BooksService) {}

  @Post()
  @SetRoutePolicy(RoutePolicies.BOOK_CREATE)
  create(@Body() createBookDto: CreateBookDto) {
    return this.booksService.create(createBookDto);
  }

  @Public()
  @Get()
  findAll(@Query() findBooksDto: FindBooksDto) {
    return this.booksService.findAll(findBooksDto);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.booksService.findOne(id);
  }

  @Patch(':id')
  @SetRoutePolicy(RoutePolicies.BOOK_UPDATE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateBookDto: UpdateBookDto,
  ) {
    return this.booksService.update(id, updateBookDto);
  }

  @Delete(':id')
  @SetRoutePolicy(RoutePolicies.BOOK_DELETE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.booksService.remove(id);
  }

  @Post(':id/cover')
  @SetRoutePolicy(RoutePolicies.BOOK_CREATE)
  @UseInterceptors(ImageUpload('cover'))
  setCover(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile(new ParseFilePipe()) file: Express.Multer.File,
  ) {
    return this.booksService.setCover(id, file);
  }

  @Delete(':id/cover')
  @SetRoutePolicy(RoutePolicies.BOOK_DELETE)
  removeCover(@Param('id', ParseUUIDPipe) id: string) {
    return this.booksService.removeCover(id);
  }
}
