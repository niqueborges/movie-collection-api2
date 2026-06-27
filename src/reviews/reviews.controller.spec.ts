import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, BadRequestException } from '@nestjs/common'
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';

describe('ReviewsController', () => {
    let controller: ReviewsController;
    let service: ReviewsService;

    const mockReviewsService = {
        create: jest.fn(),
        findAllByUserId: jest.fn(),
        update: jest.fn(),
        remove: jest.fn()
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [ReviewsController],
            providers: [
                {
                    provide: ReviewsService,
                    useValue: mockReviewsService,
                },
            ],
        }).compile();

        controller = module.get<ReviewsController>(ReviewsController);
        service = module.get<ReviewsService>(ReviewsService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    describe('create', () => {
        const userId = 'user-123';
        const createReviewDto = { rating: 5, comment: 'Ótimo filme!', movieId: 'movie-1' };
        const mockRequest = { user: { id: userId } };

        it('should create or update a review successfully (201 Created)', async () => {
            const mockCreatedReview = { id: 'review-123', ...createReviewDto, userId };

            mockReviewsService.create.mockResolvedValueOnce(mockCreatedReview);

            const result = await controller.create(createReviewDto, mockRequest);

            expect(result).toBeDefined();
            expect(service.create).toHaveBeenCalledWith(createReviewDto, userId);
            expect(result.comment).toBe('Ótimo filme!');
        });

        it('should throw UnauthorizedException if user is not authorized (401)', async () => {
            mockReviewsService.create.mockRejectedValueOnce(
                new UnauthorizedException('Unauthorized access.')
            );

            await expect(
                controller.create(createReviewDto, mockRequest)
            ).rejects.toThrow(new UnauthorizedException('Unauthorized access.'));

            expect(service.create).toHaveBeenCalledWith(createReviewDto, userId);
        });
    });

    describe('findMyReviews', () => {
        it('should return paginated user reviews successfully', async () => {
            const userId = 'user-123';
            const mockRequest = { user: { id: userId } };

            const mockReviewsList = [
                { id: 'review-1', rating: 5, comment: 'Ótimo filme!', userId, movieId: 'movie-1' }
            ];

            const mockPaginatedResult = {
                data: mockReviewsList,
                total: 1,
                page: 1,
                lastPage: 1
            };

            mockReviewsService.findAllByUserId.mockResolvedValueOnce(mockPaginatedResult);

            const result = await controller.findMyReviews(mockRequest, '1', '10');

            expect(result).toBeDefined();

            expect(service.findAllByUserId).toHaveBeenCalledWith(userId, 1, 10);

            expect(result.total).toBe(1);
            expect(result.page).toBe(1);
            expect(result.lastPage).toBe(1);

            expect(result.data).toBeDefined();
        });

        it('should throw UnauthorizedException if service rejects access', async () => {
            const mockRequest = { user: { id: 'user-nao-autorizado' } };

            mockReviewsService.findAllByUserId.mockRejectedValueOnce(
                new UnauthorizedException('Unauthorized access.')
            );

            await expect(
                controller.findMyReviews(mockRequest, '1', '10')
            ).rejects.toThrow(new UnauthorizedException('Unauthorized access.'));

            expect(service.findAllByUserId).toHaveBeenCalledWith('user-nao-autorizado', 1, 10);
        });
    });

    describe('update', () => {
        const reviewId = 'review-123';
        const userId = 'user-123';
        const updateReviewDto = { rating: 4, comment: 'Filme muito bom!' };
        const mockRequest = { user: { id: userId } };

        it('should update a review and return the mapped response (200 OK)', async () => {
            const mockUpdatedReview = { id: reviewId, ...updateReviewDto, userId, movieId: 'movie-1' };

            mockReviewsService.update.mockResolvedValueOnce(mockUpdatedReview);

            const result = await controller.update(reviewId, updateReviewDto, mockRequest);

            expect(result).toBeDefined();
            expect(service.update).toHaveBeenCalledWith(reviewId, updateReviewDto, userId);
            expect(result.comment).toBe('Filme muito bom!');
        });

        it('should throw UnauthorizedException if user is not authorized (401)', async () => {
            mockReviewsService.update.mockRejectedValueOnce(
                new UnauthorizedException('Unauthorized access.')
            );

            await expect(
                controller.update(reviewId, updateReviewDto, mockRequest)
            ).rejects.toThrow(new UnauthorizedException('Unauthorized access.'));

            expect(service.update).toHaveBeenCalledWith(reviewId, updateReviewDto, userId);
        });

        it('should throw BadRequestException if user is not the owner (400)', async () => {
            mockReviewsService.update.mockRejectedValueOnce(
                new BadRequestException('You can only update your own reviews.')
            );

            await expect(
                controller.update(reviewId, updateReviewDto, mockRequest)
            ).rejects.toThrow(new BadRequestException('You can only update your own reviews.'));

            expect(service.update).toHaveBeenCalledWith(reviewId, updateReviewDto, userId);
        });
    });

    describe('remove', () => {
        const reviewId = 'review-123';
        const userId = 'user-123';
        const mockRequest = { user: { id: userId } };

        it('should delete a review successfully (204 No Content)', async () => {
            mockReviewsService.remove.mockResolvedValueOnce(undefined);

            const result = await controller.remove(reviewId, mockRequest);

            expect(result).toBeUndefined();
            expect(service.remove).toHaveBeenCalledWith(reviewId, userId);
        });

        it('should throw UnauthorizedException if user is not authorized (401)', async () => {
            mockReviewsService.remove.mockRejectedValueOnce(
                new UnauthorizedException('Unauthorized access.')
            );

            await expect(
                controller.remove(reviewId, mockRequest)
            ).rejects.toThrow(new UnauthorizedException('Unauthorized access.'));

            expect(service.remove).toHaveBeenCalledWith(reviewId, userId);
        });

        it('should throw BadRequestException if user is not the owner (400)', async () => {
            mockReviewsService.remove.mockRejectedValueOnce(
                new BadRequestException('You can only delete your own reviews.')
            );

            await expect(
                controller.remove(reviewId, mockRequest)
            ).rejects.toThrow(new BadRequestException('You can only delete your own reviews.'));

            expect(service.remove).toHaveBeenCalledWith(reviewId, userId);
        });
    });
});