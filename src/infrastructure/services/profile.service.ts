import { prisma } from '../database/prisma';

export class ProfileService {
  /**
   * Adapts the user profile embedding based on successful outcomes (interviews, offers)
   * This implements the "AI improves recommendations" requirement.
   */
  async adaptProfile(userId: string, jobId: string) {
    const profile = await prisma.profile.findUnique({ where: { userId } });
    const job = await prisma.job.findUnique({ where: { id: jobId } });

    if (!profile || !job) return;

    // Fetch existing vectors using raw SQL (Prisma doesn't expose vector data directly)
    const [profileData]: any = await prisma.$queryRaw`SELECT embedding FROM "Profile" WHERE "userId" = ${userId}`;
    const [jobData]: any = await prisma.$queryRaw`SELECT embedding FROM "Job" WHERE id = ${jobId}`;

    if (!profileData.embedding || !jobData.embedding) return;

    const profileVec: number[] = profileData.embedding;
    const jobVec: number[] = jobData.embedding;

    // Blend vectors (Adaptive learning)
    const alpha = 0.1; // Learning rate
    const newVec = profileVec.map((val, i) => val * (1 - alpha) + jobVec[i] * alpha);

    // Save back to Profile
    const vectorString = `[${newVec.join(',')}]`;
    await prisma.$executeRawUnsafe(
      `UPDATE "Profile" SET embedding = ${vectorString}::vector WHERE "userId" = $1`,
      userId
    );
  }
}
