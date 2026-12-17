import type {
  BusinessCategory,
  CustomerFeedbackRecord,
  CustomerVoiceAnalysis,
  CustomerVoiceSixQuestionSummary,
  CustomerVoiceTheme,
  CustomerVoiceTopicBreakdown,
  CustomerVoiceTopicKey,
} from '../types/business.ts';

interface TopicRule {
  topic: CustomerVoiceTopicKey;
  pattern: RegExp;
  posPattern: RegExp;
  negPattern: RegExp;
  action: string;
  impact: string;
}

const TOPIC_RULES: TopicRule[] = [
  {
    topic: 'Product quality',
    pattern: /\b(quality|fresh|taste|fabric|stitch|material|durable|stale|broken|defect|authentic|sizing|fit)\b/i,
    posPattern: /\b(great|good|fresh|durable|love|amazing|neat|authentic|excellent|clean|nice)\b/i,
    negPattern: /\b(bad|stale|poor|cheap|torn|broken|defect|shrink|faded|cold|bland|damaged)\b/i,
    action: 'Standardize pre-dispatch/display quality checks on top-selling items and display material/freshness guarantee.',
    impact: 'Core product satisfaction drives word-of-mouth referrals and shields pricing power.',
  },
  {
    topic: 'Pricing',
    pattern: /\b(price|cost|expensive|cheap|overpriced|rate|charges|mrp|fee|afford|discount)\b/i,
    posPattern: /\b(fair|reasonable|affordable|worth|good price|moderate)\b/i,
    negPattern: /\b(expensive|costly|overpriced|high|steep|unfair|too much)\b/i,
    action: 'Introduce bundled entry sets and clear price visibility instead of reactive storewide discounting.',
    impact: 'Price complaints often reflect unclear value justification rather than absolute price alone.',
  },
  {
    topic: 'Staff behaviour',
    pattern: /\b(staff|team|owner|manager|cashier|worker|polite|rude|helpful|friendly|attitude|behaviour|behavior)\b/i,
    posPattern: /\b(polite|helpful|friendly|kind|warm|attentive|patient|welcoming)\b/i,
    negPattern: /\b(rude|arrogant|ignored|impolite|unhelpful|careless|dismissive)\b/i,
    action: 'Run a 15-minute weekly customer-greeting and complaint-handling huddle with frontline staff.',
    impact: 'Friendly staff differentiates a local business immediately over impersonal large chains.',
  },
  {
    topic: 'Delivery',
    pattern: /\b(deliver|delivery|shipping|rider|dispatch|late arrival|courier|packaging|packed|spilled|home order)\b/i,
    posPattern: /\b(on time|fast delivery|well packed|intact|prompt delivery)\b/i,
    negPattern: /\b(late|delay|delayed|damaged|spilled|wrong item|missing item|cold delivery|never arrived)\b/i,
    action: 'Fix dispatch checklist and set realistic delivery ETA windows before increasing online/WhatsApp promotions.',
    impact: 'Delivery failures destroy repeat ordering trust even when in-store quality is strong.',
  },
  {
    topic: 'Customer support',
    pattern: /\b(support|reply|response|whatsapp|call|phone|return|exchange|refund|complaint|follow up|resolved)\b/i,
    posPattern: /\b(quick reply|resolved|helpful|easy exchange|responsive)\b/i,
    negPattern: /\b(no reply|ignored|unresponsive|refused|hard to reach|no refund|delayed reply|worst support)\b/i,
    action: 'Set a 30-minute WhatsApp inquiry response rule and simplify exchange/issue resolution at billing.',
    impact: 'Fast resolution turns neutral complaints into vocal repeat customers.',
  },
  {
    topic: 'Cleanliness',
    pattern: /\b(clean|cleanliness|hygiene|hygienic|tidy|neat|dirty|dust|messy|smell|washroom|ambience|atmosphere)\b/i,
    posPattern: /\b(clean|tidy|neat|hygienic|spotless|organized|pleasant)\b/i,
    negPattern: /\b(dirty|dusty|messy|unhygienic|smelly|cluttered|untidy)\b/i,
    action: 'Assign opening & mid-day 10-minute store/counter hygiene checklists.',
    impact: 'Visible cleanliness directly shapes trust and willingness to spend more.',
  },
  {
    topic: 'Availability',
    pattern: /\b(stock|out of stock|unavailable|available|size|sizes|variant|sold out|variety|selection|empty)\b/i,
    posPattern: /\b(great variety|wide selection|well stocked|always available|plenty)\b/i,
    negPattern: /\b(out of stock|unavailable|no size|sold out|limited|empty|missing)\b/i,
    action: 'Log top 5 missed customer requests weekly at checkout and offer WhatsApp back-in-stock alerts.',
    impact: 'Stockouts on fast movers lose immediate revenue from buyers already ready to pay.',
  },
  {
    topic: 'Service speed',
    pattern: /\b(wait|waiting|slow|queue|line|billing|checkout|fast|quick|minutes|delay|turnaround)\b/i,
    posPattern: /\b(fast|quick|express|no wait|prompt|swift)\b/i,
    negPattern: /\b(slow|wait|waiting|long queue|delay|took forever|15 min|20 min|30 min)\b/i,
    action: 'Streamline peak-hour billing with pre-packed bestsellers and quick UPI QR lanes.',
    impact: 'Slow checkout turns away busy neighborhood buyers during peak evening/weekend hours.',
  },
  {
    topic: 'Value for money',
    pattern: /\b(value|worth|money|portion|quantity|deal|combo|paisa vasool)\b/i,
    posPattern: /\b(worth|great value|good deal|generous|reasonable for)\b/i,
    negPattern: /\b(not worth|tiny portion|less quantity|poor value|waste of money)\b/i,
    action: 'Package popular items into transparent combo tiers clearly highlighting savings and quality.',
    impact: 'Strong value-for-money perception protects against purely price-driven local competition.',
  },
];

