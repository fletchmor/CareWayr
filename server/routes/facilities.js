// Cache for CCLD reports
const reportsCache = new Map();
const REPORTS_CACHE_DURATION = 60 * 60 * 1000; // 1 hour

// Helper to clean HTML and extract text
function cleanHtml(html) {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<p[^>]*>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

// Parse HTML report from CCLD Transparency API
function parseReport(html) {
  const report = {
    type: null,
    date: null,
    outcome: null,
    allegations: [],
    findings: null,
    findingsTruncated: false,
    deficiencies: [],
    narrative: null,
    narrativeTruncated: false,
  };

  // Determine report type
  if (html.includes('COMPLAINT INVESTIGATION REPORT')) {
    report.type = 'complaint';
  } else if (html.includes('FACILITY EVALUATION REPORT')) {
    report.type = 'inspection';
  }

  // Extract report date
  const dateMatch = html.match(/Report Date:<\/font><\/b>.*?<font[^>]*>(\d{2}\/\d{2}\/\d{4})<\/font>/);
  if (dateMatch) {
    report.date = dateMatch[1];
  }

  // Extract outcome for complaint reports
  if (report.type === 'complaint') {
    if (html.includes('>Substantiated<')) {
      report.outcome = 'Substantiated';
    } else if (html.includes('>Unsubstantiated<')) {
      report.outcome = 'Unsubstantiated';
    } else if (html.includes('>Inconclusive<')) {
      report.outcome = 'Inconclusive';
    }
  }

  // Extract allegations - look for table after ALLEGATION(S):
  const allegationsMatch = html.match(/ALLEGATION\(S\):[\s\S]*?<td width="605">([\s\S]*?)<\/td>/i);
  if (allegationsMatch) {
    const allegationText = cleanHtml(allegationsMatch[1]);
    if (allegationText && allegationText.length > 5) {
      report.allegations.push(allegationText);
    }
  }

  // Extract investigation findings
  const findingsMatch = html.match(/INVESTIGATION FINDINGS:[\s\S]*?<td width="605">([\s\S]*?)<\/td>/i);
  if (findingsMatch) {
    const fullFindings = cleanHtml(findingsMatch[1]);
    report.findings = fullFindings.substring(0, 2000);
    report.findingsTruncated = fullFindings.length > 2000;
  }

  // Extract narrative (for inspection reports)
  const narrativeMatch = html.match(/NARRATIVE[\s\S]*?<td width="600" colspan="2">([\s\S]*?)<\/td>/i);
  if (narrativeMatch) {
    const fullNarrative = cleanHtml(narrativeMatch[1]);
    report.narrative = fullNarrative.substring(0, 2000);
    report.narrativeTruncated = fullNarrative.length > 2000;
  }

  // Extract deficiencies - look for DEFICIENCY section with Type A/B
  const deficiencySection = html.match(/DEFICIENCIES[\s\S]*?PLAN OF CORRECTIONS/i);
  if (deficiencySection) {
    const defRegex = /Type ([AB])[\s\S]*?(\d{2}\/\d{2}\/\d{4})[\s\S]*?Section Cited[\s\S]*?<font[^>]*>([^<]+)<\/font>[\s\S]*?<\/div><\/td><td[^>]*>[\s\S]*?<\/td><td[^>]*>([\s\S]*?)<\/td>/gi;
    let match;
    while ((match = defRegex.exec(deficiencySection[0])) !== null) {
      const description = cleanHtml(match[4]);
      if (description.length > 10) {
        report.deficiencies.push({
          type: `Type ${match[1]}`,
          dueDate: match[2],
          citation: match[3].trim(),
          description: description.substring(0, 500),
        });
      }
    }
  }

  // Alternative deficiency extraction - simpler pattern
  if (report.deficiencies.length === 0) {
    const simpleDefRegex = /<div align="center"><font[^>]*>Type ([AB])<\/font>[\s\S]*?<font[^>]*>(\d{2}\/\d{2}\/\d{4})<\/font>[\s\S]*?<font[^>]*>(\d+[^<]*)<\/font>/gi;
    let match;
    while ((match = simpleDefRegex.exec(html)) !== null) {
      report.deficiencies.push({
        type: `Type ${match[1]}`,
        dueDate: match[2],
        citation: match[3].trim(),
        description: '',
      });
    }
  }

  return report;
}

export default function facilityRoutes(app) {
  app.get('/api/facilities/:facilityNumber/reports', async (req, res) => {
    try {
      const { facilityNumber } = req.params;
      const { limit = 5 } = req.query;

      if (!facilityNumber) {
        return res.status(400).json({ error: 'facilityNumber is required' });
      }

      // Check cache
      const cacheKey = `reports-${facilityNumber}`;
      const cached = reportsCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < REPORTS_CACHE_DURATION) {
        console.log(`Returning cached reports for facility ${facilityNumber}`);
        return res.json(cached.data);
      }

      console.log(`Fetching reports for facility ${facilityNumber} from CCLD...`);

      const reports = [];
      const maxReports = Math.min(parseInt(limit), 10);

      for (let i = 0; i < maxReports; i++) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000);

          const response = await fetch(
            `https://www.ccld.dss.ca.gov/transparencyapi/api/FacilityReports?facNum=${facilityNumber}&inx=${i}`,
            { signal: controller.signal }
          );

          clearTimeout(timeoutId);

          if (!response.ok) {
            break;
          }

          const text = await response.text();

          // Check if we've run out of reports
          if (text.includes('Index out of range') || text.includes('"Message"')) {
            break;
          }

          const parsed = parseReport(text);
          if (parsed.type) {
            reports.push({
              index: i,
              ...parsed,
            });
          }
        } catch (fetchErr) {
          console.error(`Error fetching report ${i}:`, fetchErr.message);
          break;
        }
      }

      // Cache the results
      reportsCache.set(cacheKey, {
        data: reports,
        timestamp: Date.now(),
      });

      console.log(`Fetched ${reports.length} reports for facility ${facilityNumber}`);
      res.json(reports);
    } catch (err) {
      console.error('Error fetching facility reports:', err);
      res.status(500).json({ error: err.message });
    }
  });
}
