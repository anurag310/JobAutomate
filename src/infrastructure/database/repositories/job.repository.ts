import { IJobRepository } from '@/domain/repositories/job.repository.interface';
import { Job } from '@/domain/entities/job.entity';
import { prisma } from '../prisma';

export class JobRepository implements IJobRepository {
  
  private mapToDomain(dbJob: any): Job {
    return new Job(
      dbJob.id,
      dbJob.title,
      dbJob.company,
      dbJob.description,
      dbJob.location || '',
      dbJob.salaryRange || '',
      dbJob.requirements,
      undefined, // Embedding handled via raw query if needed
      dbJob.createdAt
    );
  }

  async findById(id: string): Promise<Job | null> {
    const dbJob = await prisma.job.findUnique({ where: { id } });
    return dbJob ? this.mapToDomain(dbJob) : null;
  }

  async save(job: Job): Promise<Job> {
    const dbJob = await prisma.job.upsert({
      where: { id: job.id || '' },
      update: {
        title: job.title,
        company: job.company,
        description: job.description,
        location: job.location,
        salaryRange: job.salaryRange,
        requirements: job.requirements,
      },
      create: {
        title: job.title,
        company: job.company,
        description: job.description,
        location: job.location,
        salaryRange: job.salaryRange,
        requirements: job.requirements,
      }
    });

    if (job.embedding) {
      const vectorString = `[${job.embedding.join(',')}]`;
      await prisma.$executeRawUnsafe(
        `UPDATE "Job" SET embedding = ${vectorString}::vector WHERE id = $1`,
        dbJob.id
      );
    }

    return this.mapToDomain(dbJob);
  }

  async findSimilarJobs(embedding: number[], limit: number): Promise<Job[]> {
    const vectorString = `[${embedding.join(',')}]`;
    
    // Prisma raw query for vector similarity
    const results: any[] = await prisma.$queryRaw`
      SELECT id, title, company, description, location, "salaryRange", requirements, "createdAt"
      FROM "Job"
      ORDER BY embedding <=> ${vectorString}::vector
      LIMIT ${limit}
    `;

    return results.map(this.mapToDomain);
  }

  async search(query: string, filters: any): Promise<Job[]> {
    const dbJobs = await prisma.job.findMany({
      where: {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
        ]
      }
    });
    return dbJobs.map(this.mapToDomain);
  }
}
