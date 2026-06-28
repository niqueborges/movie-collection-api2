import {
  IsNotEmpty,
  IsUUID,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReviewDto {
  @IsNotEmpty({ message: 'The movie ID is required.' })
  @IsUUID('4', { message: 'The movie ID must be a valid UUID.' })
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'The ID of the movie being reviewed',
  })
  movieId!: string;

  @IsNotEmpty({ message: 'The rating is required.' })
  @IsNumber(
    { maxDecimalPlaces: 1 },
    { message: 'The rating must be a number with at most 1 decimal place.' },
  )
  @Min(0, { message: 'The minimum rating is 0.' })
  @Max(10, { message: 'The maximum rating is 10.' })
  @ApiProperty({
    example: 8.5,
    description: 'Rating from 0 to 10',
    minimum: 0,
    maximum: 10,
  })
  rating!: number;

  @IsOptional()
  @IsString({ message: 'The comment must be text.' })
  @ApiPropertyOptional({
    example: 'Great movie!',
    description: 'Optional text comment',
  })
  comment?: string;
}
