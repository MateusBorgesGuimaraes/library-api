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
import { PostsService } from './posts.service.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';
import { FindPostsDto } from './dto/find-posts.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { SetRoutePolicy } from '../auth/decorators/set-route-policy.decorator.js';
import { RoutePolicies } from '../auth/enum/route-policies.enum.js';
import { ImageUpload } from '../common/storage/image-upload.interceptor.js';
import { TokenPayloadParam } from '../auth/params/token-payload.param.js';
import { TokenPayloadDto } from '../auth/dto/token-payload.dto.js';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  @SetRoutePolicy(RoutePolicies.POST_CREATE)
  create(
    @TokenPayloadParam() tokenPayload: TokenPayloadDto,
    @Body() createPostDto: CreatePostDto,
  ) {
    return this.postsService.create(tokenPayload.sub, createPostDto);
  }

  @Public()
  @Get()
  findAll(@Query() findPostsDto: FindPostsDto) {
    return this.postsService.findAll(findPostsDto);
  }

  @Get('manage')
  @SetRoutePolicy(RoutePolicies.POST_READ_ALL)
  findAllManage(@Query() findPostsDto: FindPostsDto) {
    return this.postsService.findAllManage(findPostsDto);
  }

  @Get('manage/:id')
  @SetRoutePolicy(RoutePolicies.POST_READ_ALL)
  findOneManage(@Param('id', ParseUUIDPipe) id: string) {
    return this.postsService.findOne(id);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.postsService.findPublished(id);
  }

  @Patch(':id')
  @SetRoutePolicy(RoutePolicies.POST_UPDATE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePostDto: UpdatePostDto,
  ) {
    return this.postsService.update(id, updatePostDto);
  }

  @Patch(':id/publish')
  @SetRoutePolicy(RoutePolicies.POST_PUBLISH)
  publish(@Param('id', ParseUUIDPipe) id: string) {
    return this.postsService.publish(id);
  }

  @Delete(':id')
  @SetRoutePolicy(RoutePolicies.POST_DELETE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.postsService.remove(id);
  }

  @Post(':id/cover')
  @SetRoutePolicy(RoutePolicies.POST_UPDATE)
  @UseInterceptors(ImageUpload('cover'))
  setCover(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile(new ParseFilePipe()) file: Express.Multer.File,
  ) {
    return this.postsService.setCover(id, file);
  }

  @Delete(':id/cover')
  @SetRoutePolicy(RoutePolicies.POST_UPDATE)
  removeCover(@Param('id', ParseUUIDPipe) id: string) {
    return this.postsService.removeCover(id);
  }
}
