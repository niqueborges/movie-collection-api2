import { IsNumber, Min, Max, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateReviewDto {
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 1 },
    { message: 'The rating must be a number with at most 1 decimal place.' },
  )
  @Min(0, { message: 'The minimum rating is 0.' })
  @Max(10, { message: 'The maximum rating is 10.' })
  @ApiPropertyOptional({
    example: 8.5,
    description: 'Updated rating from 0 to 10',
    minimum: 0,
    maximum: 10,
  })
  rating?: number;

  @IsOptional()
  @IsString({ message: 'The comment must be text.' })
  @ApiPropertyOptional({
    example: 'Masterpiece',
    description: 'Updated text comment',
  })
  comment?: string;
}
