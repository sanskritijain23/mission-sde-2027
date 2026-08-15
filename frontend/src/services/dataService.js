// Frontend data-service layer.
//
// Every function here maps 1:1 to a backend endpoint (see backend
// src/routes/v1/*.routes.js). Pages call these instead of importing
// static data from src/data/*.js. Backend mapper responses are used
// directly wherever possible — see each backend mapper file for the
// exact response shape.

import { apiClient } from './apiClient';

function expectArray(value, label) {
  if (Array.isArray(value)) return value;
  throw new Error(`${label} response was not an array.`);
}

// --- Dashboard -------------------------------------------------------
export const fetchDashboardView = () => apiClient.get('/dashboard');

// --- Analytics ---------------------------------------------------------
export const fetchAnalyticsView = () => apiClient.get('/analytics');

// --- DSA Journey ---------------------------------------------------------
export const fetchDSAJourneyView = () => apiClient.get('/dsa-journey');
export const updateDSAOverview = (payload) => apiClient.patch('/dsa-journey/overview', payload);
export const createDSAProblem = (payload) => apiClient.post('/dsa-journey/problems', payload);
export const updateDSAProblem = (id, payload) => apiClient.patch(`/dsa-journey/problems/${id}`, payload);
export const deleteDSAProblem = (id) => apiClient.delete(`/dsa-journey/problems/${id}`);
export const updateDSATopic = (id, payload) => apiClient.patch(`/dsa-journey/topics/${id}`, payload);
export const createDSATarget = (payload) => apiClient.post('/dsa-journey/targets', payload);
export const updateDSATarget = (id, payload) => apiClient.patch(`/dsa-journey/targets/${id}`, payload);
export const deleteDSATarget = (id) => apiClient.delete(`/dsa-journey/targets/${id}`);

// --- CS Core Academy ---------------------------------------------------------
export const fetchCSCoreView = () => apiClient.get('/cs-core');
export const updateCSCoreTopicStatus = (id, status) =>
  apiClient.patch(`/cs-core/topics/${id}/status`, { status });
export const updateCSCoreSubjectProgress = (id, payload) =>
  apiClient.patch(`/cs-core/subjects/${id}/progress`, payload);
export const createCSCoreGoal = (payload) => apiClient.post('/cs-core/goals', payload);
export const updateCSCoreGoal = (id, payload) => apiClient.patch(`/cs-core/goals/${id}`, payload);
export const deleteCSCoreGoal = (id) => apiClient.delete(`/cs-core/goals/${id}`);

// --- Development Roadmap ---------------------------------------------------------
export const fetchDevelopmentRoadmapView = () => apiClient.get('/development-roadmap');
export const updateDevelopmentRoadmapItem = (id, payload) =>
  apiClient.patch(`/development-roadmap/items/${id}`, payload);
export const createDevelopmentRoadmapProject = (payload) =>
  apiClient.post('/development-roadmap/projects', payload);
export const updateDevelopmentRoadmapProject = (id, payload) =>
  apiClient.patch(`/development-roadmap/projects/${id}`, payload);
export const deleteDevelopmentRoadmapProject = (id) =>
  apiClient.delete(`/development-roadmap/projects/${id}`);
export const createDevelopmentRoadmapGoal = (payload) =>
  apiClient.post('/development-roadmap/goals', payload);
export const updateDevelopmentRoadmapGoal = (id, payload) =>
  apiClient.patch(`/development-roadmap/goals/${id}`, payload);
export const deleteDevelopmentRoadmapGoal = (id) =>
  apiClient.delete(`/development-roadmap/goals/${id}`);

// --- Interview Arena ---------------------------------------------------------
export const fetchInterviewArenaView = () => apiClient.get('/interview-arena');
export const updateInterviewPrepTopicStatus = (id, status) =>
  apiClient.patch(`/interview-arena/prep-topics/${id}/status`, { status });
