// Intelligent AI Agents Module for CIT Nexus

/**
 * Agente de Matching Tecnológico
 * Computes semantic similarity (using keyword weight overlap) between agreements/demands and available transfers
 */
export function getTechnologyMatches(transfers, agreements) {
  const stopwords = new Set(['de', 'la', 'el', 'en', 'y', 'con', 'para', 'un', 'una', 'los', 'las', 'por', 'del', 'al', 'o', 'se', 'su']);
  
  const extractKeywords = (text) => {
    if (!text) return [];
    return text.toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
      .split(/\s+/)
      .filter(word => word.length > 3 && !stopwords.has(word));
  };

  const matches = [];

  for (const transfer of transfers) {
    const transferKeywords = new Set([
      ...extractKeywords(transfer.name),
      ...extractKeywords(transfer.description),
      ...(transfer.potential_beneficiary ? extractKeywords(transfer.potential_beneficiary) : [])
    ]);

    for (const agreement of agreements) {
      const agreementKeywords = extractKeywords(agreement.title + " " + agreement.external_entity + " " + agreement.type);
      
      let intersectionCount = 0;
      const matchedWords = [];
      
      for (const word of agreementKeywords) {
        if (transferKeywords.has(word)) {
          intersectionCount++;
          matchedWords.push(word);
        }
      }

      // Calculate simple Jaccard-like matching score
      const totalWords = transferKeywords.size + agreementKeywords.length - intersectionCount;
      const score = totalWords > 0 ? (intersectionCount / totalWords) * 100 : 0;

      // Even if score is low, if key entities align, raise score
      let boostedScore = score;
      if (transfer.potential_beneficiary && agreement.external_entity) {
        const entityOverlap = extractKeywords(transfer.potential_beneficiary).filter(w => 
          extractKeywords(agreement.external_entity).includes(w)
        );
        if (entityOverlap.length > 0) {
          boostedScore += 30; // Boost because organizations are related
        }
      }

      boostedScore = Math.min(Math.round(boostedScore), 100);

      // Return match details if there's any alignment
      if (boostedScore > 10) {
        matches.push({
          transferId: transfer.id,
          transferName: transfer.name,
          agreementId: agreement.id,
          agreementTitle: agreement.title,
          entity: agreement.external_entity,
          score: boostedScore,
          matchedWords: [...new Set(matchedWords)],
          recommendation: boostedScore > 50 
            ? `Emparejamiento de alta viabilidad: La entidad '${agreement.external_entity}' posee demandas alineadas directamente con '${transfer.name}'.`
            : `Emparejamiento moderado: Explorar articulación entre '${transfer.name}' y el convenio '${agreement.title}'.`
        });
      }
    }
  }

  // Sort by highest score first
  return matches.sort((a, b) => b.score - a.score);
}

/**
 * Agente Predictivo de Cronogramas y Logística
 * Evaluates whether delay in critical reagent delivery (e.g. 90 days) will delay project milestones.
 */