function normalizeQuote(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function deduplicateFeedbackRecords(
  records: CustomerFeedbackRecord[]
): { unique: CustomerFeedbackRecord[]; duplicateCount: number } {
  const seen = new Set<string>();
  const unique: CustomerFeedbackRecord[] = [];
  let duplicateCount = 0;

  for (const r of records) {
    const clean = (r.customerText || '').trim();
    if (clean.length < 3) continue;
    const key = `${normalizeQuote(clean)}|${(r.feedbackDate || '').slice(0, 7)}`;
    if (seen.has(key)) {
      duplicateCount += 1;
      continue;
    }
    seen.add(key);
    unique.push(r);
  }

  return { unique, duplicateCount };
}

function classifyRecordTopicSentiment(
  rec: CustomerFeedbackRecord,
  rule: TopicRule
): 'Positive' | 'Neutral' | 'Negative' {
  const text = rec.customerText;
  const hasPos = rule.posPattern.test(text);
  const hasNeg = rule.negPattern.test(text);
  if (hasNeg && !hasPos) return 'Negative';
  if (hasPos && !hasNeg) return 'Positive';
  if (rec.sentiment === 'Negative') return 'Negative';
  if (rec.sentiment === 'Positive') return 'Positive';
  return 'Neutral';
}

export function analyzeCustomerVoice(
  records: CustomerFeedbackRecord[],
  businessName: string,
  category: BusinessCategory | string
): CustomerVoiceAnalysis {
  const { unique, duplicateCount } = deduplicateFeedbackRecords(records);

  const positiveCount = unique.filter((r) => r.sentiment === 'Positive').length;
  const neutralCount = unique.filter((r) => r.sentiment === 'Neutral').length;
  const negativeCount = unique.filter((r) => r.sentiment === 'Negative').length;

  const sampleSizeWarning =
    unique.length === 0
      ? 'No unique customer feedback logged yet.'
      : unique.length < 10
        ? `Sample size is ${unique.length} unique entry(s)${duplicateCount > 0 ? ` (${duplicateCount} duplicate removed)` : ''}. Treat percentage splits as directional until 10–15+ independent customer responses are logged.`
        : `Analyzed ${unique.length} unique owner-supplied responses${duplicateCount > 0 ? ` (${duplicateCount} duplicate ignored)` : ''}; silent non-responding customers remain unobserved.`;

  // Sort chronologically to detect worsening trends between earlier vs recent half
  const dated = [...unique].sort((a, b) =>
    (a.feedbackDate || '0000-00-00').localeCompare(b.feedbackDate || '0000-00-00')
  );
  const splitIdx = Math.floor(dated.length / 2);
  const earlierSlice = dated.slice(0, splitIdx);
  const recentSlice = dated.slice(splitIdx);

  const topicBreakdown: CustomerVoiceTopicBreakdown[] = [];
  const worseningIssues: string[] = [];

  for (const rule of TOPIC_RULES) {
    const matched = dated.filter((r) => rule.pattern.test(r.customerText));
    if (matched.length === 0) continue;

    let pos = 0;
    let neu = 0;
    let neg = 0;
    for (const m of matched) {
      const s = classifyRecordTopicSentiment(m, rule);
      if (s === 'Positive') pos += 1;
      else if (s === 'Negative') neg += 1;
      else neu += 1;
    }

    const sentiment: CustomerVoiceTopicBreakdown['sentiment'] =
      neg > pos ? 'Negative' : pos > neg && neg === 0 ? 'Positive' : 'Mixed';

    const recentNeg = recentSlice.filter(
      (r) => rule.pattern.test(r.customerText) && classifyRecordTopicSentiment(r, rule) === 'Negative'
    ).length;
    const earlierNeg = earlierSlice.filter(
      (r) => rule.pattern.test(r.customerText) && classifyRecordTopicSentiment(r, rule) === 'Negative'
    ).length;
    const worseningOverTime = dated.length >= 4 && recentNeg > earlierNeg && recentNeg >= 1;

    if (worseningOverTime) {
      worseningIssues.push(
        `${rule.topic}: ${recentNeg} negative remark(s) in recent period vs ${earlierNeg} earlier`
      );
    }

    topicBreakdown.push({
      topic: rule.topic,
      mentionCount: matched.length,
      positiveCount: pos,
      neutralCount: neu,
      negativeCount: neg,
      sentiment,
      worseningOverTime,
      confidence: matched.length >= 4 ? 'High' : matched.length >= 2 ? 'Moderate' : 'Low',
      evidenceQuotes: matched.slice(0, 2).map((m) => m.customerText.slice(0, 150)),
      recommendedAction: rule.action,
    });
  }

  topicBreakdown.sort((a, b) => b.mentionCount - a.mentionCount);

  // Detect rating vs written text contradiction
  const divergentRecords = unique.filter(
    (r) =>
      (r.rating !== null && r.rating >= 4 && r.sentiment === 'Negative') ||
      (r.rating !== null && r.rating <= 2 && r.sentiment === 'Positive')
  );
  const ratingVsTextDivergence =
    divergentRecords.length > 0
      ? `${divergentRecords.length} feedback entry(s) show a mismatch between star rating and written remark (e.g., high rating paired with a specific complaint). Read text complaints alongside star averages.`
      : null;

  // Build Themes list compatible with existing UI
  const themes: CustomerVoiceTheme[] = topicBreakdown.slice(0, 6).map((tb) => {
    const matchedRule = TOPIC_RULES.find((r) => r.topic === tb.topic)!;
    return {
      theme: tb.topic + (tb.worseningOverTime ? ' (Worsening)' : ''),
      sentiment: tb.sentiment,
      mentionCount: tb.mentionCount,
      evidenceQuotes: tb.evidenceQuotes,
      businessImpact: matchedRule.impact,
      suggestedAction: tb.recommendedAction,
      confidence: tb.confidence,
    };
  });

  if (themes.length === 0 && unique.length > 0) {
    themes.push({
      theme: 'General Customer Remarks',
      sentiment: negativeCount > positiveCount ? 'Mixed' : 'Positive',
      mentionCount: unique.length,
      evidenceQuotes: unique.slice(0, 2).map((u) => u.customerText.slice(0, 140)),
      businessImpact: 'Baseline qualitative perception without specific keyword concentration yet.',
      suggestedAction: 'Encourage specific comments on speed, pricing, delivery, and staff care.',
      confidence: unique.length >= 5 ? 'Moderate' : 'Low',
    });
  }

  // Competitor comparison remarks in reviews
  const competitorMentions = unique.filter((r) =>
    /\b(competitor|other shop|nearby|another store|mall|online|amazon|flipkart|zomato|swiggy|cheaper elsewhere|better elsewhere)\b/i.test(
      r.customerText
    )
  );

  // 6-Question Intelligence Summary
  const topPosTopics = topicBreakdown.filter((t) => t.positiveCount > 0);
  const topNegTopics = topicBreakdown.filter((t) => t.negativeCount > 0).sort((a, b) => b.negativeCount - a.negativeCount);
  const recurringIssuesList = topicBreakdown.filter((t) => t.negativeCount >= 2 || t.mentionCount >= 2 && t.sentiment !== 'Positive');

  const topPriorityTopic = topNegTopics[0];

  const sixQuestionSummary: CustomerVoiceSixQuestionSummary = {
    whatCustomersAppreciate:
      topPosTopics.length > 0
        ? `Customers appreciate ${topPosTopics.slice(0, 3).map((t) => `${t.topic.toLowerCase()} (${t.positiveCount} mention${t.positiveCount > 1 ? 's' : ''})`).join(', ')}${topPosTopics[0].evidenceQuotes[0] ? ` — e.g. "${topPosTopics[0].evidenceQuotes[0]}"` : '.'}`
        : positiveCount > 0
          ? `${positiveCount} positive remark(s) logged, though specific topic keywords are still limited.`
          : 'No clear praise themes recorded yet.',
    mainComplaints:
      topNegTopics.length > 0
        ? `Primary complaints center on ${topNegTopics.slice(0, 3).map((t) => `${t.topic.toLowerCase()} (${t.negativeCount} negative)`).join(', ')}.`
        : negativeCount > 0
          ? `${negativeCount} negative remark(s) logged without concentration in one category yet.`
          : 'No repeated negative complaints recorded in the current dataset.',
    recurringIssues:
      recurringIssuesList.length > 0
        ? recurringIssuesList.map((r) => `${r.topic} (${r.mentionCount} mentions, ${r.sentiment})`).join('; ')
        : unique.length < 4
          ? 'Too few records yet to confirm recurring issue clusters.'
          : 'Complaints appear isolated rather than clustered in a single topic.',
    worseningProblems:
      worseningIssues.length > 0
        ? worseningIssues.join('; ')
        : dated.length < 4
          ? 'Need at least 4 dated entries across periods to test worsening over time.'
          : 'No topic shows a worsening complaint spike in the more recent period.',
    competitorContrastNotes:
      competitorMentions.length > 0
        ? `${competitorMentions.length} remark(s) explicitly compare options against alternatives: "${competitorMentions[0].customerText.slice(0, 130)}".`
        : 'No explicit competitor comparison comments logged in customer feedback yet.',
    priorityActionWithEvidence: topPriorityTopic
      ? `${topPriorityTopic.recommendedAction} (Backed by ${topPriorityTopic.negativeCount} negative ${topPriorityTopic.topic.toLowerCase()} mention(s)${topPriorityTopic.evidenceQuotes[0] ? `, e.g. "${topPriorityTopic.evidenceQuotes[0]}"` : ''}).`
      : `Continue collecting 10–15 post-checkout notes via QR survey to spot emerging strengths and bottlenecks for ${businessName || category}.`,
  };

  const summary =
    unique.length === 0
      ? 'Add customer notes, survey responses, or CSV feedback to see topic sentiment and worsening-issue detection.'
      : `Analyzed ${unique.length} unique feedback entries for ${businessName} (${positiveCount} positive, ${neutralCount} neutral, ${negativeCount} negative).${topPriorityTopic ? ` Highest-priority friction: ${topPriorityTopic.topic}.` : ''}`;

  return {
    totalSamples: records.length,
    uniqueSamples: unique.length,
    duplicateCount,
    positiveCount,
    neutralCount,
    negativeCount,
    themes,
    topicBreakdown,
    worseningIssues,
    ratingVsTextDivergence,
    sixQuestionSummary,
    summary,
    sampleSizeWarning,
    analyzedAt: new Date().toISOString(),
    sourceMode: 'rule-engine',
  };
}
