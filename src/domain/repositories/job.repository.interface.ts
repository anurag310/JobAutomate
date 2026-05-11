import { Job } from '@/domain/entities/job.entity';

export interface IJobRepository {
  findById(id: string): Promise<Job | null>;
  save(job: Job): Promise<Job>;
  findSimilarJobs(embedding: number[], limit: number): Promise<Job[]>;
  search(query: string, filters: any): Promise<Job[]>;
}
