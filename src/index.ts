import 'reflect-metadata';
// Polyfill for pdf-parse/pdf.js in Node.js
(global as any).DOMMatrix = class DOMMatrix {};

import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import cors from 'cors';
import * as dotenv from 'dotenv';
import multer from 'multer';
import { prisma } from './infrastructure/database/prisma';
import { ResumeService } from './infrastructure/services/resume.service';
import { ProfileService } from './infrastructure/services/profile.service';

const upload = multer({ storage: multer.memoryStorage() });

import path from 'path';
dotenv.config({ path: path.join(__dirname, '.env') });

import { JobController } from './api/controllers/job.controller';
import { MatchJobsUseCase } from './application/use-cases/match-jobs.use-case';
import { JobRepository } from './infrastructure/database/repositories/job.repository';
import { OpenAIService } from './infrastructure/ai/openai.service';
import { UserController } from './api/controllers/user.controller';
import { AutomationController } from './api/controllers/automation.controller';
import { authMiddleware } from './api/middlewares/auth.middleware';
import { errorHandler } from './api/middlewares/errorHandler.middleware';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(morgan('dev'));
app.use(cors()); // Enable CORS for Angular frontend
app.use(express.json());

// Initialize Dependencies
const jobRepository = new JobRepository();
const aiService = new OpenAIService();
const resumeService = new ResumeService(aiService);
const profileService = new ProfileService();
const matchJobsUseCase = new MatchJobsUseCase(jobRepository, aiService);
const jobController = new JobController(matchJobsUseCase);
const userController = new UserController(resumeService, profileService);
const automationController = new AutomationController(jobRepository, aiService, profileService);

// Authentication Routes
app.post('/api/v1/auth/register', (req, res, next) => userController.register(req, res, next));
app.post('/api/v1/auth/login', (req, res, next) => userController.login(req, res, next));
app.post('/api/v1/auth/resume', authMiddleware, upload.single('resume'), (req, res, next) => userController.uploadResume(req, res, next));

// Profile Preferences Routes
app.get('/api/v1/profile', authMiddleware, (req, res, next) => userController.getProfile(req, res, next));
app.patch('/api/v1/profile', authMiddleware, (req, res, next) => userController.updateProfile(req, res, next));

// Job Recommendations Routes
app.post('/api/v1/jobs/recommendations', authMiddleware, (req, res, next) => jobController.getRecommendations(req, res, next));

// Application Tracking Routes (ATS)
app.get('/api/v1/applications', authMiddleware, (req, res, next) => userController.getApplications(req, res, next));
app.post('/api/v1/applications', authMiddleware, (req, res, next) => userController.createApplication(req, res, next));
app.patch('/api/v1/applications/:id', authMiddleware, (req, res, next) => userController.updateApplication(req, res, next));

// Notifications Routes
app.get('/api/v1/notifications', authMiddleware, (req, res, next) => userController.getNotifications(req, res, next));
app.patch('/api/v1/notifications/:id/read', authMiddleware, (req, res, next) => userController.markNotificationRead(req, res, next));

// n8n Webhook / Automation Routes
app.post('/api/v1/automation/jobs', (req, res, next) => automationController.handleNewJobs(req, res, next));
app.post('/api/v1/automation/email-event', (req, res, next) => automationController.handleGmailEvent(req, res, next));

// Basic Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Centralized Global Error Handler Middleware
app.use(errorHandler);

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
