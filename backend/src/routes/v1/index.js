import { Router } from 'express';

import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import analyticsRoutes from './analytics.routes.js';
import dsaJourneyRoutes from './dsaJourney.routes.js';
import csCoreRoutes from './csCore.routes.js';
import developmentRoadmapRoutes from './developmentRoadmap.routes.js';
import interviewArenaRoutes from './interviewArena.routes.js';
import projectLabRoutes from './projectLab.routes.js';
import resumeRoutes from './resume.routes.js';
import dailyMissionsRoutes from './dailyMissions.routes.js';
import deadlinesRoutes from './deadlines.routes.js';

/**
 * Every domain's routes mounted at their final URL segment. This file is
 * the single map of "path -> route module" for API version 1 — reading
 * this top to bottom tells you the entire v1 surface area.
 */
const v1Router = Router();

v1Router.use('/auth', authRoutes);
v1Router.use('/user', userRoutes);
v1Router.use('/dashboard', dashboardRoutes);
v1Router.use('/analytics', analyticsRoutes);
v1Router.use('/dsa-journey', dsaJourneyRoutes);
v1Router.use('/cs-core', csCoreRoutes);
v1Router.use('/development-roadmap', developmentRoadmapRoutes);
v1Router.use('/interview-arena', interviewArenaRoutes);
v1Router.use('/project-lab', projectLabRoutes);
v1Router.use('/resume', resumeRoutes);
v1Router.use('/daily-missions', dailyMissionsRoutes);
v1Router.use('/deadlines', deadlinesRoutes);

export default v1Router;
