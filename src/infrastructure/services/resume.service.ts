import pdf from 'pdf-parse';
import { OpenAIService } from '../ai/openai.service';
import { prisma } from '../database/prisma';

export class ResumeService {
  constructor(private aiService: OpenAIService) {}

  async processResume(userId: string, buffer: Buffer) {
    // pdf-parse can sometimes require this specific import handling in TS
    const data = await (pdf as any)(buffer);
    const text = data.text;

    // Generate Embedding
    const embedding = await this.aiService.generateEmbedding(text);

    // Update Profile with Resume Text and Embedding
    // We use a raw query because Prisma doesn't support vector updates in standard methods yet
    await prisma.profile.upsert({
      where: { userId },
      update: { resume: text },
      create: { userId, resume: text }
    });

    const vectorString = `[${embedding.join(',')}]`;
    await prisma.$executeRawUnsafe(
      `UPDATE "Profile" SET embedding = ${vectorString}::vector WHERE "userId" = $1`,
      userId
    );

    return text;
  }
}
