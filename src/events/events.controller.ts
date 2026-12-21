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
import { EventsService } from './events.service.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { FindEventsDto } from './dto/find-events.dto.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { SetRoutePolicy } from '../auth/decorators/set-route-policy.decorator.js';
import { RoutePolicies } from '../auth/enum/route-policies.enum.js';
import { ImageUpload } from '../common/storage/image-upload.interceptor.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @SetRoutePolicy(RoutePolicies.EVENT_CREATE)
  create(@Body() createEventDto: CreateEventDto) {
    return this.eventsService.create(createEventDto);
  }

  @Public()
  @Get()
  findAll(@Query() findEventsDto: FindEventsDto) {
    return this.eventsService.findAll(findEventsDto);
  }

  @Get('manage')
  @SetRoutePolicy(RoutePolicies.EVENT_READ_ALL)
  findAllManage(@Query() findEventsDto: FindEventsDto) {
    return this.eventsService.findAllManage(findEventsDto);
  }

  @Get('manage/:id')
  @SetRoutePolicy(RoutePolicies.EVENT_READ_ALL)
  findOneManage(@Param('id', ParseUUIDPipe) id: string) {
    return this.eventsService.findOne(id);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.eventsService.findPublished(id);
  }

  @Patch(':id')
  @SetRoutePolicy(RoutePolicies.EVENT_UPDATE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateEventDto: UpdateEventDto,
  ) {
    return this.eventsService.update(id, updateEventDto);
  }

  @Patch(':id/publish')
  @SetRoutePolicy(RoutePolicies.EVENT_PUBLISH)
  publish(@Param('id', ParseUUIDPipe) id: string) {
    return this.eventsService.publish(id);
  }

  @Patch(':id/cancel')
  @SetRoutePolicy(RoutePolicies.EVENT_UPDATE)
  cancel(@Param('id', ParseUUIDPipe) id: string) {
    return this.eventsService.cancel(id);
  }

  @Delete(':id')
  @SetRoutePolicy(RoutePolicies.EVENT_DELETE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.eventsService.remove(id);
  }

  @Post(':id/cover')
  @SetRoutePolicy(RoutePolicies.EVENT_UPDATE)
  @UseInterceptors(ImageUpload('cover'))
  setCover(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile(new ParseFilePipe()) file: Express.Multer.File,
  ) {
    return this.eventsService.setCover(id, file);
  }

  @Delete(':id/cover')
  @SetRoutePolicy(RoutePolicies.EVENT_UPDATE)
  removeCover(@Param('id', ParseUUIDPipe) id: string) {
    return this.eventsService.removeCover(id);
  }
}
