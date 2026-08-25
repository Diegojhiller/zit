import express from 'express';
import { getDbConnection } from '../db.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const db = await getDbConnection();
    const lines = await db.all(`
      SELECT l.*, r.name as current_director_name 
      FROM lines_of_research l
      LEFT JOIN researchers r ON l.current_director_id = r.id
    `);
    
    // Fetch all projects to map associated ones
    const projects = await db.all('SELECT id, title, code, line_id, status FROM projects');
    
    const formatted = lines.map(line => {
      try {
        line.history_directors = JSON.parse(line.history_directors || '[]');
      } catch (e) {
        line.history_directors = [];
      }
      
      // Map associated projects
      line.associated_projects = projects.filter(p => p.line_id === line.id).map(p => ({
        id: p.id,
        title: p.title,
        code: p.code,
        status: p.status
      }));
      
      return line;
    });
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  const { name, knowledge_area, current_director_id, description, status, history_directors } = req.body;
  try {
    const db = await getDbConnection();
    const historyString = JSON.stringify(history_directors || []);
    const result = await db.run(`
      INSERT INTO lines_of_research (name, knowledge_area, current_director_id, description, status, history_directors)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [name, knowledge_area, current_director_id || null, description, status || 'active', historyString]);
    
    res.status(201).json({ id: result.lastID, name, status });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { name, knowledge_area, current_director_id, description, status, history_directors } = req.body;
  try {
    const db = await getDbConnection();
    const historyString = JSON.stringify(history_directors || []);
    await db.run(`
      UPDATE lines_of_research 
      SET name = ?, knowledge_area = ?, current_director_id = ?, description = ?, status = ?, history_directors = ?
      WHERE id = ?
    `, [name, knowledge_area, current_director_id || null, description, status, historyString, id]);
    res.json({ message: 'Line of research updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const db = await getDbConnection();
    await db.run('DELETE FROM lines_of_research WHERE id = ?', [id]);
    res.json({ message: 'Line of research deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
