import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateBookCopyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  inventoryCode: string;

  @IsUUID('4')
  bookId: string;
}