export function predictSupplyChainImpact(budgets, activities) {
  const alerts = [];

  for (const item of budgets) {
    if (item.is_critical && item.status === 'pending') {
      // Find project activities
      const projectActivities = activities.filter(a => a.project_id === item.project_id);
      
      // Assume critical items generally impact "Laboratorio" or "Procesamiento" type activities
      const dependentActivity = projectActivities.find(a => 
        a.activity_name.toLowerCase().includes('laboratorio') || 
        a.activity_name.toLowerCase().includes('procesamiento') ||
        a.activity_name.toLowerCase().includes('ensayo') ||
        a.activity_name.toLowerCase().includes('campaña')
      ) || projectActivities[0]; // default to first if none specific

      if (!dependentActivity) continue;

      // Parse order date (fallback to today if missing)
      const orderDate = item.order_date ? new Date(item.order_date) : new Date();
      const leadTimeDays = item.delivery_lead_time_days || 90;
      
      // Calculate expected delivery date
      const expectedDeliveryDate = new Date(orderDate.getTime() + leadTimeDays * 24 * 60 * 60 * 1000);
      
      // Calculate activity target date from milestones
      let milestonesList = [];
      try {
        milestonesList = typeof dependentActivity.milestones === 'string'
          ? JSON.parse(dependentActivity.milestones)
          : (dependentActivity.milestones || []);
      } catch (e) {
        milestonesList = [];
      }

      // Find first unreached milestone or first milestone
      const milestone = milestonesList.find(m => !m.reached) || milestonesList[0];
      if (!milestone) continue;

      const milestoneDate = new Date(milestone.targetDate);
      
      // Check if delivery date is past milestone date
      const delayMs = expectedDeliveryDate.getTime() - milestoneDate.getTime();
      const delayDays = Math.ceil(delayMs / (24 * 60 * 60 * 1000));

      if (delayDays > 0) {
        alerts.push({
          budgetId: item.id,
          reagentName: item.detail,
          projectId: item.project_id,
          activityName: dependentActivity.activity_name,
          milestoneName: milestone.name,
          orderDate: item.order_date,
          leadTime: leadTimeDays,
          expectedDelivery: expectedDeliveryDate.toISOString().split('T')[0],
          milestoneTarget: milestone.targetDate,
          delayDays: delayDays,
          severity: delayDays > 30 ? 'high' : 'medium',
          alertMessage: `ALERTA DE CADENA DE SUMINISTRO: Demora de ${delayDays} días en la entrega de '${item.detail}' comprometerá el hito '${milestone.name}' programado para el ${milestone.targetDate}.`,
          suggestedAction: `Reprogramar hito '${milestone.name}' a partir del ${expectedDeliveryDate.toISOString().split('T')[0]} o iniciar proceso de compra nacional alternativa.`
        });
      }
    }
  }

  return alerts;
}

/**
 * Agente Anti-solapamiento Científico
 * Analyzes textual overlap between a proposed project (title, summary, objectives)
 * and existing database projects to detect redundancy.
 */
export function checkScientificOverlap(newProject, existingProjects) {
  const stopwords = new Set(['de', 'la', 'el', 'en', 'y', 'con', 'para', 'un', 'una', 'los', 'las', 'por', 'del', 'al', 'o', 'se', 'su', 'este', 'esta', 'sobre', 'como', 'para', 'que', 'los', 'las', 'del', 'sus', 'uno', 'para']);

  const extractKeywords = (text) => {
    if (!text) return [];
    return text.toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "")
      .split(/\s+/)
      .filter(word => word.length > 4 && !stopwords.has(word));
  };

  const newKeywords = [
    ...extractKeywords(newProject.title),
    ...extractKeywords(newProject.summary),
    ...extractKeywords(newProject.general_objective)
  ];

  const results = [];

  for (const project of existingProjects) {
    const existingKeywords = [
      ...extractKeywords(project.title),
      ...extractKeywords(project.summary),
      ...extractKeywords(project.general_objective)
    ];

    const uniqueNew = new Set(newKeywords);
    const uniqueExisting = new Set(existingKeywords);

    // Compute intersection
    const commonKeywords = [];
    for (const kw of uniqueNew) {
      if (uniqueExisting.has(kw)) {
        commonKeywords.push(kw);
      }
    }

    const unionSize = new Set([...uniqueNew, ...uniqueExisting]).size;
    const similarityScore = unionSize > 0 ? (commonKeywords.length / unionSize) * 100 : 0;
    
    // Format response
    const overlapPercentage = Math.round(similarityScore * 100) / 100;
    
    if (overlapPercentage > 15 || commonKeywords.length >= 3) {
      results.push({
        projectId: project.id,
        projectCode: project.code,
        projectTitle: project.title,
        overlapPercentage: Math.min(Math.round(overlapPercentage * 3), 100), // scale score for visibility
        matchedKeywords: commonKeywords,
        status: project.status,
        warning: overlapPercentage > 30 
          ? `ALERTA ROJA: Fuerte coincidencia detectada con el proyecto '${project.code}'. Se sugiere unificar los alcances para optimizar financiamiento público.`
          : `ADVERTENCIA MODERADA: Posible coincidencia temática. Revisar objetivos específicos para asegurar complementariedad.`
      });
    }
  }

  // Sort by highest overlap first
  return results.sort((a, b) => b.overlapPercentage - a.overlapPercentage);
}
