import { jsPDF } from 'jspdf';
import { AnalysisResult, BusinessProfile } from '../types/business';
import { formatINR, formatPercent } from './formatters';

export function downloadBusinessReportPDF(
  profile: BusinessProfile,
  analysis: AnalysisResult
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 20;

  const NAVY: [number, number, number] = [16, 27, 51];
  const TEAL: [number, number, number] = [20, 184, 166];
  const SLATE: [number, number, number] = [100, 116, 139];
  const DARK_TEXT: [number, number, number] = [23, 32, 51];
  const LIGHT_BG: [number, number, number] = [245, 247, 250];

  const reportDateLabel = new Date(analysis.generatedAt).toLocaleString('en-IN');
  const researchDateLabel = profile.discoveredResearch?.researchedAt
    ? new Date(profile.discoveredResearch.researchedAt).toLocaleString('en-IN')
    : 'Not yet run';

  const addFooter = () => {
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(...SLATE);
      doc.text(
        `LocalBiz AI — Consulting Report | ${profile.businessName || 'Business Profile'}`,
        margin,
        pageHeight - 10
      );
      doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 10, {
        align: 'right',
      });
    }
  };

  const checkPageBreak = (neededHeight = 20) => {
    if (y + neededHeight > pageHeight - 20) {
      doc.addPage();
      y = 20;
    }
  };

  const addSectionHeading = (num: string, title: string) => {
    checkPageBreak(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...NAVY);
    doc.text(`${num}. ${title}`, margin, y);
    y += 2.5;
    doc.setDrawColor(...TEAL);
    doc.setLineWidth(0.6);
    doc.line(margin, y, margin + 28, y);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin + 28, y, pageWidth - margin, y);
    y += 6.5;
  };

  const addWrappedParagraph = (text: string, fontSize = 9.3, color = DARK_TEXT, indent = 0) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, contentWidth - indent);
    const lineHeight = fontSize * 0.44;
    checkPageBreak(lines.length * lineHeight + 3);
    doc.text(lines, margin + indent, y);
    y += lines.length * lineHeight + 2.2;
  };

  const addKeyValueRow = (label: string, value: string) => {
    checkPageBreak(8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(...SLATE);
    doc.text(label, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...DARK_TEXT);
    const valLines = doc.splitTextToSize(value, contentWidth - 58);
    doc.text(valLines, margin + 58, y);
    y += Math.max(5.8, valLines.length * 4.4 + 1.4);
  };

  // --- COVER PAGE ---
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 86, 'F');
  doc.setFillColor(...TEAL);
  doc.roundedRect(margin, 18, 10, 10, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('LocalBiz AI', margin + 14, 25);

  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'COMMERCIAL BUSINESS INTELLIGENCE & LOCAL MARKET CONSULTING REPORT',
    margin,
    39
  );

  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  const titleLines = doc.splitTextToSize(
    profile.businessName || 'Business Diagnostic Report',
    contentWidth
  );
  doc.text(titleLines, margin, 53);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${profile.category}${profile.industry ? ` — ${profile.industry}` : ''} | ${profile.location || 'Location Unspecified'}`,
    margin,
    70
  );
  doc.setFontSize(8.2);
  doc.text(
    `Report Generated: ${reportDateLabel}  |  Competitor Research: ${researchDateLabel}`,
    margin,
    78
  );

  y = 98;
  doc.setFillColor(...LIGHT_BG);
  doc.roundedRect(margin, y, contentWidth, 32, 2, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...SLATE);
  doc.text('BUSINESS HEALTH SCORE', margin + 6, y + 8);
  doc.text('MONTHLY REVENUE', margin + 65, y + 8);
  doc.text('EST. OPERATING SURPLUS', margin + 122, y + 8);

  doc.setFontSize(16);
  doc.setTextColor(...NAVY);
  doc.text(`${analysis.healthScore.overallScore}/100`, margin + 6, y + 18.5);
  doc.text(formatINR(analysis.financials.monthlyRevenue, 'Not entered'), margin + 65, y + 18.5);
  doc.text(
    formatINR(analysis.financials.grossOperatingSurplus, 'Insufficient data'),
    margin + 122,
    y + 18.5
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...TEAL);
  doc.text(
    `${analysis.healthScore.bandLabel} (${analysis.healthScore.dataCompletenessPct}% completeness)`,
    margin + 6,
    y + 26.5
  );
  doc.setTextColor(...SLATE);
  doc.text(
    `Target: ${formatINR(analysis.financials.monthlyRevenueTarget, 'Pending')}`,
    margin + 65,
    y + 26.5
  );
  doc.text(
    `Margin: ${formatPercent(analysis.financials.operatingMarginPct, 1, 'N/A')}`,
    margin + 122,
    y + 26.5
  );

  y = 142;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text('Report Structure (17 Consulting Sections)', margin, y);
  y += 6.5;

  const toc = [
    '1. Executive Summary',
    '2. Business Profile',
    '3. Overall Diagnosis & Challenged Assumptions',
    '4. Business Health Score (5 Pillars)',
    '5. Financial Analysis & Break-Even',
    '6. Competitor Discovery Methodology',
    '7. Competitor Comparison Matrix',
    '8. Competitor Strengths, Weaknesses & Review Themes',
    '9. Market Opportunities & Gap Matrix',
    '10. SWOT Analysis & TOWS Strategy',
    '11. Top 5 Strategic Recommendations',
    '12. Growth Simulation Scenarios',
    '13. 30-Day Action Plan',
    '14. 60-Day Action Plan',
    '15. 90-Day Action Plan',
    '16. KPIs & Performance Tracking',
    '17. Research Sources, Provenance Ledger & Limitations',
  ];

  toc.forEach((item, idx) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...DARK_TEXT);
    const colX = idx < 9 ? margin + 2 : margin + 94;
    const rowY = y + (idx % 9) * 6.2;
    doc.text(item, colX, rowY);
  });

  y += 64;
  addWrappedParagraph(
    'Methodology & Epistemic Notice: Generated by LocalBiz AI combining deterministic financial formulas, verified public Google Maps metadata, and AI-assisted strategic synthesis. Private competitor revenues and profits are never fabricated.',
    8.2,
    SLATE
  );

  // --- CONTENT PAGES ---
  doc.addPage();
  y = 20;

  // 1. Executive Summary
  addSectionHeading('1', 'Executive Summary');
  analysis.executive.narrative.forEach((p) => addWrappedParagraph(p));
  addKeyValueRow('Main Challenge', analysis.executive.mainChallenge);
  addKeyValueRow('Biggest Opportunity', analysis.executive.biggestOpportunity);
  addWrappedParagraph(
    `Top 3 Priorities: ${analysis.executive.topThreePriorities.map((t, i) => `${i + 1}) ${t}`).join('  ')}`,
    9,
    NAVY
  );
  y += 2;

  // 2. Business Profile
  addSectionHeading('2', 'Business Profile');
  addKeyValueRow('Business Name', `${profile.businessName}${profile.isDemo ? ' (Fictional Demo)' : ''}`);
  addKeyValueRow('Category & Offering', `${profile.category} — ${profile.industry || 'General'}`);
  addKeyValueRow('Location & Model', `${profile.location || 'Unspecified'} · ${profile.businessType}`);
  addKeyValueRow(
    'Scale & Team',
    `${profile.yearsInOperation ?? 'N/A'} yrs operating · ${profile.employees ?? 'N/A'} staff · Target: ${profile.targetAgeGroup} (${profile.targetCustomerCategory})`
  );
  addKeyValueRow(
    'Marketing Channels',
    `${profile.marketingChannels.join(', ') || 'None'} · Social Presence: ${profile.socialMediaPresence}`
  );
  y += 2;

  // 3. Overall Diagnosis & Challenged Assumptions
  addSectionHeading('3', 'Overall Diagnosis & Challenged Assumptions');
  addWrappedParagraph(analysis.consultantDiagnosis.whatIsHappening);
  analysis.consultantDiagnosis.unnoticedProblems.forEach((prob) => {
    addWrappedParagraph(
      `• [${prob.severity}] ${prob.title}: ${prob.explanation} Evidence: ${prob.evidence}`,
      8.8,
      DARK_TEXT,
      2
    );
  });
  analysis.consultantDiagnosis.challengedAssumptions.forEach((ch) => {
    addWrappedParagraph(
      `• Challenged Assumption ("${ch.ownerAssumption}"): ${ch.consultantChallenge} Recommended Path: ${ch.recommendedPath}`,
      8.8,
      NAVY,
      2
    );
  });
  y += 2;

  // 4. Business Health Score
  addSectionHeading('4', 'Business Health Score (5 Pillars)');
  addWrappedParagraph(
    `Overall Score: ${analysis.healthScore.overallScore}/100 (${analysis.healthScore.bandLabel}) | Completeness: ${analysis.healthScore.dataCompletenessPct}% | Strongest: ${analysis.healthScore.strongestArea} | Weakest: ${analysis.healthScore.weakestArea}`
  );
  analysis.healthScore.components.forEach((comp) => {
    const scoreText =
      comp.score !== null ? `${comp.score}/${comp.maxScore} (${comp.status})` : 'Insufficient data';
    addWrappedParagraph(
      `• ${comp.label} (${comp.weightPct}%): ${scoreText} — ${comp.explanation} [Basis: ${comp.evidenceUsed}]`,
      8.8,
      DARK_TEXT,
      2
    );
  });
  y += 2;

  // 5. Financial Analysis & Break-Even
  addSectionHeading('5', 'Financial Analysis & Break-Even');
  addKeyValueRow('Monthly Revenue', formatINR(analysis.financials.monthlyRevenue, 'Not entered'));
  addKeyValueRow('Operating Expenses', formatINR(analysis.financials.monthlyOperatingExpenses, 'Insufficient data'));
  addKeyValueRow(
    'Est. Operating Surplus',
    `${formatINR(analysis.financials.grossOperatingSurplus, 'Insufficient data')} (Margin: ${formatPercent(analysis.financials.operatingMarginPct, 1, 'N/A')})`
  );
  addKeyValueRow(
    'Occupancy & Staff Ratios',
    `Rent: ${formatPercent(analysis.financials.rentToRevenuePct, 1, 'N/A')} | Payroll: ${formatPercent(analysis.financials.employeeCostToRevenuePct, 1, 'N/A')} | Rev/Staff: ${formatINR(analysis.financials.revenuePerEmployee, 'N/A')}`
  );
  addKeyValueRow('Est. Break-Even Revenue', formatINR(analysis.financials.estimatedBreakEvenRevenue, 'Insufficient data'));
  y += 2;

  // 6. Competitor Discovery Methodology
  addSectionHeading('6', 'Local Market Intelligence & Discovery Scope');
  const research = profile.discoveredResearch;
  if (research) {
    const areaLine = research.searchArea
      ? `${research.searchArea.locality} (${(research.searchArea.radiusMeters / 1000).toFixed(1)} km radius, mode: ${research.searchArea.selectionMode})`
      : profile.location || 'Unspecified';
    addKeyValueRow('Status & Provider', `${research.connected ? 'Connected' : 'Disconnected'} (${research.providerSummary})`);
    addKeyValueRow('Search Area & Radius', areaLine);
    addKeyValueRow('Research Timestamp', researchDateLabel);
    addWrappedParagraph(research.connected ? research.marketOverview : research.statusMessage);
    if (research.offlineIntelligence) {
      const off = research.offlineIntelligence;
      addKeyValueRow(
        'Physical Activity & Coverage',
        `${off.overallCommercialPotential} Potential · ${off.dataCoverageStatus} (${off.totalOsmShopsAndAmenities} mapped shops/amenities, ${off.totalOsmRetailPolygons} retail polygons via OpenStreetMap ODbL)`
      );
      addKeyValueRow(
        'Offline Listing Gap',
        off.offlineGapEstimate.status === 'validated_estimate'
          ? `~${off.offlineGapEstimate.estimatedUnlistedPct}% unlisted offline (Est. ${off.offlineGapEstimate.estimatedUnlistedMin}–${off.offlineGapEstimate.estimatedUnlistedMax} peers; ${off.offlineGapEstimate.confidenceLevelLabel})`
          : off.offlineGapEstimate.limitationsNote
      );
      addWrappedParagraph(off.sixSectionSummary.commercialActivity, 8.7, DARK_TEXT, 2);
      addWrappedParagraph(off.sixSectionSummary.offlineOpportunity, 8.7, SLATE, 2);
    }
  } else {
    addWrappedParagraph(
      'Area-wise competitor research has not yet been run for this profile. Open Local Market Intelligence in LocalBiz AI to map nearby competitors.'
    );
  }
  y += 2;

  // 7. Competitor Comparison Matrix
  addSectionHeading('7', 'Competitor Comparison Matrix');
  const discovered = research?.connected ? research.competitors : [];
  if (discovered.length === 0 && profile.competitors.length === 0) {
    addWrappedParagraph('No discovered or manual competitors logged yet.');
  } else {
    discovered.slice(0, 9).forEach((c) => {
      const ratingBit =
        c.publicRating !== null
          ? ` | Rating ${c.publicRating}/5 (${c.reviewCount ?? 0} reviews)`
          : '';
      const distBit = c.distanceKm !== null ? ` · ${c.distanceKm} km` : '';
      addWrappedParagraph(
        `• ${c.name} [${c.competitorType.toUpperCase()}${distBit} · Relevance ${c.relevanceScore}/100 · ${c.confidence} Confidence]${ratingBit} | ${c.pricePositioning} | ${c.mainOfferings}`,
        8.7,
        DARK_TEXT,
        2
      );
    });
    profile.competitors.forEach((c) => {
      addWrappedParagraph(
        `• ${c.name} (${c.isHypothetical ? 'Demo Assumption' : 'User-Provided'}) | ${c.priceRange} | Offerings: ${c.offerings}`,
        8.7,
        SLATE,
        2
      );
    });
  }
  y += 2;

  // 8. Competitor Strengths, Gaps & Differentiation Actions
  addSectionHeading('8', 'Competitor Strengths, Gaps & Action Plans');
  if (discovered.length === 0) {
    addWrappedParagraph(analysis.competitorSynthesis.marketingGapSummary);
  } else {
    discovered.slice(0, 6).forEach((c) => {
      const planNote = c.competitiveActionPlan
        ? ` | Action: ${c.competitiveActionPlan.action} (${c.competitiveActionPlan.estimatedCostInr})`
        : '';
      addWrappedParagraph(
        `• ${c.name}: Strengths (${c.strengths.join('; ') || 'Public presence'}) | Gaps (${c.weaknessesOrGaps.join('; ') || 'Undisclosed'})${planNote}`,
        8.7,
        DARK_TEXT,
        2
      );
    });
    if (research?.independentReviewAnalysis) {
      addWrappedParagraph(
        `• Permitted Customer Feedback Summary (${research.independentReviewAnalysis.sourceLabel}): ${research.independentReviewAnalysis.summary}`,
        8.6,
        NAVY,
        2
      );
    }
  }
  y += 2;

  // 9. Market Opportunities
  addSectionHeading('9', 'Market Opportunities & Underserved Needs');
  analysis.marketOpportunities.forEach((opp) => {
    addWrappedParagraph(
      `• [${opp.category} · Impact ${opp.impactScore}/100 · Difficulty ${opp.difficultyScore}/100] ${opp.title}: ${opp.actionSummary} (${opp.evidenceBasis})`,
      8.7,
      DARK_TEXT,
      2
    );
  });
  y += 2;

  // 10. SWOT Analysis & TOWS
  addSectionHeading('10', 'SWOT Analysis & TOWS Strategy');
  [
    { label: 'Strengths', items: analysis.swot.strengths },
    { label: 'Weaknesses', items: analysis.swot.weaknesses },
    { label: 'Opportunities', items: analysis.swot.opportunities },
    { label: 'Threats', items: analysis.swot.threats },
  ].forEach((grp) => {
    checkPageBreak(12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(...NAVY);
    doc.text(grp.label, margin, y);
    y += 4.5;
    grp.items.slice(0, 3).forEach((item) => {
      addWrappedParagraph(
        `• ${item.isHypothesis ? '[Hypothesis] ' : ''}${item.observation} — ${item.suggestedResponse}`,
        8.6,
        DARK_TEXT,
        2
      );
    });
  });
  analysis.swot.tows.forEach((t) => {
    addWrappedParagraph(`• ${t.quadrant} Strategy: ${t.description}`, 8.6, SLATE, 2);
  });
  y += 2;

  // 11. Top 5 Strategic Recommendations
  addSectionHeading('11', 'Top 5 Strategic Recommendations');
  analysis.topStrategicRecommendations.forEach((rec) => {
    addWrappedParagraph(
      `#${rec.rank} [${rec.priority}] ${rec.recommendedAction} (Cost: ${rec.estimatedCost}, Time: ${rec.timeRequired}) — Problem: ${rec.problemIdentified}. Evidence: ${rec.evidence}. Why it matters: ${rec.whyItMatters} KPI: ${rec.successKpi}.`,
      8.7,
      DARK_TEXT,
      2
    );
  });
  y += 2;

  // 12. Growth Simulation Scenarios
  addSectionHeading('12', 'Growth Simulation Scenarios (Hypothetical)');
  analysis.scenarios.forEach((s) => {
    addWrappedParagraph(
      `• ${s.label}: Revenue ${formatINR(s.scenarioRevenue)}, Expenses ${formatINR(s.scenarioExpenses)}, Surplus ${formatINR(s.scenarioSurplus)} (${formatPercent(s.scenarioMarginPct, 1, 'N/A')}) — ${s.assumptionsSummary}`,
      8.7,
      DARK_TEXT,
      2
    );
  });
  y += 2;

  // 13. 30-Day Action Plan
  addSectionHeading('13', '30-Day Action Plan');
  analysis.marketingStrategy.thirtyDayActionPlan.forEach((w) => {
    addWrappedParagraph(`• ${w.week} (${w.focus}): ${w.action}`, 8.7, DARK_TEXT, 2);
  });
  analysis.roadmap
    .filter((t) => t.horizon === 'short' || t.horizon === 'medium')
    .forEach((task) => {
      addWrappedParagraph(
        `• [${task.horizonLabel}] ${task.title} (${task.estimatedCost}) — KPI: ${task.kpi}`,
        8.6,
        SLATE,
        2
      );
    });
  y += 2;

  // 14. 60-Day Action Plan
  addSectionHeading('14', '60-Day Action Plan');
  const sixtyTasks = analysis.roadmap.filter((t) => t.horizon === 'sixty');
  if (sixtyTasks.length === 0) {
    addWrappedParagraph(
      'Review 30-day conversion and repeat-buyer logs, double down on the top-performing organic channel, and launch bundled high-margin upsells.'
    );
  } else {
    sixtyTasks.forEach((task) => {
      addWrappedParagraph(
        `• ${task.title} (${task.estimatedCost}) — ${task.description} | KPI: ${task.kpi}`,
        8.7,
        DARK_TEXT,
        2
      );
    });
  }
  y += 2;

  // 15. 90-Day Action Plan
  addSectionHeading('15', '90-Day Action Plan');
  analysis.roadmap
    .filter((t) => t.horizon === 'long')
    .forEach((task) => {
      addWrappedParagraph(
        `• ${task.title} (${task.estimatedCost}) — ${task.description} | KPI: ${task.kpi}`,
        8.7,
        DARK_TEXT,
        2
      );
    });
  y += 2;

  // 16. KPIs & Performance Tracking
  addSectionHeading('16', 'KPIs & Performance Tracking');
  if (profile.kpiHistory.length === 0) {
    addWrappedParagraph(
      'No monthly KPI logs recorded yet. Log actual monthly revenue, expenses, and customer counts in the KPI Tracking module to build true month-over-month comparisons.'
    );
  } else {
    profile.kpiHistory.slice(-6).forEach((k) => {
      const surplus = k.revenue - k.expenses;
      addWrappedParagraph(
        `• ${k.monthLabel}: Revenue ${formatINR(k.revenue)} | Expenses ${formatINR(k.expenses)} | Surplus ${formatINR(surplus)} | Customers: ${k.customers ?? 'N/A'}`,
        8.7,
        DARK_TEXT,
        2
      );
    });
  }
  y += 2;

  // 17. Research Sources, Provenance Ledger & Limitations
  addSectionHeading('17', 'Research Sources, Data Integrity & Limitations');
  analysis.consultantDiagnosis.provenanceLedger.forEach((row) => {
    addWrappedParagraph(
      `• [${row.category}] ${row.item}: ${row.valueSummary} — ${row.basis}`,
      8.5,
      DARK_TEXT,
      2
    );
  });
  if (research?.sources && research.sources.length > 0) {
    research.sources.slice(0, 8).forEach((s) => {
      addWrappedParagraph(`• Source: ${s.sourceName} (${s.sourceUrl})`, 8.3, TEAL, 2);
    });
  }
  analysis.limitations.forEach((lim) => {
    addWrappedParagraph(`• Limitation: ${lim}`, 8.4, SLATE, 2);
  });

  addFooter();

  const safeName = (profile.businessName || 'localbiz_report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  doc.save(`${safeName}_localbiz_ai_report.pdf`);
}
