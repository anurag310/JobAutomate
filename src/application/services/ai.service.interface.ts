export interface IAIService {
  generateEmbedding(text: string): Promise<number[]>;
  generateTailoredCoverLetter(resume: string, jobDescription: string): Promise<string>;
  analyzeResume(resume: string): Promise<any>;
}
