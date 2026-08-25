import express from 'express';
import { getDbConnection } from '../db.js';

export const diagnosticsRouter = express.Router();
export const reportsRouter = express.Router();

// ----------------------------------------------------
// diagnosticsRouter (mounted on /api/diagnostics)
// ----------------------------------------------------
diagnosticsRouter.get('/', async (req, res) => {
  try {
    const db = await getDbConnection();
    const list = await db.all('SELECT * FROM diagnostics ORDER BY date DESC');
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

diagnosticsRouter.post('/', async (req, res) => {
  const { establishment_name, establishment_location, diagnostic_type, result, date, project_id } = req.body;
  try {
    const db = await getDbConnection();
    const resRun = await db.run(`
      INSERT INTO diagnostics (establishment_name, establishment_location, diagnostic_type, result, date, project_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [establishment_name, establishment_location, diagnostic_type, result, date, project_id || null]);
    res.status(201).json({ id: resRun.lastID, establishment_name, result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// reportsRouter (mounted on /api/reports)
// ----------------------------------------------------
reportsRouter.get('/diagnostics-summary', async (req, res) => {
  const { year, type, location } = req.query;
  try {
    const db = await getDbConnection();
    let query = `
      SELECT STRFTIME('%Y', date) as year_val, STRFTIME('%m', date) as month_val, diagnostic_type, result, COUNT(*) as count
      FROM diagnostics
      WHERE 1=1
    `;
    const params = [];
    if (year) {
      query += ` AND STRFTIME('%Y', date) = ? `;
      params.push(year);
    }
    if (type) {
      query += ` AND diagnostic_type = ? `;
      params.push(type);
    }
    if (location) {
      query += ` AND establishment_location = ? `;
      params.push(location);
    }
    
    query += ` GROUP BY year_val, month_val, diagnostic_type, result ORDER BY year_val DESC, month_val DESC`;
    
    const results = await db.all(query, params);
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

reportsRouter.get('/establishment-status', async (req, res) => {
  try {
    const db = await getDbConnection();
    const results = await db.all(`
      SELECT establishment_name, establishment_location,
             COUNT(*) as total_diagnostics,
             SUM(CASE WHEN result = 'positivo' THEN 1 ELSE 0 END) as positive_count,
             SUM(CASE WHEN result = 'negativo' THEN 1 ELSE 0 END) as negative_count
      FROM diagnostics
      GROUP BY establishment_name, establishment_location
    `);
    
    const classified = results.map(row => ({
      ...row,
      status: row.positive_count > 0 ? 'Bajo Vigilancia / Brote Activo' : 'Libre de Enfermedades (Saneado)',
      riskLevel: row.positive_count > 1 ? 'Alto' : (row.positive_count === 1 ? 'Medio' : 'Nulo')
    }));
    
    res.json(classified);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

reportsRouter.get('/active-scholars', async (req, res) => {
  try {
    const db = await getDbConnection();
    const scholars = await db.all(`
      SELECT r.name as scholar_name, s.scholarship_type, s.start_date, s.end_date,
             dir.name as director_name, l.name as research_line_name
      FROM scholarships s
      JOIN researchers r ON s.researcher_id = r.id
      JOIN researchers dir ON s.assigned_director_id = dir.id
      LEFT JOIN project_members pm ON r.id = pm.researcher_id
      LEFT JOIN projects p ON pm.project_id = p.id
      LEFT JOIN lines_of_research l ON p.line_id = l.id
      GROUP BY r.id
    `);
    res.json(scholars);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
