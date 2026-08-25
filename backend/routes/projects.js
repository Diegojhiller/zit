import express from 'express';
import { getDbConnection } from '../db.js';

const router = express.Router();
export const activitiesRouter = express.Router();
export const projectMembersRouter = express.Router();

// ----------------------------------------------------
// projectsRouter (default export, mounted on /api/projects)
// ----------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const db = await getDbConnection();
    const projects = await db.all(`
      SELECT p.*, l.name as line_name, r.name as director_name 
      FROM projects p
      JOIN lines_of_research l ON p.line_id = l.id
      JOIN researchers r ON p.director_id = r.id
    `);
    
    const formatted = projects.map(proj => {
      try {
        proj.specific_objectives = JSON.parse(proj.specific_objectives || '[]');
      } catch (e) {
        proj.specific_objectives = [];
      }
      return proj;
    });
    
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  const { title, line_id, code, summary, general_objective, specific_objectives, status, start_date, end_date, funding_body, director_id } = req.body;
  try {
    const db = await getDbConnection();
    
    const existing = await db.get('SELECT id FROM projects WHERE code = ?', [code]);
    if (existing) {
      return res.status(400).json({ error: `El código de proyecto '${code}' ya se encuentra registrado.` });
    }

    const objJson = JSON.stringify(specific_objectives || []);
    const result = await db.run(`
      INSERT INTO projects (title, line_id, code, summary, general_objective, specific_objectives, status, start_date, end_date, funding_body, director_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [title, line_id, code, summary, general_objective, objJson, status || 'formulation', start_date, end_date, funding_body, director_id]);
    
    // Automatically add director to the project members table with 10% default dedication
    await db.run(`
      INSERT OR IGNORE INTO project_members (project_id, researcher_id, role, dedication_percentage)
      VALUES (?, ?, 'director', 10.0)
    `, [result.lastID, director_id]);

    res.status(201).json({ id: result.lastID, code, title });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { title, line_id, code, summary, general_objective, specific_objectives, status, start_date, end_date, funding_body, director_id } = req.body;
  try {
    const db = await getDbConnection();
    const objJson = JSON.stringify(specific_objectives || []);
    
    await db.run(`
      UPDATE projects 
      SET title = ?, line_id = ?, code = ?, summary = ?, general_objective = ?, specific_objectives = ?, status = ?, start_date = ?, end_date = ?, funding_body = ?, director_id = ?
      WHERE id = ?
    `, [title, line_id, code, summary, general_objective, objJson, status, start_date, end_date, funding_body, director_id, id]);
    
    res.json({ message: 'Project updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const db = await getDbConnection();
    await db.run('DELETE FROM projects WHERE id = ?', [id]);
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// projectMembersRouter (mounted on /api/project-members)
// ----------------------------------------------------
projectMembersRouter.get('/project/:projectId', async (req, res) => {
  const { projectId } = req.params;
  try {
    const db = await getDbConnection();
    const members = await db.all(`
      SELECT pm.*, r.name, r.dni, r.category, r.discipline 
      FROM project_members pm
      JOIN researchers r ON pm.researcher_id = r.id
      WHERE pm.project_id = ?
    `, [projectId]);
    res.json(members);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

projectMembersRouter.post('/', async (req, res) => {
  const { project_id, researcher_id, role, dedication_percentage } = req.body;
  try {
    const db = await getDbConnection();
    
    const activeMemberships = await db.all(`
      SELECT pm.dedication_percentage, p.title, p.code
      FROM project_members pm
      JOIN projects p ON pm.project_id = p.id
      WHERE pm.researcher_id = ? AND p.status IN ('execution', 'formulation') AND p.id != ?
    `, [researcher_id, project_id]);

    const accumulatedDedication = activeMemberships.reduce((sum, item) => sum + item.dedication_percentage, 0);
    const totalProposed = accumulatedDedication + parseFloat(dedication_percentage);

    if (totalProposed > 100.0) {
      const activeList = activeMemberships.map(m => `'${m.code}' (${m.dedication_percentage}%)`).join(', ');
      return res.status(400).json({ 
        error: `Validación fallida: La dedicación total acumulada superaría el 100%. El investigador ya posee una dedicación de ${accumulatedDedication}% en los proyectos activos: ${activeList || 'ninguno'}. Dedicación propuesta: ${dedication_percentage}%. Total resultante: ${totalProposed}%.`
      });
    }

    await db.run(`
      INSERT OR REPLACE INTO project_members (project_id, researcher_id, role, dedication_percentage)
      VALUES (?, ?, ?, ?)
    `, [project_id, researcher_id, role, dedication_percentage]);

    res.status(200).json({ message: 'Integración y dedicación del investigador registradas correctamente.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

projectMembersRouter.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const db = await getDbConnection();
    await db.run('DELETE FROM project_members WHERE id = ?', [id]);
    res.json({ message: 'Member removed from project' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// activitiesRouter (mounted on /api/activities)
// ----------------------------------------------------
activitiesRouter.get('/project/:projectId', async (req, res) => {
  const { projectId } = req.params;
  try {
    const db = await getDbConnection();
    const list = await db.all('SELECT * FROM workplan_activities WHERE project_id = ?', [projectId]);
    const formatted = list.map(item => {
      try {
        item.milestones = JSON.parse(item.milestones || '[]');
      } catch (e) {
        item.milestones = [];
      }
      try {
        item.contingencies = JSON.parse(item.contingencies || '[]');
      } catch (e) {
        item.contingencies = [];
      }
      return item;
    });
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

activitiesRouter.post('/', async (req, res) => {
  const { project_id, activity_name, year, dependencies, methodology, progress_percentage, milestones, expected_results, contingencies, dissemination } = req.body;
  try {
    const db = await getDbConnection();
    const milestoneJson = JSON.stringify(milestones || []);
    const contJson = JSON.stringify(contingencies || []);
    
    const result = await db.run(`
      INSERT INTO workplan_activities (project_id, activity_name, year, dependencies, methodology, progress_percentage, milestones, expected_results, contingencies, dissemination)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [project_id, activity_name, year, dependencies || '', methodology, progress_percentage || 0, milestoneJson, expected_results, contJson, dissemination]);
    
    res.status(201).json({ id: result.lastID, activity_name });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

activitiesRouter.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { activity_name, year, dependencies, methodology, progress_percentage, milestones, expected_results, contingencies, dissemination } = req.body;
  try {
    const db = await getDbConnection();
    const milestoneJson = JSON.stringify(milestones || []);
    const contJson = JSON.stringify(contingencies || []);
    
    await db.run(`
      UPDATE workplan_activities 
      SET activity_name = ?, year = ?, dependencies = ?, methodology = ?, progress_percentage = ?, milestones = ?, expected_results = ?, contingencies = ?, dissemination = ?
      WHERE id = ?
    `, [activity_name, year, dependencies || '', methodology, progress_percentage, milestoneJson, expected_results, contJson, dissemination, id]);
    
    res.json({ message: 'Workplan activity updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
