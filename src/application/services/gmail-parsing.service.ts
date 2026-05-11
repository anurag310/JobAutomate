import OpenAI from 'openai';

export enum EmailType {
  INTERVIEW_INVITE = 'interview_invite',
  REJECTION = 'rejection',
  GENERAL_JOB_INFO = 'general_job_info',
  OTHER = 'other'
}

export class GmailParsingService {
  constructor(private openai: OpenAI) {}

  async detectJobEvent(subject: string, snippet: string): Promise<EmailType> {
    const prompt = `Analyze the following email subject and snippet to determine if it is a job interview invite, a rejection, or general job information.
    
    Subject: ${subject}
    Snippet: ${snippet}
    
    Respond with exactly one of: [interview_invite, rejection, general_job_info, other]`;

    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
    });

    const result = response.choices[0].message.content?.trim().toLowerCase();
    
    if (Object.values(EmailType).includes(result as EmailType)) {
      return result as EmailType;
    }

    return EmailType.OTHER;
  }
}
