import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { Review } from './entities/review.entity';
import { Movie } from '../movies/entities/movie.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@Injectable()
export class ReviewsService {
    private readonly logger = new Logger(ReviewsService.name);

    constructor(
        @InjectRepository(Review)
        private readonly reviewsRepository: Repository<Review>,
        @InjectRepository(Movie)
        private readonly moviesRepository: Repository<Movie>
    ) { }

    async create(createReviewDto: CreateReviewDto, userId: string): Promise<Review> {
        this.logger.log(`Processing review creation/update for movie ${createReviewDto.movieId} by user ${userId}`);

        const movieExists = await this.moviesRepository.findOne({
            where: { id: createReviewDto.movieId }
        });

        if (!movieExists) {
            this.logger.warn(`Failed to create review: Movie ${createReviewDto.movieId} not found`);
            throw new BadRequestException('Movie not found.');
        }

        const existingReview = await this.findOneByUserIdAndMovieId(userId, createReviewDto.movieId);

        if (existingReview) {
            this.logger.log(`Updating existing review ${existingReview.id} for movie ${createReviewDto.movieId}`);
            await this.reviewsRepository.update(existingReview.id, createReviewDto);
            await this.recalculateAverageRating(createReviewDto.movieId);
            return this.findOneById(existingReview.id);
        }

        this.logger.log(`Creating new review for movie ${createReviewDto.movieId}`);
        const review = this.reviewsRepository.create({ ...createReviewDto, userId });
        const savedReview = await this.reviewsRepository.save(review);
        await this.recalculateAverageRating(createReviewDto.movieId);
        return savedReview;
    }

    async findAllByUserId(userId: string, page: number = 1, limit: number = 10
    ): Promise<{ data: Review[]; total: number; page: number; lastPage: number }> {
        this.logger.log(`Fetching paginated reviews for user ${userId} - Page: ${page}, Limit: ${limit}`);

        const validPage = Math.max(1, page);
        const validLimit = Math.max(1, limit);
        const skip = (validPage - 1) * validLimit;

        const [reviews, total] = await this.reviewsRepository.findAndCount({
            where: { userId },
            relations: {
                movie: true,
            },
            take: validLimit,
            skip: skip,
            order: {
                id: 'DESC',
            }
        });

        const lastPage = Math.ceil(total / validLimit);

        return {
            data: reviews,
            total,
            page: validPage,
            lastPage,
        };
    }

    async update(id: string, updateReviewDto: UpdateReviewDto, userId: string): Promise<Review> {
        this.logger.log(`Attempting to update review ${id} by user ${userId}`);
        const existingReview = await this.findOneById(id);

        if (existingReview.userId !== userId) {
            this.logger.warn(`User ${userId} unauthorized to update review ${id}`);
            throw new BadRequestException('You can only update your own reviews.');
        }

        await this.reviewsRepository.update(id, updateReviewDto);
        await this.recalculateAverageRating(existingReview.movieId);
        return this.findOneById(id);
    }

    async remove(id: string, userId: string): Promise<void> {
        this.logger.log(`Attempting to delete review ${id} by user ${userId}`);
        const existingReview = await this.findOneById(id);

        if (existingReview.userId !== userId) {
            this.logger.warn(`User ${userId} unauthorized to delete review ${id}`);
            throw new BadRequestException('You can only delete your own reviews.');
        }

        await this.reviewsRepository.delete(id);
        await this.recalculateAverageRating(existingReview.movieId);
    }

    async recalculateAverageRating(movieId: string): Promise<void> {
        this.logger.log(`Recalculating ratings for movie ${movieId}`);
        const reviews = await this.reviewsRepository.find({
            where: { movieId },
        });

        const totalReviews = reviews.length;
        let averageRating = 0;

        if (totalReviews > 0) {
            const totalRating = reviews.reduce((sum, review) => sum + Number(review.rating), 0);
            averageRating = parseFloat((totalRating / totalReviews).toFixed(1));
        }

        this.logger.log(`Movie ${movieId} metrics updated: New Average = ${averageRating}, Total Reviews = ${totalReviews}`);

        await this.moviesRepository.update(movieId, {
            averageRating: averageRating,
            totalReviews: totalReviews,
        });
    }

    async findOneById(id: string): Promise<Review> {
        const review = await this.reviewsRepository.findOne({
            where: { id },
            relations: { user: true, movie: true },
        });

        if (!review) {
            this.logger.warn(`Review ${id} not found`);
            throw new BadRequestException('Review not found.');
        }

        return review;
    }

    async findOneByUserIdAndMovieId(userId: string, movieId: string): Promise<Review | null> {
        return this.reviewsRepository.findOne({
            where: { userId, movieId },
        });
    }
}