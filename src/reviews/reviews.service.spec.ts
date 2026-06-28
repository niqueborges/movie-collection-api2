import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { Review } from './entities/review.entity';
import { Movie } from '../movies/entities/movie.entity';

describe('ReviewsService', () => {
  let service: ReviewsService;

  const mockReviewsRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockMoviesRepository = {
    findOne: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewsService,
        {
          provide: getRepositoryToken(Review),
          useValue: mockReviewsRepository,
        },
        {
          provide: getRepositoryToken(Movie),
          useValue: mockMoviesRepository,
        },
      ],
    }).compile();

    service = module.get<ReviewsService>(ReviewsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new review if it does not exist yet', async () => {
      const createReviewDto = {
        rating: 4.5,
        comment: 'Amazing movie!',
        movieId: 'movie-123',
      };
      const userId = 'user-123';

      mockMoviesRepository.findOne.mockResolvedValueOnce({ id: 'movie-123' });
      mockReviewsRepository.findOne.mockResolvedValueOnce(null);
      mockReviewsRepository.create.mockReturnValue(createReviewDto);
      mockReviewsRepository.save.mockResolvedValueOnce({
        id: 'review-123',
        ...createReviewDto,
        userId,
      });
      mockReviewsRepository.find.mockResolvedValueOnce([{ rating: 4.5 }]);

      const result = await service.create(createReviewDto, userId);

      expect(result).toBeDefined();
      expect(mockReviewsRepository.save).toHaveBeenCalled();
      expect(mockMoviesRepository.update).toHaveBeenCalledWith('movie-123', {
        averageRating: 4.5,
        totalReviews: 1,
      });
    });

    it('should update the existing review instead of creating a new one if it already exists', async () => {
      const createReviewDto = {
        rating: 5.0,
        comment: 'Updated comment!',
        movieId: 'movie-123',
      };
      const userId = 'user-123';
      const existingReview = {
        id: 'review-old-uuid',
        rating: 3.0,
        comment: 'Old comment',
        userId,
        movieId: 'movie-123',
      };

      mockMoviesRepository.findOne.mockResolvedValueOnce({ id: 'movie-123' });
      mockReviewsRepository.findOne.mockResolvedValueOnce(existingReview);
      mockReviewsRepository.update.mockResolvedValueOnce(undefined);
      mockReviewsRepository.find.mockResolvedValueOnce([{ rating: 5.0 }]);
      mockReviewsRepository.findOne.mockResolvedValueOnce({
        ...existingReview,
        ...createReviewDto,
      });

      const result = await service.create(createReviewDto, userId);

      expect(result).toBeDefined();
      expect(mockReviewsRepository.save).not.toHaveBeenCalled();
      expect(mockReviewsRepository.update).toHaveBeenCalledWith(
        'review-old-uuid',
        createReviewDto,
      );
    });

    it('should throw an error if the movie does not exist', async () => {
      const createReviewDto = {
        rating: 4.5,
        comment: 'Amazing movie!',
        movieId: 'non-existent-movie',
      };
      const userId = 'user-123';

      mockMoviesRepository.findOne.mockResolvedValueOnce(null);

      await expect(service.create(createReviewDto, userId)).rejects.toThrow(
        new BadRequestException('Movie not found.'),
      );

      expect(mockReviewsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAllByUserId', () => {
    it('should return paginated reviews and total count', async () => {
      const userId = 'user-123';
      const mockReviewsList = [
        { id: 'review-2', rating: 5, comment: 'Adorei!', userId },
        { id: 'review-1', rating: 4, comment: 'Bom', userId },
      ];
      const mockTotalCount = 2;

      mockReviewsRepository.findAndCount.mockResolvedValueOnce([
        mockReviewsList,
        mockTotalCount,
      ]);

      const result = await service.findAllByUserId(userId, 1, 2);

      expect(result).toBeDefined();
      expect(result.data).toEqual(mockReviewsList);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.lastPage).toBe(1);

      expect(mockReviewsRepository.findAndCount).toHaveBeenCalledWith({
        where: { userId },
        relations: { movie: true },
        take: 2,
        skip: 0,
        order: { id: 'DESC' },
      });
    });

    it('should fallback to page 1 and limit 10 if invalid numbers are passed', async () => {
      const userId = 'user-123';

      mockReviewsRepository.findAndCount.mockResolvedValueOnce([[], 0]);

      await service.findAllByUserId(userId, 0, -5);

      expect(mockReviewsRepository.findAndCount).toHaveBeenCalledWith({
        where: { userId },
        relations: { movie: true },
        take: 1,
        skip: 0,
        order: { id: 'DESC' },
      });
    });
  });

  describe('update', () => {
    it('should update a review and recalculate movie rating', async () => {
      const updateReviewDto = { rating: 8.0, comment: 'Filme muito bom!' };
      const userId = 'user-123';
      const existingReview = {
        id: 'review-123',
        rating: 5.0,
        comment: 'Mais ou menos',
        userId: 'user-123',
        movieId: 'movie-123',
      };

      mockReviewsRepository.findOne.mockResolvedValueOnce(existingReview);
      mockReviewsRepository.update.mockResolvedValueOnce(undefined);
      mockReviewsRepository.find.mockResolvedValueOnce([
        { rating: 9.0 },
        { rating: 7.5 },
        { rating: 6.0 },
      ]);
      mockReviewsRepository.findOne.mockResolvedValueOnce({
        ...existingReview,
        ...updateReviewDto,
      });

      const result = await service.update(
        'review-123',
        updateReviewDto,
        userId,
      );

      expect(result).toBeDefined();
      expect(mockReviewsRepository.update).toHaveBeenCalledWith(
        'review-123',
        updateReviewDto,
      );
      expect(mockMoviesRepository.update).toHaveBeenCalledWith('movie-123', {
        averageRating: 7.5,
        totalReviews: 3,
      });
    });

    it('should throw an error if the review does not exist', async () => {
      const updateReviewDto = { rating: 4.0 };

      mockReviewsRepository.findOne.mockResolvedValueOnce(null);

      await expect(
        service.update('review-inexistente', updateReviewDto, 'user-123'),
      ).rejects.toThrow(new BadRequestException('Review not found.'));

      expect(mockReviewsRepository.update).not.toHaveBeenCalled();
    });

    it('should throw an error if user tries to update a review they do not own', async () => {
      const updateReviewDto = { rating: 3.0 };
      const existingReview = {
        id: 'review-123',
        userId: 'owner-user-id',
        movieId: 'movie-123',
      };

      mockReviewsRepository.findOne.mockResolvedValueOnce(existingReview);

      await expect(
        service.update('review-123', updateReviewDto, 'malicious-user-id'),
      ).rejects.toThrow(
        new BadRequestException('You can only update your own reviews.'),
      );

      expect(mockReviewsRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete the review successfully and recalculate movie rating to 0 if it was the only one', async () => {
      const userId = 'user-123';
      const existingReview = {
        id: 'review-123',
        userId: 'user-123',
        movieId: 'movie-123',
        rating: 5.0,
      };

      mockReviewsRepository.findOne.mockResolvedValueOnce(existingReview);
      mockReviewsRepository.delete.mockResolvedValueOnce(undefined);
      mockReviewsRepository.find.mockResolvedValueOnce([]);

      await expect(service.remove('review-123', userId)).resolves.not.toThrow();

      expect(mockReviewsRepository.delete).toHaveBeenCalledWith('review-123');
      expect(mockMoviesRepository.update).toHaveBeenCalledWith('movie-123', {
        averageRating: 0,
        totalReviews: 0,
      });
    });

    it('should throw an error if user tries to delete a review they do not own', async () => {
      const existingReview = {
        id: 'review-123',
        userId: 'owner-user-id',
        movieId: 'movie-123',
      };

      mockReviewsRepository.findOne.mockResolvedValueOnce(existingReview);

      await expect(
        service.remove('review-123', 'malicious-user-id'),
      ).rejects.toThrow(
        new BadRequestException('You can only delete your own reviews.'),
      );

      expect(mockReviewsRepository.delete).not.toHaveBeenCalled();
    });
  });
});
