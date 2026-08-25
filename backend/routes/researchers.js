import express from 'express';
import { getDbConnection } from '../db.js';

export const researchersRouter = express.Router();
export const scholarshipsRouter = express.Router();
export const progressReportsRouter = express.Router();

// ----------------------------------------------------
// researchersRouter (mounted on /api/researchers)
// ----------------------------------------------------
researchersRouter.get('/', async (req, res) => {
  try {
    const db = await getDbConnection();
    const list = await db.all(`
      SELECT r.*, s.scholarship_type, s.start_date as scholarship_start, s.end_date as scholarship_end, s.assigned_director_id, dir.name as scholarship_director_name
      FROM researchers r
      LEFT JOIN scholarships s ON r.id = s.researcher_id
      LEFT JOIN researchers dir ON s.assigned_director_id = dir.id
    `);
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

researchersRouter.post('/', async (req, res) => {
  const { name, dni, category, discipline, orcid, cv, is_retired } = req.body;
  try {
    const db = await getDbConnection();
    const result = await db.run(`
      INSERT INTO researchers (name, dni, category, discipline, orcid, cv, is_retired)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [name, dni, category, discipline, orcid || null, cv || null, is_retired ? 1 : 0]);
    res.status(201).json({ id: result.lastID, name, dni });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

researchersRouter.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { name, dni, category, discipline, orcid, cv, is_retired } = req.body;
  try {
    const db = await getDbConnection();
    await db.run(`
      UPDATE researchers 
      SET name = ?, dni = ?, category = ?, discipline = ?, orcid = ?, cv = ?, is_retired = ?
      WHERE id = ?
    `, [name, dni, category, discipline, orcid || null, cv || null, is_retired ? 1 : 0, id]);
    res.json({ message: 'Researcher details updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

researchersRouter.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const db = await getDbConnection();
    await db.run('DELETE FROM researchers WHERE id = ?', [id]);
    res.json({ message: 'Researcher deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// scholarshipsRouter (mounted on /api/scholarships)
// ----------------------------------------------------
scholarshipsRouter.post('/', async (req, res) => {
  const { researcher_id, scholarship_type, start_date, end_date, assigned_director_id } = req.body;
  try {
    const db = await getDbConnection();
    await db.run(`
      INSERT OR REPLACE INTO scholarships (researcher_id, scholarship_type, start_date, end_date, assigned_director_id)
      VALUES (?, ?, ?, ?, ?)
    `, [researcher_id, scholarship_type, start_date, end_date, assigned_director_id || null]);
    res.status(201).json({ message: 'Scholarship data registered successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// progressReportsRouter (mounted on /api/progress-reports)
// ----------------------------------------------------
progressReportsRouter.get('/', async (req, res) => {
  try {
    const db = await getDbConnection();
    const reports = await db.all(`
      SELECT pr.*, p.title as project_title, p.code as project_code, r.name as scholar_name, dir.name as director_name
      FROM progress_reports pr
      JOIN projects p ON pr.project_id = p.id
      JOIN researchers r ON pr.scholar_id = r.id
      LEFT JOIN scholarships s ON r.id = s.researcher_id
      LEFT JOIN researchers dir ON s.assigned_director_id = dir.id
    `);
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

progressReportsRouter.post('/', async (req, res) => {
  const { project_id, scholar_id, title, content } = req.body;
  try {
    const db = await getDbConnection();
    const submission_date = new Date().toISOString().split('T')[0];
    
    const result = await db.run(`
      INSERT INTO progress_reports (project_id, scholar_id, title, content, submission_date, status)
      VALUES (?, ?, ?, ?, ?, 'pending')
    `, [project_id, scholar_id, title, content, submission_date]);
    
    res.status(201).json({ id: result.lastID, status: 'pending' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

progressReportsRouter.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { status, feedback } = req.body;
  try {
    const db = await getDbConnection();
    await db.run(`
      UPDATE progress_reports
      SET status = ?, feedback = ?
      WHERE id = ?
    `, [status, feedback, id]);
    res.json({ message: 'Report status updated by director.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
