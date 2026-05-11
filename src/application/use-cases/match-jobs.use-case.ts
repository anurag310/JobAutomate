import { IJobRepository } from '@/domain/repositories/job.repository.interface';
import { IAIService } from '@/application/services/ai.service.interface';
import { Job } from '@/domain/entities/job.entity';

export class MatchJobsUseCase {
  constructor(
    private jobRepository: IJobRepository,
    private aiService: IAIService
  ) {}

  async execute(userId: string, resumeContent: string): Promise<Job[]> {
    // 1. Generate embedding for the resume
    const embedding = await this.aiService.generateEmbedding(resumeContent);

    // 2. Perform semantic search using the embedding
    const similarJobs = await this.jobRepository.findSimilarJobs(embedding, 10);

    return similarJobs;
  }
}
