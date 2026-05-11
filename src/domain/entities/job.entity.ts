export class Job {
  constructor(
    public readonly id: string,
    public readonly title: string,
    public readonly company: string,
    public readonly description: string,
    public readonly location: string,
    public readonly salaryRange: string,
    public readonly requirements: string[],
    public readonly embedding?: number[],
    public readonly createdAt: Date = new Date()
  ) {}
}
