import { Response } from 'express';
import { MatchJobsUseCase } from '../../application/use-cases/match-jobs.use-case';
import { AuthRequest } from '../middlewares/auth.middleware';
import { prisma } from '../../infrastructure/database/prisma';
import { asyncHandler } from '../../shared/utils/asyncHandler';

export class JobController {
  constructor(private matchJobsUseCase: MatchJobsUseCase) {}

  getRecommendations = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    let { resumeContent } = req.body;

    // Fallback: If no explicit resume content, check if they have a saved resume in their profile
    if (!resumeContent) {
      const profile = await prisma.profile.findUnique({ where: { userId } });
      if (profile && profile.resume) {
        resumeContent = profile.resume;
      }
    }

    // If there is still no resume, return the general jobs list as a fallback
    if (!resumeContent) {
      const defaultJobs = await prisma.job.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' }
      });
      return res.status(200).json({
        success: true,
        data: defaultJobs,
        fallback: true,
        message: 'Please upload a resume for personalized AI recommendations.'
      });
    }

    const jobs = await this.matchJobsUseCase.execute(userId, resumeContent);

    return res.status(200).json({
      success: true,
      data: jobs,
      fallback: false
    });
  });
}
