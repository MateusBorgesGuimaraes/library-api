import { IsUUID } from 'class-validator';

export class CreateReservationDto {
  @IsUUID('4')
  bookId: string;
}
