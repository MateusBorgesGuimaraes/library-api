import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreatePostCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name: string;
}