export const updateInterviewPrepArea = (id, payload) =>
  apiClient.patch(`/interview-arena/prep-areas/${id}`, payload);
export const createInterviewCompany = (payload) => apiClient.post('/interview-arena/companies', payload);
export const updateInterviewCompany = (id, payload) =>
  apiClient.patch(`/interview-arena/companies/${id}`, payload);
export const deleteInterviewCompany = (id) => apiClient.delete(`/interview-arena/companies/${id}`);
export const updateInterviewChecklistItem = (id, completed) =>
  apiClient.patch(`/interview-arena/checklist/${id}`, { completed });

// --- Project Lab ---------------------------------------------------------
export const fetchProjectLabView = () => apiClient.get('/project-lab');
export const createProject = (payload) => apiClient.post('/project-lab/projects', payload);
export const updateProject = (id, payload) => apiClient.patch(`/project-lab/projects/${id}`, payload);
export const deleteProject = (id) => apiClient.delete(`/project-lab/projects/${id}`);
export const updateProjectProgress = (id, current) =>
  apiClient.patch(`/project-lab/projects/${id}/progress`, { progressCurrent: current });
export const updateProjectStatus = (id, status) =>
  apiClient.patch(`/project-lab/projects/${id}/status`, { status });

// --- Resume Center ---------------------------------------------------------
export const fetchResumeView = () => apiClient.get('/resume');
export const updateResumeProfile = (payload) => apiClient.patch('/resume/profile', payload);
export const updateResumeScores = (payload) => apiClient.patch('/resume/scores', payload);
export const createResumeSection = (payload) => apiClient.post('/resume/sections', payload);
export const updateResumeSection = (id, payload) => apiClient.patch(`/resume/sections/${id}`, payload);
export const deleteResumeSection = (id) => apiClient.delete(`/resume/sections/${id}`);
export const createResumeImprovement = (payload) => apiClient.post('/resume/improvements', payload);
export const deleteResumeImprovement = (id) => apiClient.delete(`/resume/improvements/${id}`);
export const createResumeVersion = (payload) => apiClient.post('/resume/versions', payload);
export const updateResumeVersion = (id, payload) => apiClient.patch(`/resume/versions/${id}`, payload);
export const deleteResumeVersion = (id) => apiClient.delete(`/resume/versions/${id}`);

// --- Daily Missions ---------------------------------------------------------
export const fetchDailyMissionsCategories = async () => {
  const data = await apiClient.get('/daily-missions/categories');
  return expectArray(data?.categories, 'Daily mission categories');
};
export const fetchDailyTasks = (date) =>
  apiClient
    .get(date ? `/daily-missions?date=${date}` : '/daily-missions')
    .then((data) => expectArray(data?.tasks, 'Daily tasks'));
export const createDailyTask = (title, category) =>
  apiClient.post('/daily-missions', { title, category });
export const updateDailyTask = (id, title) => apiClient.patch(`/daily-missions/${id}`, { title });
export const deleteDailyTask = (id) => apiClient.delete(`/daily-missions/${id}`);
export const toggleDailyTask = (id) => apiClient.patch(`/daily-missions/${id}/toggle`);

// --- Deadlines ---------------------------------------------------------
export const fetchDeadlinesView = () => apiClient.get('/deadlines');
export const createDeadline = (payload) => apiClient.post('/deadlines', payload);
export const updateDeadline = (id, payload) => apiClient.patch(`/deadlines/${id}`, payload);
export const deleteDeadline = (id) => apiClient.delete(`/deadlines/${id}`);

// --- User ---------------------------------------------------------
export const fetchCurrentUser = () => apiClient.get('/user/me');
export const updateUserProfile = (payload) => apiClient.patch('/user/me', payload);
export const changeUserPassword = (payload) => apiClient.patch('/user/me/password', payload);
export const deleteUserAccount = () => apiClient.delete('/user/me');
