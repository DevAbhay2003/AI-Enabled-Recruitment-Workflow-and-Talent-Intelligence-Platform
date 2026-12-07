import { IsString, MinLength } from 'class-validator';

export class CreateNoteDto {
  @IsString()
  applicationId!: string;

  @IsString()
  @MinLength(1)
  content!: string;
}
