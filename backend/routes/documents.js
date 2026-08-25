import express from 'express';
import { getDbConnection } from '../db.js';

const router = express.Router();

// GET all documents
router.get('/', async (req, res) => {
  try {
    const db = await getDbConnection();
    const list = await db.all(`
      SELECT d.*, p.title as project_title, p.code as project_code, a.title as agreement_title
      FROM documents d
      LEFT JOIN projects p ON d.project_id = p.id
      LEFT JOIN agreements a ON d.agreement_id = a.id
    `);
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST archive document
router.post('/', async (req, res) => {
  const { doc_type, title, file_path, visibility, version, project_id, agreement_id } = req.body;
  try {
    const db = await getDbConnection();
    const upload_date = new Date().toISOString().split('T')[0];
    const result = await db.run(`
      INSERT INTO documents (doc_type, title, file_path, visibility, version, project_id, agreement_id, upload_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [doc_type, title, file_path, visibility || 'internal', version || 1, project_id || null, agreement_id || null, upload_date]);
    res.status(201).json({ id: result.lastID, title });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
