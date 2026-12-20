import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { PostCategoriesService } from './post-categories.service.js';
import { CreatePostCategoryDto } from './dto/create-post-category.dto.js';
import { UpdatePostCategoryDto } from './dto/update-post-category.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { SetRoutePolicy } from '../auth/decorators/set-route-policy.decorator.js';
import { RoutePolicies } from '../auth/enum/route-policies.enum.js';

@Controller('post-category')
export class PostCategoriesController {
  constructor(private readonly categoriesService: PostCategoriesService) {}

  @Post()
  @SetRoutePolicy(RoutePolicies.POST_CATEGORY_MANAGE)
  create(@Body() createDto: CreatePostCategoryDto) {
    return this.categoriesService.create(createDto);
  }

  @Public()
  @Get()
  findAll() {
    return this.categoriesService.findAll();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoriesService.findOne(id);
  }

  @Patch(':id')
  @SetRoutePolicy(RoutePolicies.POST_CATEGORY_MANAGE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdatePostCategoryDto,
  ) {
    return this.categoriesService.update(id, updateDto);
  }

  @Delete(':id')
  @SetRoutePolicy(RoutePolicies.POST_CATEGORY_MANAGE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.categoriesService.remove(id);
  }
}
