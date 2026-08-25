import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, 'cit_nexus.db');

let db = null;

export async function getDbConnection() {
  if (db) return db;
  
  db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });
  
  // Enable foreign keys
  await db.run('PRAGMA foreign_keys = ON;');
  
  return db;
}

export async function initDb() {
  const connection = await getDbConnection();
  
  console.log('Initializing SQLite database schema...');
  
  // 1. Researchers & Staff (DNI, CV, ORCID, retired flag)
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS researchers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      dni TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL, -- e.g., Principal, Adjunto, Asistente, Becario, Administrativo
      discipline TEXT NOT NULL,
      orcid TEXT,
      cv TEXT,
      is_retired INTEGER DEFAULT 0 -- 0 = Active, 1 = Retired/Jubilado
    );
  `);

  // 2. Lines of Research (Líneas de investigación)
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS lines_of_research (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      knowledge_area TEXT NOT NULL,
      current_director_id INTEGER,
      description TEXT,
      status TEXT CHECK(status IN ('active', 'discontinued', 'at_risk')) DEFAULT 'active',
      history_directors TEXT, -- JSON array of previous directors' names/years
      FOREIGN KEY (current_director_id) REFERENCES researchers (id) ON DELETE SET NULL
    );
  `);

  // 3. Projects
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      line_id INTEGER NOT NULL,
      code TEXT UNIQUE NOT NULL,
      summary TEXT,
      general_objective TEXT,
      specific_objectives TEXT, -- JSON array of specific objective objects: { id, text, progress }
      status TEXT CHECK(status IN ('formulation', 'execution', 'finished', 'suspended')) DEFAULT 'formulation',
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      funding_body TEXT,
      director_id INTEGER NOT NULL,
      FOREIGN KEY (line_id) REFERENCES lines_of_research (id) ON DELETE CASCADE,
      FOREIGN KEY (director_id) REFERENCES researchers (id) ON DELETE RESTRICT
    );
  `);

  // 4. Project Members & Dedication %
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS project_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      researcher_id INTEGER NOT NULL,
      role TEXT CHECK(role IN ('director', 'co_director', 'member', 'collaborator')) NOT NULL,
      dedication_percentage REAL NOT NULL CHECK(dedication_percentage >= 0 AND dedication_percentage <= 100),
      UNIQUE(project_id, researcher_id),
      FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
      FOREIGN KEY (researcher_id) REFERENCES researchers (id) ON DELETE CASCADE
    );
  `);

  // 5. Scholarships (Becarios)
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS scholarships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      researcher_id INTEGER UNIQUE NOT NULL,
      scholarship_type TEXT NOT NULL, -- e.g., Doctoral, Postdoctoral, Provincia-CONICET
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      assigned_director_id INTEGER,
      FOREIGN KEY (researcher_id) REFERENCES researchers (id) ON DELETE CASCADE,
      FOREIGN KEY (assigned_director_id) REFERENCES researchers (id) ON DELETE SET NULL
    );
  `);

  // 6. Progress Reports (Workflow Director - Becario)
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS progress_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      scholar_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      submission_date TEXT NOT NULL,
      status TEXT CHECK(status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
      feedback TEXT,
      FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
      FOREIGN KEY (scholar_id) REFERENCES researchers (id) ON DELETE CASCADE
    );
  `);

  // 7. Workplan Activities
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS workplan_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      activity_name TEXT NOT NULL,
      year INTEGER NOT NULL,
      dependencies TEXT, -- Comma-separated list of activity IDs
      methodology TEXT,
      progress_percentage REAL DEFAULT 0,
      milestones TEXT, -- JSON array of milestones: { name, targetDate, reached }
      expected_results TEXT,
      contingencies TEXT, -- JSON array of issues: { issue, solution, date }
      dissemination TEXT,
      FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
    );
  `);

  // 8. Budgets & Supply Chain (reactivos, capital vs corriente, formula-based campaigns)
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      category TEXT CHECK(category IN ('capital', 'current')) NOT NULL,
      rubro TEXT CHECK(rubro IN ('equipamiento', 'licencias', 'bibliografia', 'reactivos', 'viajes', 'difusion', 'servicios', 'otros')) NOT NULL,
      detail TEXT NOT NULL,
      amount REAL NOT NULL,
      year INTEGER NOT NULL,
      is_critical INTEGER DEFAULT 0, -- 1 if supply chain delays affect milestones
      delivery_lead_time_days INTEGER DEFAULT 0, -- Delivery days, e.g. 90 days for imported reagents
      status TEXT CHECK(status IN ('pending', 'ordered', 'received')) DEFAULT 'pending',
      order_date TEXT, -- YYYY-MM-DD
      FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
    );
  `);

  // 9. Publications
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS publications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      type TEXT NOT NULL, -- Artículo, Libro, Capítulo, Congreso, etc.
      doi TEXT,
      authors TEXT NOT NULL, -- JSON array of author objects: { name, role }
      project_ids TEXT, -- Comma-separated list of project IDs
      publication_date TEXT,
      is_public INTEGER DEFAULT 1 -- 1 for public, 0 for internal only
    );
  `);

  // 10. Tech Transfers
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS tech_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      project_id INTEGER,
      status TEXT CHECK(status IN ('research', 'evaluation', 'ready', 'transferred', 'licensed')) DEFAULT 'research',
      potential_beneficiary TEXT,
      responsible_id INTEGER,
      FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
      FOREIGN KEY (responsible_id) REFERENCES researchers (id) ON DELETE SET NULL
    );
  `);

  // 11. Agreements
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS agreements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      external_entity TEXT NOT NULL,
      type TEXT NOT NULL, -- Cooperación, Financiamiento, Servicio, Transferencia
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT CHECK(status IN ('active', 'expired', 'negotiating')) DEFAULT 'active',
      project_ids TEXT -- Comma-separated list of project IDs
    );
  `);

  // 12. Documents Repository
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doc_type TEXT NOT NULL, -- Informe, Plan de trabajo, Publicación, Contrato, Protocolo
      title TEXT NOT NULL,
      file_path TEXT NOT NULL,
      visibility TEXT CHECK(visibility IN ('public', 'restricted', 'internal')) DEFAULT 'internal',
      version INTEGER DEFAULT 1,
      project_id INTEGER,
      agreement_id INTEGER,
      upload_date TEXT,
      FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
      FOREIGN KEY (agreement_id) REFERENCES agreements (id) ON DELETE SET NULL
    );
  `);

  // 13. Diagnostics Log (SENASA / Ministry reports)
  await connection.exec(`
    CREATE TABLE IF NOT EXISTS diagnostics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      establishment_name TEXT NOT NULL,
      establishment_location TEXT NOT NULL, -- Departments of Formosa (Patiño, Pilcomayo, Formosa, Pirané, etc.)
      diagnostic_type TEXT NOT NULL, -- Brucelosis, Tuberculosis, Aftosa, Rabia
      result TEXT CHECK(result IN ('positivo', 'negativo', 'indeterminado')) NOT NULL,
      date TEXT NOT NULL,
      project_id INTEGER,
      FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL
    );
  `);

  // Seed data check
  const count = await connection.get('SELECT COUNT(*) as count FROM researchers');
  if (count.count === 0) {
    console.log('Seeding initial data...');
    
    // Seed Researchers (some retired to simulate continuity warnings)
    await connection.run(`
      INSERT INTO researchers (name, dni, category, discipline, orcid, cv, is_retired) VALUES
      ('Dr. Roberto Solari', '11.222.333', 'Principal (Jubilado)', 'Primatología y Ecología Animal', '0000-0001-1111-2222', 'CV_Solari_Roberto.pdf', 1),
      ('Dra. María Elena Gomez', '14.555.666', 'Principal (Jubilado)', 'Sanidad Animal y Microbiología', '0000-0002-3333-4444', 'CV_Gomez_Maria.pdf', 1),
      ('Dr. Diego Cruz', '28.111.222', 'Independiente', 'Sanidad Animal e Inmunología', '0000-0003-5555-6666', 'CV_Cruz_Diego.pdf', 0),
      ('Dr. Augusto Fabricio', '30.444.555', 'Adjunto', 'Nutrición Animal y Bromatología', '0000-0004-7777-8888', 'CV_Fabricio_Augusto.pdf', 0),
      ('Lic. Leonel Galban', '33.777.888', 'Asistente', 'Sanidad Vegetal y Fitopatología', '0000-0005-9999-0000', 'CV_Galban_Leonel.pdf', 0),
      ('Dra. Sofía Perez', '35.123.456', 'Adjunto', 'Controladores Biológicos y Entomología', '0000-0002-1234-5678', 'CV_Perez_Sofia.pdf', 0),
      ('MSc. Carlos Varela', '38.987.654', 'Becario Doctoral', 'Nutrición Animal', '0000-0001-9876-5432', 'CV_Varela_Carlos.pdf', 0),
      ('Lic. Ana Segovia', '40.111.333', 'Becario Doctoral', 'Sanidad Animal', '0000-0002-1111-3333', 'CV_Segovia_Ana.pdf', 0)
    `);

    // Seed Scholarships (Becarios)
    await connection.run(`
      INSERT INTO scholarships (researcher_id, scholarship_type, start_date, end_date, assigned_director_id) VALUES
      (7, 'Doctoral CONICET', '2023-04-01', '2028-03-31', 4), -- Carlos Varela directed by Augusto Fabricio
      (8, 'Doctoral Provincia-CONICET', '2024-06-01', '2029-05-31', 3) -- Ana Segovia directed by Diego Cruz
    `);

    // Seed Lines of Research
    await connection.run(`
      INSERT INTO lines_of_research (name, knowledge_area, current_director_id, description, status, history_directors) VALUES
      ('Sanidad Animal', 'Ciencias Veterinarias y Microbiológicas', 3, 'Diagnóstico y control de enfermedades infecciosas y endémicas en ganado del noreste argentino, con fuerte articulación con SENASA.', 'active', '[{"name": "Dra. María Elena Gomez", "years": "1995-2022"}]'),
      ('Sanidad Vegetal', 'Agronomía y Fitopatología', 5, 'Detección temprana de patógenos en cultivos subtropicales provinciales y métodos de manejo integrado de plagas.', 'active', '[]'),
      ('Nutrición Animal', 'Producción Animal y Bromatología', 4, 'Desarrollo de raciones con subproductos agroindustriales locales para el engorde y sostenibilidad del ganado bovino y caprino en Formosa.', 'active', '[]'),
      ('Primatología', 'Ecología y Zoología', NULL, 'Monitoreo de poblaciones de monos carayá (Alouatta caraya) y su rol como centinelas epidemiológicos de fiebre amarilla.', 'at_risk', '[{"name": "Dr. Roberto Solari", "years": "1984-2021"}]'),
      ('Controladores Biológicos', 'Entomología Aplicada', 6, 'Aislamiento de hongos y bacterias nativas para el control de hormigas podadoras e insectos vector en la agricultura familiar.', 'active', '[]')
    `);

    // Seed Projects
    // Project 1: Sanidad Animal (Diego Cruz director)
    // Project 2: Nutrición Animal (Augusto Fabricio director)
    await connection.run(`
      INSERT INTO projects (title, line_id, code, summary, general_objective, specific_objectives, status, start_date, end_date, funding_body, director_id) VALUES
      ('Monitoreo Epidemiológico de Brucelosis y Tuberculosis en Establecimientos del Departamento Patiño', 1, 'CIT-SAN-2024-01', 
       'Este proyecto aborda la prevalencia de zoonosis bacterianas en establecimientos ganaderos de pequeña y mediana escala, facilitando la toma de medidas sanitarias preventivas.',
       'Determinar la tasa de prevalencia y mapear la distribución espacial de brucelosis bovina en el centro de Formosa.',
       '[{"id":1,"text":"Muestreo serológico de 500 vientres en 20 establecimientos ganaderos","progress":100},{"id":2,"text":"Procesamiento de muestras mediante prueba de polarización de fluorescencia","progress":70},{"id":3,"text":"Elaboración del reporte epidemiológico final para SENASA Formosa","progress":10}]',
       'execution', '2024-01-01', '2025-12-31', 'Ministerio de Producción Formosa', 3),

      ('Formulación de Raciones Sostenibles Basadas en Bagazo de Cerveza y Harina de Algodón para Ganado Bovino', 3, 'CIT-NUT-2024-02', 
       'Investigación orientada a mitigar el déficit nutricional invernal mediante el uso de recursos industriales de descarte abundantes en la región.',
       'Diseñar, producir y ensayar raciones balanceadas de bajo costo que optimicen el índice de ganancia diaria de peso bovino.',
       '[{"id":1,"text":"Caracterización nutricional y bromatológica de subproductos industriales locales","progress":100},{"id":2,"text":"Ensayos de digestibilidad in vitro de las dietas formuladas","progress":100},{"id":3,"text":"Prueba de alimentación a corral de 30 novillos por 90 días","progress":20}]',
       'execution', '2024-03-01', '2026-02-28', 'CONICET - Proyectos Especiales', 4)
    `);

    // Seed Project Members & Dedication
    // Diego Cruz: 60% on Project 1
    // Ana Segovia: 80% on Project 1
    // Augusto Fabricio: 50% on Project 2
    // Carlos Varela: 90% on Project 2
    // Diego Cruz: 30% on Project 2 (Total: 90%)
    await connection.run(`
      INSERT INTO project_members (project_id, researcher_id, role, dedication_percentage) VALUES
      (1, 3, 'director', 60.0),
      (1, 8, 'member', 80.0),
      (2, 4, 'director', 50.0),
      (2, 7, 'member', 90.0),
      (2, 3, 'co_director', 30.0)
    `);

    // Seed Workplan Activities
    await connection.run(`
      INSERT INTO workplan_activities (project_id, activity_name, year, dependencies, methodology, progress_percentage, milestones, expected_results, contingencies, dissemination) VALUES
      (1, 'Campaña de Muestreo de Campo - Patiño', 2024, '', 'Extracción de sangre entera y registro de coordenadas GPS en establecimientos colaboradores.', 100, 
       '[{"name":"Inicio campaña","targetDate":"2024-03-15","reached":true},{"name":"Toma de 500 muestras","targetDate":"2024-09-30","reached":true}]',
       'Base de datos de muestras rotuladas y geolocalizadas.', '[]', 'Presentación en Jornadas Científicas de la UV.'),
      
      (1, 'Procesamiento en Laboratorio de Alta Complejidad', 2024, '1', 'Ensayos ELISA e inmunodiagnóstico de antígenos específicos.', 60, 
       '[{"name":"Puesta a punto de reactivos","targetDate":"2024-05-10","reached":true},{"name":"Procesamiento de muestras lote 1","targetDate":"2024-11-30","reached":false}]',
       'Resultados serológicos individuales clasificados por establecimiento.', 
       '[{"issue":"Falta de insumos importados por trabas aduaneras","solution":"Re-programación del cronograma y compra alternativa local con menor sensibilidad","date":"2024-08-10"}]', 
       'Publicación en Revista de Microbiología Veterinaria.'),
       
      (2, 'Ensayos In Vitro de Digestibilidad', 2024, '', 'Simulación estomacal mediante técnicas enzimáticas para estimar absorción de fibras.', 100,
       '[{"name":"Colección de subproductos","targetDate":"2024-04-10","reached":true},{"name":"Ensayos in-vitro finalizados","targetDate":"2024-09-15","reached":true}]',
       'Curva de digestibilidad ruminal de las raciones experimentales.', '[]', 'Congreso Argentino de Producción Animal (AAPA) 2024.')
    `);

    // Seed Budgets (with reagent delays and campaign calculations)
    // Formula for campaigns: researchers (2) * days of campaign (10) * daily legal rate ($15000) = $300,000
    await connection.run(`
      INSERT INTO budgets (project_id, category, rubro, detail, amount, year, is_critical, delivery_lead_time_days, status, order_date) VALUES
      (1, 'current', 'reactivos', 'Kit ELISA para diagnóstico de Brucelosis (Importación Directa)', 750000.00, 2024, 1, 90, 'pending', '2026-08-01'), -- Pending, critical, order date was recently. Delays will trigger supply chain AI warning!
      (1, 'current', 'viajes', 'Campaña veterinaria de muestreo (2 investigadores x 10 días x $15000 diario)', 300000.00, 2024, 0, 0, 'received', '2024-03-01'),
      (1, 'capital', 'equipamiento', 'Centrifuga de laboratorio refrigerada de mesada', 1800000.00, 2024, 0, 45, 'received', '2024-02-15'),
      (2, 'current', 'reactivos', 'Reactivos bromatológicos estándar (Compra Nacional)', 150000.00, 2024, 0, 10, 'received', '2024-03-10'),
      (2, 'capital', 'licencias', 'Licencia anual software de formulación de raciones FeedMix Pro', 45000.00, 2024, 0, 2, 'received', '2024-04-01')
    `);

    // Seed Publications (with DOI)
    await connection.run(`
      INSERT INTO publications (title, type, doi, authors, project_ids, publication_date, is_public) VALUES
      ('Prevalence of Brucella abortus in smallholder beef farms in Formosa Province, Argentina', 'Artículo', '10.1016/j.prevetmed.2024.105432', 
       '[{"name":"Dr. Diego Cruz","role":"Autor principal"},{"name":"Dra. María Elena Gomez","role":"Co-autor"},{"name":"Lic. Ana Segovia","role":"Colaborador"}]', 
       '1', '2024-05-15', 1),
      ('Uso estratégico del bagazo de cerveza para ganadería familiar en zonas subtropicales húmedas', 'Congreso', '', 
       '[{"name":"Dr. Augusto Fabricio","role":"Autor principal"},{"name":"MSc. Carlos Varela","role":"Co-autor"}]', 
       '2', '2024-08-10', 1)
    `);

    // Seed Tech Transfers
    await connection.run(`
      INSERT INTO tech_transfers (name, description, project_id, status, potential_beneficiary, responsible_id) VALUES
      ('Ración Concentrada Fibro-Proteica de Bajo Costo', 'Formulación nutricional empaquetada que utiliza residuos de la cervecería formoseña para engorde invernal rápido.', 2, 'ready', 'Asociación de Pequeños Productores Ganaderos del Colorado', 4),
      ('Servicio de Tipificación Molecular de Fitopatógenos del Banano', 'Método rápido de diagnóstico por PCR para hongos sigatoka en hojas de banano.', NULL, 'research', 'Cooperativa Bananera de Laguna Naineck', 5)
    `);

    // Seed Agreements
    await connection.run(`
      INSERT INTO agreements (title, external_entity, type, start_date, end_date, status, project_ids) VALUES
      ('Convenio de Asistencia Epidemiológica Zoonótica con SENASA', 'SENASA Argentina', 'Servicio', '2024-02-01', '2026-01-31', 'active', '1'),
      ('Convenio Marco de Articulación Productiva de Bagazos Regionales', 'Cervecería Artesanal Formosa SRL', 'Cooperación', '2024-03-01', '2025-02-28', 'expired', '2'),
      ('Acuerdo de Investigación en Controladores Biológicos con el Ministerio de Producción Formosa', 'Ministerio de la Producción y Ambiente de Formosa', 'Financiamiento', '2025-10-01', '2027-09-30', 'negotiating', '')
    `);

    // Seed Documents (Repository)
    await connection.run(`
      INSERT INTO documents (doc_type, title, file_path, visibility, version, project_id, agreement_id, upload_date) VALUES
      ('Plan de trabajo', 'Plan Operativo Proyecto Monitoreo Bovino v2', 'reports/plan_bovino_v2.pdf', 'internal', 2, 1, NULL, '2024-01-10'),
      ('Informe', 'Informe de Avance Semestral 2024 - Bromatología Raciones', 'reports/informe_raciones_semestral.pdf', 'restricted', 1, 2, NULL, '2024-07-20'),
      ('Contrato', 'Convenio SENASA Legalizado Firmado', 'agreements/convenio_senasa_firmado.pdf', 'restricted', 1, NULL, 1, '2024-02-05')
    `);

    // Seed Diagnostics Log (SENASA / Ministry data)
    // Lets insert 20 realistic diagnostic cases in Formosa departments
    await connection.run(`
      INSERT INTO diagnostics (establishment_name, establishment_location, diagnostic_type, result, date, project_id) VALUES
      ('Establecimiento La Aurora', 'Patiño', 'Brucelosis', 'positivo', '2024-03-20', 1),
      ('Establecimiento La Aurora', 'Patiño', 'Brucelosis', 'positivo', '2024-03-20', 1),
      ('Establecimiento La Aurora', 'Patiño', 'Tuberculosis', 'negativo', '2024-03-20', 1),
      ('Establecimiento El Ombú', 'Patiño', 'Brucelosis', 'negativo', '2024-04-12', 1),
      ('Establecimiento El Ombú', 'Patiño', 'Tuberculosis', 'positivo', '2024-04-12', 1),
      ('Establecimiento Las Lilas', 'Pirané', 'Brucelosis', 'negativo', '2024-05-02', 1),
      ('Establecimiento Las Lilas', 'Pirané', 'Brucelosis', 'negativo', '2024-05-02', 1),
      ('Establecimiento San Pedro', 'Patiño', 'Brucelosis', 'positivo', '2024-05-18', 1),
      ('Establecimiento San Pedro', 'Patiño', 'Brucelosis', 'negativo', '2024-05-18', 1),
      ('Establecimiento Don Joaquín', 'Pilcomayo', 'Tuberculosis', 'negativo', '2024-06-04', 1),
      ('Establecimiento Don Joaquín', 'Pilcomayo', 'Brucelosis', 'positivo', '2024-06-04', 1),
      ('Establecimiento La Frontera', 'Pilcomayo', 'Brucelosis', 'negativo', '2024-06-15', 1),
      ('Establecimiento El Palmar', 'Laishí', 'Brucelosis', 'negativo', '2024-07-02', 1),
      ('Establecimiento El Palmar', 'Laishí', 'Brucelosis', 'negativo', '2024-07-02', 1),
      ('Establecimiento Santa Fe', 'Patiño', 'Brucelosis', 'negativo', '2024-08-11', 1),
      ('Establecimiento Santa Fe', 'Patiño', 'Tuberculosis', 'negativo', '2024-08-11', 1),
      ('Establecimiento Los Pinos', 'Pirané', 'Brucelosis', 'positivo', '2024-08-20', 1),
      ('Establecimiento Los Pinos', 'Pirané', 'Brucelosis', 'positivo', '2024-08-20', 1),
      ('Establecimiento Los Chañares', 'Patiño', 'Brucelosis', 'negativo', '2024-09-02', 1),
      ('Establecimiento Los Chañares', 'Patiño', 'Tuberculosis', 'negativo', '2024-09-02', 1)
    `);

    // Seed Progress Reports
    await connection.run(`
      INSERT INTO progress_reports (project_id, scholar_id, title, content, submission_date, status, feedback) VALUES
      (1, 8, 'Informe Cuatrimestral: Campaña serológica Patiño', 'Se tomaron muestras en 5 de los 20 establecimientos previstos. Las muestras de La Aurora dieron positivos a Brucelosis.', '2024-06-15', 'approved', 'Excelente avance, mantener la trazabilidad de las coordenadas GPS.'),
      (2, 7, 'Informe Bromatológico preliminar v1', 'Hemos completado la digestibilidad de raciones en base a bagazo. Adjunto gráficos de digestibilidad in vitro.', '2026-08-10', 'pending', NULL)
    `);

    console.log('Seed data successfully loaded.');
  } else {
    console.log('Database already populated. Skipping seed data.');
  }
}
