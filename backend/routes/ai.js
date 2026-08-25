import express from 'express';
import { getDbConnection } from '../db.js';
import { getTechnologyMatches, predictSupplyChainImpact, checkScientificOverlap } from '../ai.js';

const router = express.Router();

// GET technology match suggestions
router.get('/matching', async (req, res) => {
  try {
    const db = await getDbConnection();
    const transfers = await db.all('SELECT * FROM tech_transfers');
    const agreements = await db.all('SELECT * FROM agreements');
    
    const matches = getTechnologyMatches(transfers, agreements);
    res.json(matches);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET supply chain logistics alerts
router.get('/supply-chain', async (req, res) => {
  try {
    const db = await getDbConnection();
    const budgets = await db.all('SELECT * FROM budgets');
    const activities = await db.all('SELECT * FROM workplan_activities');
    
    const alerts = predictSupplyChainImpact(budgets, activities);
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST check scientific overlap for new proposal
router.post('/anti-overlap', async (req, res) => {
  const { title, summary, general_objective } = req.body;
  if (!title || !summary) {
    return res.status(400).json({ error: 'Title and Summary are required for overlap checking.' });
  }
  
  try {
    const db = await getDbConnection();
    const existing = await db.all('SELECT * FROM projects');
    
    const results = checkScientificOverlap({ title, summary, general_objective }, existing);
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
