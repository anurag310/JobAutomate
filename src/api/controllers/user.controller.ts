import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../../infrastructure/database/prisma';
import { ResumeService } from '../../infrastructure/services/resume.service';
import { ProfileService } from '../../infrastructure/services/profile.service';
import { AuthRequest } from '../middlewares/auth.middleware';
import { asyncHandler } from '../../shared/utils/asyncHandler';

export class UserController {
  constructor(
    private resumeService: ResumeService,
    private profileService: ProfileService
  ) {}

  register = asyncHandler(async (req: Request, res: Response) => {
    const { email, password, firstName, lastName } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { email, passwordHash, firstName, lastName }
    });

    // Create an empty profile for the new user
    await prisma.profile.create({
      data: { userId: user.id, skills: [], autoApply: false }
    });

    // Add a welcome system notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Welcome to JobAuto AI!',
        message: 'Upload your resume in the Dashboard or Resume AI section to get started with semantic matches.',
        type: 'System'
      }
    });

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET || 'secret');
    return res.status(201).json({ token, user: { id: user.id, email: user.email, firstName, lastName } });
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET || 'secret');
    return res.status(200).json({ token, user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName } });
  });

  uploadResume = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId || !req.file) {
      return res.status(400).json({ error: 'User or file missing' });
    }

    await this.resumeService.processResume(userId, req.file.buffer);

    // Create a notification for successful resume parsing
    await prisma.notification.create({
      data: {
        userId,
        title: 'Resume Processed Successfully!',
        message: 'Your profile has been updated and AI models are ready to recommend matched roles.',
        type: 'System'
      }
    });

    return res.status(200).json({ success: true, message: 'Resume uploaded and processed' });
  });

  getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const profile = await prisma.profile.findUnique({
      where: { userId },
      include: { user: { select: { firstName: true, lastName: true, email: true } } }
    });

    return res.status(200).json({ success: true, data: profile });
  });

  updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { autoApply, minSalary, skills } = req.body;

    const profile = await prisma.profile.upsert({
      where: { userId },
      update: {
        autoApply: autoApply !== undefined ? autoApply : undefined,
        minSalary: minSalary !== undefined ? parseInt(minSalary, 10) : undefined,
        skills: skills !== undefined ? skills : undefined
      },
      create: {
        userId,
        autoApply: autoApply || false,
        minSalary: minSalary ? parseInt(minSalary, 10) : undefined,
        skills: skills || []
      }
    });

    return res.status(200).json({ success: true, data: profile });
  });

  getApplications = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const applications = await prisma.application.findMany({
      where: { userId },
      include: { job: true },
      orderBy: { updatedAt: 'desc' }
    });

    return res.status(200).json({ success: true, data: applications });
  });

  createApplication = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { jobId, notes } = req.body;
    if (!jobId) return res.status(400).json({ error: 'Job ID is required' });

    // Prevent duplicate applications
    const existing = await prisma.application.findUnique({
      where: { userId_jobId: { userId, jobId } }
    });

    if (existing) {
      return res.status(400).json({ error: 'You have already applied for this job' });
    }

    const application = await prisma.application.create({
      data: {
        userId,
        jobId,
        notes,
        status: 'Applied'
      },
      include: { job: true }
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: 'Application Created',
        message: `You successfully applied for the ${application.job.title} role at ${application.job.company}.`,
        type: 'Apply'
      }
    });

    return res.status(201).json({ success: true, data: application });
  });

  updateApplication = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { id } = req.params;
    const { status, notes } = req.body;

    const appBefore = await prisma.application.findFirst({
      where: { id, userId },
      include: { job: true }
    });

    if (!appBefore) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const application = await prisma.application.update({
      where: { id },
      data: {
        status: status !== undefined ? status : undefined,
        notes: notes !== undefined ? notes : undefined
      },
      include: { job: true }
    });

    // Trigger Adaptive vector blending if moved to Interview
    if (status === 'Interview' && appBefore.status !== 'Interview') {
      await this.profileService.adaptProfile(userId, application.jobId);

      await prisma.notification.create({
        data: {
          userId,
          title: 'AI Recommendation Adapted!',
          message: `Congratulations on your interview for ${application.job.title}! Our recommendation system has optimized your future recommendations.`,
          type: 'Match'
        }
      });
    }

    if (status && status !== appBefore.status) {
      await prisma.notification.create({
        data: {
          userId,
          title: 'Application Status Updated',
          message: `Your application for ${application.job.title} at ${application.job.company} was moved to ${status}.`,
          type: 'System'
        }
      });
    }

    return res.status(200).json({ success: true, data: application });
  });

  getNotifications = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    return res.status(200).json({ success: true, data: notifications });
  });

  markNotificationRead = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { id } = req.params;

    const notification = await prisma.notification.update({
      where: { id },
      data: { read: true }
    });

    return res.status(200).json({ success: true, data: notification });
  });
}
