import { PrismaClient } from '@prisma/client';
import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import { randomUUID } from 'crypto';

dotenv.config();

const prisma = new PrismaClient();
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const jobsToSeed = [
  {
    title: "Senior Fullstack Engineer",
    company: "Vercel",
    description: "Looking for an expert React and Node.js developer to help shape the future of modern frontend deployment. Experience with Next.js, Server Actions, edge functions, Tailwind, and high-performance Webpack or Turbopack is highly preferred.",
    location: "Remote, US",
    salaryRange: "$140,000 - $180,000",
    requirements: ["React", "Next.js", "TypeScript", "Node.js", "GraphQL"]
  },
  {
    title: "Lead AI Developer",
    company: "OpenAI",
    description: "Architect and deliver fine-tuning workflows, retrieval augmented generation systems, and semantic searching systems. Proficiency with LLMs, python, vector indexing, langchain, and pgvector embeddings is required.",
    location: "San Francisco, CA",
    salaryRange: "$180,000 - $240,000",
    requirements: ["Python", "PyTorch", "LLMs", "Vector Databases", "LangChain"]
  },
  {
    title: "UX/UI Product Designer",
    company: "Figma",
    description: "Join the Figma core design group. Help craft intuitive workflows, dynamic interaction prototyping systems, custom micro-animations, and sleek dark modes. Deep experience with component libraries and responsive UI is desired.",
    location: "Remote, US",
    salaryRange: "$110,000 - $150,000",
    requirements: ["Figma", "UI Design", "Prototyping", "UX Research", "SCSS"]
  },
  {
    title: "Data Platform Engineer",
    company: "Snowflake",
    description: "Design and implement robust real-time streaming data pipelines. Optimize high-volume analytical querying schemas. Deep skills in SQL, python, Snowflake datasets, Spark streaming, and Apache Kafka cluster coordination.",
    location: "Seattle, WA",
    salaryRange: "$130,000 - $170,000",
    requirements: ["SQL", "Python", "Apache Spark", "Kafka", "Data Modeling"]
  },
  {
    title: "Backend Security Engineer",
    company: "Cloudflare",
    description: "Enhance modern web application firewalls and secure edge networks. Experience defending distributed microservices against zero-day vulnerabilities, CORS routing leaks, and JWT key cracking attempts. High skill in Rust or Go.",
    location: "Austin, TX",
    salaryRange: "$150,000 - $190,000",
    requirements: ["Rust", "Go", "Network Security", "JWT", "Microservices"]
  },
  {
    title: "Growth Product Manager",
    company: "Stripe",
    description: "Scale high-performance payment checkout integrations. Define feature backlogs, lead sprint coordination, analyze user friction metrics, and partner with design leads to implement frictionless onboarding pipelines.",
    location: "Remote",
    salaryRange: "$120,000 - $160,000",
    requirements: ["Product Management", "A/B Testing", "SQL", "SaaS Growth", "Agile"]
  },
  {
    title: "DevOps Solutions Architect",
    company: "HashiCorp",
    description: "Lead automated cloud infrastructure orchestration and continuous delivery. Strong proficiency deploying Kubernetes clusters, writing modular Terraform scripts, configuring Redis caching layers, and managing secure vaults.",
    location: "Remote, US",
    salaryRange: "$140,000 - $185,000",
    requirements: ["Terraform", "Kubernetes", "AWS", "CI/CD", "Redis"]
  },
  {
    title: "Python AI Specialist",
    company: "Hugging Face",
    description: "Contribute to open-source model hubs. Fine-tune multimodal language models, write high-performance PyTorch neural layers, clean dataset repositories, and build interactive streamlit demonstration panels.",
    location: "New York, NY",
    salaryRange: "$135,000 - $175,000",
    requirements: ["Python", "PyTorch", "Transformers", "NLP", "Machine Learning"]
  }
];

async function main() {
  console.log('Clearing old Job and Application records...');
  await prisma.application.deleteMany();
  await prisma.job.deleteMany();

  console.log('Seeding 8 high-fidelity jobs with OpenAI vector embeddings...');

  for (const job of jobsToSeed) {
    const id = randomUUID();
    const textToEmbed = `${job.title} at ${job.company}. ${job.description} Requirements: ${job.requirements.join(', ')}`;
    
    let embedding: number[];
    try {
      const response = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: textToEmbed
      });
      embedding = response.data[0].embedding;
    } catch (err: any) {
      console.warn(`OpenAI API failed for ${job.title}, generating reproducible sinusoidal mock vector.`);
      embedding = new Array(1536).fill(0);
      for (let i = 0; i < 1536; i++) {
        const charCode = textToEmbed.charCodeAt(i % textToEmbed.length) || 32;
        embedding[i] = Math.sin(charCode + i) * 0.05;
      }
    }
    const vectorString = `[${embedding.join(',')}]`;


    // Insert job with vector using Prisma raw SQL
    await prisma.$executeRawUnsafe(
      `INSERT INTO "Job" (id, title, company, description, location, "salaryRange", requirements, embedding)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::vector)`,
      id,
      job.title,
      job.company,
      job.description,
      job.location,
      job.salaryRange,
      job.requirements,
      vectorString
    );
  }

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Error during database seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
