import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { WatchlistService } from './watchlist.service';
import { CreateWatchlistDto } from './dto/create-watchlist.dto';
import { PaginationWatchlistDto } from './dto/pagination-watchlist.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface';

@ApiTags('watchlist')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('watchlist')
export class WatchlistController {
  private readonly logger = new Logger(WatchlistController.name);

  constructor(private readonly watchlistService: WatchlistService) {}

  @Post()
  @ApiOperation({ summary: 'Add a movie to the authenticated user watchlist' })
  @ApiResponse({
    status: 201,
    description: 'Movie added to watchlist successfully',
  })
  @ApiResponse({
    status: 409,
    description: 'Movie already exists in watchlist',
  })
  addMovie(
    @Request() req: AuthenticatedRequest,
    @Body() body: CreateWatchlistDto,
  ) {
    this.logger.log(
      `POST /watchlist - user ${req.user.id} adding movie ${body.movieId}`,
    );
    return this.watchlistService.addMovie(req.user.id, body.movieId);
  }

  @Get()
  @ApiOperation({
    summary: 'List all movies in the authenticated user watchlist',
  })
  @ApiResponse({ status: 200, description: 'Watchlist returned successfully' })
  findAll(
    @Request() req: AuthenticatedRequest,
    @Query() query: PaginationWatchlistDto,
  ) {
    this.logger.log(
      `GET /watchlist - user ${req.user.id} - page ${query.page}, limit ${query.limit}`,
    );
    return this.watchlistService.findAll(req.user.id, query.page, query.limit);
  }

  @Delete(':movieId')
  @ApiOperation({
    summary: 'Remove a movie from the authenticated user watchlist',
  })
  @ApiResponse({ status: 200, description: 'Movie removed successfully' })
  @ApiResponse({ status: 404, description: 'Movie not found in watchlist' })
  removeMovie(
    @Request() req: AuthenticatedRequest,
    @Param('movieId') movieId: string,
  ) {
    this.logger.log(`DELETE /watchlist/${movieId} - user ${req.user.id}`);
    return this.watchlistService.removeMovie(req.user.id, movieId);
  }
}
