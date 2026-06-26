import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { Review } from './entities/review.entity';
import { Movie } from '../movies/entities/movie.entity';

describe('ReviewsService', () => {
  let service: ReviewsService;
  let reviewsRepository: Repository<Review>;
  let moviesRepository: Repository<Movie>;

  const mockReviewsRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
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
    reviewsRepository = module.get<Repository<Review>>(getRepositoryToken(Review));
    moviesRepository = module.get<Repository<Movie>>(getRepositoryToken(Movie));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new review if it does not exist yet', async () => {
      const createReviewDto = { rating: 4.5, comment: 'Amazing movie!', movieId: 'movie-123' };
      const userId = 'user-123';

      mockMoviesRepository.findOne.mockResolvedValueOnce({ id: 'movie-123' });
      mockReviewsRepository.findOne.mockResolvedValueOnce(null); 
      mockReviewsRepository.create.mockReturnValue(createReviewDto);
      mockReviewsRepository.save.mockResolvedValueOnce({ id: 'review-123', ...createReviewDto, userId });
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
      const createReviewDto = { rating: 5.0, comment: 'Updated comment!', movieId: 'movie-123' };
      const userId = 'user-123';
      const existingReview = { id: 'review-old-uuid', rating: 3.0, comment: 'Old comment', userId, movieId: 'movie-123' };
      
      mockMoviesRepository.findOne.mockResolvedValueOnce({ id: 'movie-123' });
      mockReviewsRepository.findOne.mockResolvedValueOnce(existingReview); // busca duplicidade
      mockReviewsRepository.update.mockResolvedValueOnce(undefined);
      mockReviewsRepository.find.mockResolvedValueOnce([{ rating: 5.0 }]);
      mockReviewsRepository.findOne.mockResolvedValueOnce({ ...existingReview, ...createReviewDto });

      const result = await service.create(createReviewDto, userId);

      expect(result).toBeDefined();
      expect(mockReviewsRepository.save).not.toHaveBeenCalled();
      expect(mockReviewsRepository.update).toHaveBeenCalledWith('review-old-uuid', createReviewDto);
    });

    it('should throw an error if the movie does not exist', async () => {
      const createReviewDto = { rating: 4.5, comment: 'Amazing movie!', movieId: 'non-existent-movie' };
      const userId = 'user-123';

      mockMoviesRepository.findOne.mockResolvedValueOnce(null);

      await expect(service.create(createReviewDto, userId)).rejects.toThrow(
        new BadRequestException('Movie not found.')
      );
      
      expect(mockReviewsRepository.save).not.toHaveBeenCalled();
    });
  });

  
});