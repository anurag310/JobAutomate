import { Request, Response } from 'express';
import axios from 'axios';
import { IJobRepository } from '../../domain/repositories/job.repository.interface';
import { Job } from '../../domain/entities/job.entity';
import { prisma } from '../../infrastructure/database/prisma';
import { OpenAIService } from '../../infrastructure/ai/openai.service';
import { ProfileService } from '../../infrastructure/services/profile.service';

export class AutomationController {
  constructor(
    private jobRepository: IJobRepository,
    private aiService: OpenAIService,
    private profileService: ProfileService
  ) {}

  async handleNewJobs(req: Request, res: Response) {
    const { jobs } = req.body; 

    if (!Array.isArray(jobs)) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    for (const jobData of jobs) {
      try {
        const fullText = `${jobData.title} ${jobData.company} ${jobData.description}`;
        const embedding = await this.aiService.generateEmbedding(fullText);

        const job = new Job(
          '',
          jobData.title,
          jobData.company,
          jobData.description,
          jobData.location || '',
          jobData.salaryRange || '',
          jobData.requirements || [],
          embedding
        );
        const savedJob = await this.jobRepository.save(job);

        const matchingUsers: any[] = await prisma.$queryRaw`
          SELECT u.id, u.email, p."autoApply"
          FROM "Profile" p
          JOIN "User" u ON u.id = p."userId"
          WHERE p.embedding <=> ${`[${embedding.join(',')}]`}::vector < 0.2
        `;

        for (const user of matchingUsers) {
          if (process.env.N8N_MATCH_WEBHOOK) {
            await axios.post(process.env.N8N_MATCH_WEBHOOK, {
              userId: user.id,
              userEmail: user.email,
              jobId: savedJob.id,
              jobTitle: savedJob.title,
              company: savedJob.company,
              matchScore: 0.95 
            }).catch((err: any) => console.error('n8n notification failed', err.message));
          }

          if (user.autoApply && process.env.N8N_APPLY_WEBHOOK) {
            await axios.post(process.env.N8N_APPLY_WEBHOOK, {
              userId: user.id,
              userEmail: user.email,
              jobId: savedJob.id,
            }).then(async () => {
              await prisma.application.create({
                data: { userId: user.id, jobId: savedJob.id, status: 'Applied' }
              });
            }).catch((err: any) => console.error('n8n auto-apply failed', err.message));
          }
        }
      } catch (err: any) {
        console.error('Error processing job:', err.message);
      }
    }

    return res.status(200).json({ success: true, count: jobs.length });
  }

  async handleGmailEvent(req: Request, res: Response) {
    const { userId, jobId, threadId, status, feedback } = req.body;

    try {
      await prisma.application.updateMany({
        where: { userId, jobId },
        data: {
          status,
          threadId,
          lastFeedback: feedback,
          updatedAt: new Date()
        }
      });

      if (status === 'Interview') {
        await this.profileService.adaptProfile(userId, jobId);
      }

      return res.status(200).json({ success: true, message: 'ATS and AI Profile updated' });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }
}
