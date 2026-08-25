import express from 'express';
import { getDbConnection } from '../db.js';

export const transfersRouter = express.Router();
export const agreementsRouter = express.Router();

// ----------------------------------------------------
// transfersRouter (mounted on /api/transfers)
// ----------------------------------------------------
transfersRouter.get('/', async (req, res) => {
  try {
    const db = await getDbConnection();
    const list = await db.all(`
      SELECT t.*, p.title as project_title, p.code as project_code, r.name as responsible_name
      FROM tech_transfers t
      LEFT JOIN projects p ON t.project_id = p.id
      LEFT JOIN researchers r ON t.responsible_id = r.id
    `);
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

transfersRouter.post('/', async (req, res) => {
  const { name, description, project_id, status, potential_beneficiary, responsible_id } = req.body;
  try {
    const db = await getDbConnection();
    const result = await db.run(`
      INSERT INTO tech_transfers (name, description, project_id, status, potential_beneficiary, responsible_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [name, description, project_id || null, status || 'research', potential_beneficiary, responsible_id || null]);
    res.status(201).json({ id: result.lastID, name });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// agreementsRouter (mounted on /api/agreements)
// ----------------------------------------------------
agreementsRouter.get('/', async (req, res) => {
  try {
    const db = await getDbConnection();
    const list = await db.all('SELECT * FROM agreements');
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

agreementsRouter.post('/', async (req, res) => {
  const { title, external_entity, type, start_date, end_date, status, project_ids } = req.body;
  try {
    const db = await getDbConnection();
    const result = await db.run(`
      INSERT INTO agreements (title, external_entity, type, start_date, end_date, status, project_ids)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [title, external_entity, type, start_date, end_date, status || 'active', project_ids || '']);
    res.status(201).json({ id: result.lastID, title });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
