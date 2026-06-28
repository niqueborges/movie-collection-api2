import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
  Query,
  Logger,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewMapper } from './mappers/review-mapper.dto';
import { ResponseReviewDto } from './dto/response-review.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';

@ApiTags('reviews')
@Controller('reviews')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReviewsController {
  private readonly logger = new Logger(ReviewsController.name);

  constructor(private readonly reviewsService: ReviewsService) {}

  @ApiOperation({ summary: 'Create or update a review for a movie' })
  @ApiResponse({
    status: 201,
    description: 'Review successfully created/updated',
    type: ResponseReviewDto,
  })
  @Post()
  async create(
    @Body() createReviewDto: CreateReviewDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ResponseReviewDto> {
    this.logger.log(
      `User ${req.user.id} is creating/updating a review for movie ${createReviewDto.movieId}`,
    );

    const review = await this.reviewsService.create(
      createReviewDto,
      req.user.id,
    );
    return ReviewMapper.toResponse(review);
  }

  @ApiOperation({ summary: 'List all reviews from the authenticated user' })
  @ApiResponse({
    status: 200,
    description: 'Returns a paginated list of reviews',
  })
  @Get('me')
  async findMyReviews(
    @Req() req: AuthenticatedRequest,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<{
    data: ResponseReviewDto[];
    total: number;
    page: number;
    lastPage: number;
  }> {
    const pageNumber = page ? parseInt(page, 10) : 1;
    const limitNumber = limit ? parseInt(limit, 10) : 10;

    this.logger.log(
      `User ${req.user.id} requested their reviews paginated (Page: ${pageNumber}, Limit: ${limitNumber})`,
    );

    const paginatedReviews = await this.reviewsService.findAllByUserId(
      req.user.id,
      pageNumber,
      limitNumber,
    );

    return {
      data: ReviewMapper.toResponseList(paginatedReviews.data),
      total: paginatedReviews.total,
      page: paginatedReviews.page,
      lastPage: paginatedReviews.lastPage,
    };
  }

  @ApiOperation({ summary: 'Update a specific review' })
  @ApiResponse({
    status: 200,
    description: 'Review successfully updated',
    type: ResponseReviewDto,
  })
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateReviewDto: UpdateReviewDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ResponseReviewDto> {
    this.logger.log(`User ${req.user.id} is updating review ${id}`);

    const updatedReview = await this.reviewsService.update(
      id,
      updateReviewDto,
      req.user.id,
    );
    return ReviewMapper.toResponse(updatedReview);
  }

  @ApiOperation({ summary: 'Delete a specific review' })
  @ApiResponse({ status: 204, description: 'Review successfully deleted' })
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<void> {
    this.logger.log(`User ${req.user.id} is deleting review ${id}`);

    await this.reviewsService.remove(id, req.user.id);
  }
}
