import express from 'express';
import cors from 'cors';

// Import modular routers
import linesRouter from './routes/lines.js';
import projectsRouter, { activitiesRouter, projectMembersRouter } from './routes/projects.js';
import { researchersRouter, scholarshipsRouter, progressReportsRouter } from './routes/researchers.js';
import budgetsRouter from './routes/budgets.js';
import publicationsRouter from './routes/publications.js';
import { transfersRouter, agreementsRouter } from './routes/transfers.js';
import documentsRouter from './routes/documents.js';
import { diagnosticsRouter, reportsRouter } from './routes/diagnostics.js';
import aiRouter from './routes/ai.js';

const app = express();

// Standard middlewares
app.use(cors());
app.use(express.json());

// Mount routes
app.use('/api/lines', linesRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/project-members', projectMembersRouter);
app.use('/api/activities', activitiesRouter);

app.use('/api/researchers', researchersRouter);
app.use('/api/scholarships', scholarshipsRouter);
app.use('/api/progress-reports', progressReportsRouter);

app.use('/api/budgets', budgetsRouter);
app.use('/api/publications', publicationsRouter);
app.use('/api/transfers', transfersRouter);
app.use('/api/agreements', agreementsRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/diagnostics', diagnosticsRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/ai', aiRouter);

export default app;
