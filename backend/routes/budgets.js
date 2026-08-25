import express from 'express';
import { getDbConnection } from '../db.js';

const router = express.Router();

// GET budgets by project
router.get('/project/:projectId', async (req, res) => {
  const { projectId } = req.params;
  try {
    const db = await getDbConnection();
    const budgets = await db.all('SELECT * FROM budgets WHERE project_id = ?', [projectId]);
    res.json(budgets);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST new budget item
router.post('/', async (req, res) => {
  const { project_id, category, rubro, detail, amount, year, is_critical, delivery_lead_time_days, status, order_date } = req.body;
  try {
    const db = await getDbConnection();
    const result = await db.run(`
      INSERT INTO budgets (project_id, category, rubro, detail, amount, year, is_critical, delivery_lead_time_days, status, order_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [project_id, category, rubro, detail, amount, year, is_critical ? 1 : 0, delivery_lead_time_days || 0, status || 'pending', order_date || null]);
    
    res.status(201).json({ id: result.lastID, rubro, amount });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST calculate campaign viaticum
router.post('/calculate-campaign', (req, res) => {
  const { researchersCount, campaignDays, dailyRate } = req.body;
  const rate = dailyRate || 15000;
  const count = researchersCount || 1;
  const days = campaignDays || 1;
  
  const total = count * days * rate;
  res.json({
    researchersCount: count,
    campaignDays: days,
    dailyRate: rate,
    totalAmount: total,
    formula: `${count} investigadores × ${days} días de campo × $${rate} viático diario`
  });
});

// PUT update budget item
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { category, rubro, detail, amount, year, is_critical, delivery_lead_time_days, status, order_date } = req.body;
  try {
    const db = await getDbConnection();
    await db.run(`
      UPDATE budgets 
      SET category = ?, rubro = ?, detail = ?, amount = ?, year = ?, is_critical = ?, delivery_lead_time_days = ?, status = ?, order_date = ?
      WHERE id = ?
    `, [category, rubro, detail, amount, year, is_critical ? 1 : 0, delivery_lead_time_days || 0, status, order_date || null, id]);
    res.json({ message: 'Budget item updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE budget item
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const db = await getDbConnection();
    await db.run('DELETE FROM budgets WHERE id = ?', [id]);
    res.json({ message: 'Budget item deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
