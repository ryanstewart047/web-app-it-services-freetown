/**
 * Sierra Leone Tech News Finder & Intelligence Engine
 * 
 * Aggregates live tech news, government policy developments (MoCTI),
 * telecom infrastructure (NaTCA, fiber, satellite), fintech (Orange Money, Afrimoney),
 * hardware assembly, cybersecurity, and startup ecosystem updates specifically for Sierra Leone.
 */

import { fetchPublishedBlogPosts } from '@/lib/github-blog-storage';

export interface SierraLeoneTechTopic {
  id: string;
  title: string;
  suggestedBlogTitle: string;
  category: 
    | 'Hardware & Assembly'
    | 'Telecom & 4G/5G'
    | 'Digital Governance & MoCTI'
    | 'FinTech & Payments'
    | 'Cybersecurity & Enterprise'
    | 'Green Tech & Power'
    | 'Startups & Youth STEM';
  source: string;
  sourceUrl?: string;
  pubDate: string;
  summary: string;
  keyFacts: string[];
  suggestedAngle: string;
  writingPrompt: string;
  imageUrl?: string;
  imageCaption?: string;
  sourceImages?: Array<{ url: string; caption?: string }>;
  extractedFacts?: string[];
  isLive?: boolean;
}

export const SL_TECH_CATEGORIES = [
  'All Categories',
  'Digital Governance & MoCTI',
  'Hardware & Assembly',
  'Telecom & 4G/5G',
  'FinTech & Payments',
  'Cybersecurity & Enterprise',
  'Green Tech & Power',
  'Startups & Youth STEM',
] as const;

/**
 * Curated & Verified Sierra Leone Tech Storylines
 * Continuously updated with verified government MoUs, infrastructure projects, and local tech realities.
 */
export const CURATED_SL_TECH_TOPICS: SierraLeoneTechTopic[] = [
  {
    id: 'mocti-unique-group-assembly',
    title: "MoCTI & Unique Group Sign US$21.9M Deal for Sierra Leone's First Mobile Phone & Electronics Assembly Plant",
    suggestedBlogTitle: "Sierra Leone's ICT Ministry Signs Landmark US$21.9M MoU with Unique Group for Mobile Phone & Electronics Assembly in Freetown",
    category: 'Hardware & Assembly',
    source: 'Ministry of Communication, Technology and Innovation (MoCTI)',
    sourceUrl: 'https://mocti.gov.sl/government-and-unique-group-partner-to-advance-local-mobile-phone-assembly-digital-inclusion-and-job-creation-in-sierra-leone/',
    pubDate: 'November 20, 2026',
    summary: "Minister Salima Monorma Bah and President Julius Maada Bio signed an indicative $21.9M MoU with Unique Group (The Gambia) at WAIIS 2026 to construct a state-of-the-art smartphone and electronics assembly factory in Freetown.",
    keyFacts: [
      "Indicative investment value: US$21.9 Million (MoCTI & Unique Group).",
      "Mission: Assemble affordable 4G/5G smartphones, educational tablets, and laptops in Freetown.",
      "Includes a youth technical skills training academy for circuit micro-soldering and quality testing.",
      "Aims to slash smartphone retail prices by 25-35% and serve as an ECOWAS hardware export hub."
    ],
    suggestedAngle: "Analyze how domestic smartphone assembly slashes device import costs and creates high-skilled micro-soldering and technician jobs for Freetown youth.",
    writingPrompt: "Investigate and write a long-form journalistic feature about the US$21.9 Million mobile phone and electronics assembly plant MoU signed between Sierra Leone's Ministry of Communication, Technology and Innovation (MoCTI) and Unique Group at WAIIS 2026. Detail the factory rollout, youth vocational training, ECOWAS export strategy, affordability impact, and only add BridgeTech IT Services' local repair-ecosystem commentary in the closing section right before the references.",
    imageUrl: 'https://mocti.gov.sl/wp-content/uploads/2026/11/government-unique-group-mobile-phone-assembly-mou-waiis-2026.jpg',
    imageCaption: 'Official MoCTI photo: Signing of the US$21.9M mobile phone assembly MoU with Unique Group at WAIIS 2026.',
    sourceImages: [
      {
        url: 'https://mocti.gov.sl/wp-content/uploads/2026/11/government-unique-group-mobile-phone-assembly-mou-waiis-2026.jpg',
        caption: 'Official MoCTI photo: Government and Unique Group sign mobile phone assembly partnership at WAIIS 2026.',
      },
    ],
    isLive: false,
  },
  {
    id: 'mocti-second-submarine-cable',
    title: "Government & Telecom Operators Establish National Cable Company for Sierra Leone's Second Submarine Cable",
    suggestedBlogTitle: "Sierra Leone Launches National Cable Company with World Bank Support to Build a Second Submarine Fiber Cable",
    category: 'Telecom & 4G/5G',
    source: 'Ministry of Communication, Technology and Innovation (MoCTI)',
    sourceUrl: 'https://mocti.gov.sl/government-and-telecommunications-operators-establish-national-cable-company-to-deliver-sierra-leones-second-submarine-cable-with-world-bank-support/',
    pubDate: 'November 20, 2026',
    summary: "Government and licensed telecom operators have formed a National Cable Company with World Bank backing to land a second submarine fiber optic cable, ending single-cable outage risks on Sierra Leone's internet.",
    keyFacts: [
      "Replaces single-point reliance on the Africa Coast to Europe (ACE) submarine landing in Freetown.",
      "Backed by World Bank infrastructure financing and joint telecom operator participation.",
      "Designed to eliminate nationwide banking, telecom, and broadband outages during coastal cable cuts.",
      "Complements terrestrial fiber backhaul expansions to Bo, Kenema, Waterloo, and Makeni."
    ],
    suggestedAngle: "Explain how a redundant second submarine fiber cable protects banking, schools, and remote workers across Sierra Leone.",
    writingPrompt: "Write a thorough technical investigation into the National Cable Company established by MoCTI and telecom operators with World Bank support to deliver Sierra Leone's second submarine fiber optic cable. Analyze ACE cable vulnerability, redundancy engineering, and enterprise multi-WAN continuity, placing BridgeTech IT Services' commentary solely at the closing section before the sources.",
    imageUrl: 'https://mocti.gov.sl/wp-content/uploads/2026/11/national-cable-company-second-submarine-cable-waiis-2026.jpg',
    imageCaption: 'Official MoCTI photo: Stakeholders launch the National Cable Company for Sierra Leone’s second submarine cable at WAIIS 2026.',
    sourceImages: [
      {
        url: 'https://mocti.gov.sl/wp-content/uploads/2026/11/national-cable-company-second-submarine-cable-waiis-2026.jpg',
        caption: 'Official MoCTI photo: Signing of the National Cable Company agreement for Sierra Leone’s second submarine cable.',
      },
    ],
    isLive: false,
  },
  {
    id: 'mocti-natca-qos-equipment',
    title: "MoCTI Hands Over Advanced Spectrum Monitoring & Quality of Service (QoS) Equipment to NatCA",
    suggestedBlogTitle: "MoCTI Equips NatCA with New Spectrum Monitoring & QoS Hardware to Enforce Stronger Mobile Network Speeds",
    category: 'Telecom & 4G/5G',
    source: 'Ministry of Communication, Technology and Innovation (MoCTI)',
    sourceUrl: 'https://mocti.gov.sl/mocti-hands-over-spectrum-monitoring-and-quality-of-service-equipment-to-natca/',
    pubDate: 'October 30, 2026',
    summary: "MoCTI has delivered real-time RF spectrum monitoring and Quality of Service (QoS) auditing equipment to the National Communications Authority (NatCA) to enforce stricter call-drop, latency, and data performance standards.",
    keyFacts: [
      "Enables independent measurement of 4G/5G signal quality, dropped calls, and mobile broadband throughput.",
      "Supports lawful radio frequency interference tracking across Freetown and provincial centers.",
      "Empowers NatCA to audit telecom compliance and consumer data billing transparency.",
      "Protects authorized wireless spectrum for businesses, ISPs, and satellite broadband users."
    ],
    suggestedAngle: "Explain how spectrum monitoring and independent QoS auditing improve everyday mobile data reliability for Freetown consumers and businesses.",
    writingPrompt: "Write a detailed industry report on MoCTI's handover of spectrum monitoring and Quality of Service (QoS) auditing equipment to NatCA in Sierra Leone. Detail RF spectrum compliance, independent broadband speed audits, and consumer impact, reserving BridgeTech IT Services' perspective solely for the closing section before the source links.",
    imageUrl: 'https://mocti.gov.sl/wp-content/uploads/2026/10/mocti-hands-over-spectrum-monitoring-and-quality-of-service-equipment-to-natca-1.jpg',
    imageCaption: 'Official MoCTI photo: Handover of RF spectrum monitoring and QoS inspection equipment to NatCA leadership.',
    sourceImages: [
      {
        url: 'https://mocti.gov.sl/wp-content/uploads/2026/10/mocti-hands-over-spectrum-monitoring-and-quality-of-service-equipment-to-natca-1.jpg',
        caption: 'Official MoCTI photo: Spectrum monitoring and Quality of Service hardware handed over to NatCA.',
      },
    ],
    isLive: false,
  },
  {
    id: 'mocti-africell-sierratel-international',
    title: "Government & Africell Partner to Establish Sierratel International for Cross-Border Telecom Expansion",
    suggestedBlogTitle: "Sierra Leone & Africell Launch Sierratel International to Expand Domestic Telecom Infrastructure Beyond Borders",
    category: 'Telecom & 4G/5G',
    source: 'Ministry of Communication, Technology and Innovation (MoCTI)',
    sourceUrl: 'https://mocti.gov.sl/government-and-africell-partner-to-establish-sierratel-international-expanding-sierra-leones-telecommunications-brand-into-african-markets/',
    pubDate: 'November 20, 2026',
    summary: "The Government of Sierra Leone and Africell have signed a strategic partnership creating Sierratel International to revive national carrier assets and scale regional connectivity across African markets.",
    keyFacts: [
      "Revitalizes state-backed telecommunications capabilities through private-sector operational partnership.",
      "Expands international voice/data peering and enterprise connectivity capacity.",
      "Supports regional roaming, satellite backhaul coordination, and cross-border bandwidth delivery.",
      "Strengthens Sierra Leone's telecommunications footprint within West Africa."
    ],
    suggestedAngle: "Examine how revitalizing Sierratel alongside Africell affects wholesale bandwidth competition, enterprise leased lines, and regional connectivity.",
    writingPrompt: "Write an analytical news feature on the partnership between the Government of Sierra Leone and Africell to establish Sierratel International. Cover strategic telecom restructuring, regional bandwidth capacity, and business connectivity impacts, placing BridgeTech IT Services' viewpoint strictly in the closing section before the references.",
    imageUrl: 'https://mocti.gov.sl/wp-content/uploads/2026/11/sierratel-international-africell-partnership-waiis-2026.jpg',
    imageCaption: 'Official MoCTI photo: Government and Africell officials formalize the Sierratel International partnership at WAIIS 2026.',
    sourceImages: [
      {
        url: 'https://mocti.gov.sl/wp-content/uploads/2026/11/sierratel-international-africell-partnership-waiis-2026.jpg',
        caption: 'Official MoCTI photo: Sierratel International partnership signing with Africell at WAIIS 2026.',
      },
    ],
    isLive: false,
  },
  {
    id: 'mocti-energy-telecom-integration',
    title: "Government Announces Integrated Energy & Telecommunications Master Plan to Cut Connectivity Costs",
    suggestedBlogTitle: "Sierra Leone Integrates Solar Power & Telecom Tower Networks to Slash Connectivity Costs Across the Country",
    category: 'Green Tech & Power',
    source: 'Ministry of Communication, Technology and Innovation (MoCTI)',
    sourceUrl: 'https://mocti.gov.sl/government-announces-partnership-to-integrate-energy-and-telecommunications-infrastructure-reduce-connectivity-costs-and-expand-digital-access/',
    pubDate: 'November 19, 2026',
    summary: "At WAIIS 2026, Sierra Leone launched a coordinated energy-telecom infrastructure partnership pairing clean power buildouts with fiber and tower expansion to lower operating costs and reach off-grid communities.",
    keyFacts: [
      "Diesel generator dependency accounts for a major share of mobile tower operating expenses in Sierra Leone.",
      "Co-locating solar mini-grids and LiFePO4 battery storage with telecom sites cuts downtime and tower fuel burn.",
      "Enables rural schools, clinics, and off-grid businesses to access affordable broadband.",
      "Pure-sine-wave hybrid power reduces surge damage to routers, servers, and base-station radios."
    ],
    suggestedAngle: "Show how pairing solar hybrid energy with telecom expansion lowers rural broadband costs and protects electronics from power spikes.",
    writingPrompt: "Write a detailed engineering and policy feature on Sierra Leone's announcement integrating energy and telecommunications infrastructure to cut connectivity costs. Explain tower diesel displacement, solar-hybrid economics, and grid-spike hardware protection, keeping BridgeTech IT Services' viewpoint solely in the closing section before the references.",
    imageUrl: 'https://mocti.gov.sl/wp-content/uploads/2026/11/energy-telecommunications-master-plan-mou-waiis-2026.jpg',
    imageCaption: 'Official MoCTI photo: Officials unveil the integrated Energy and Telecommunications Master Plan MoU at WAIIS 2026.',
    sourceImages: [
      {
        url: 'https://mocti.gov.sl/wp-content/uploads/2026/11/energy-telecommunications-master-plan-mou-waiis-2026.jpg',
        caption: 'Official MoCTI photo: Energy and Telecommunications Master Plan MoU presentation at WAIIS 2026.',
      },
    ],
    isLive: false,
  },
  {
    id: 'mocti-cybercrime-security-raids',
    title: "Joint Security Raids Target International Cybercrime Network in Sierra Leone; 18 Arrested",
    suggestedBlogTitle: "Sierra Leone Cybercrime Crackdown: Security Forces Dismantle Suspected Network and What Local Businesses Must Learn",
    category: 'Cybersecurity & Enterprise',
    source: 'Ministry of Communication, Technology and Innovation (MoCTI)',
    sourceUrl: 'https://mocti.gov.sl/security-raids-target-suspected-international-cybercrime-network-18-arrested/',
    pubDate: 'October 28, 2026',
    summary: "Following coordinated intelligence and enforcement under Sierra Leone's cybersecurity framework, security forces raided suspected international cyber fraud hubs, arresting 18 suspects and detaining approximately 400 individuals.",
    keyFacts: [
      "Demonstrates stepped-up national enforcement alongside the Cyber Security and Crime Act 2021.",
      "Highlights rising sophistication of social engineering, SIM-box fraud, and business email scams.",
      "Businesses and NGOs in Freetown face growing exposure to phishing and compromised Wi-Fi routers.",
      "Two-factor authentication (2FA), endpoint protection, and encrypted offsite backups remain critical defenses."
    ],
    suggestedAngle: "Connect recent cybercrime enforcement actions to practical steps Freetown businesses and smartphone users should take against scams and account takeovers.",
    writingPrompt: "Write a deeply reported cybersecurity dossier examining Sierra Leone's security raids against suspected cybercrime rings as reported by MoCTI. Analyze fraud vectors, SIM/router security hygiene, 2FA, and corporate incident readiness, placing BridgeTech IT Services' practical advice solely at the closing section before the references.",
    imageUrl: 'https://mocti.gov.sl/wp-content/uploads/2026/10/security-raids-target-suspected-international-cybercrime-network-18-arrested-1.jpg',
    imageCaption: 'Official MoCTI photo: Cybersecurity enforcement update detailing operations against suspected cybercrime networks.',
    sourceImages: [
      {
        url: 'https://mocti.gov.sl/wp-content/uploads/2026/10/security-raids-target-suspected-international-cybercrime-network-18-arrested-1.jpg',
        caption: 'Official MoCTI photo: Press release briefing on joint cybersecurity enforcement raids in Sierra Leone.',
      },
    ],
    isLive: false,
  },
  {
    id: 'mocti-salpost-felei-techcity',
    title: "SALPOST & Felei TechCity Present Digital Logistics and Innovation Hub Proposals at WAIIS 2026",
    suggestedBlogTitle: "SALPOST & Felei TechCity Unveil Digital Commerce and Tech Park Investment Plans for Sierra Leone",
    category: 'FinTech & Payments',
    source: 'Ministry of Communication, Technology and Innovation (MoCTI)',
    sourceUrl: 'https://mocti.gov.sl/salpost-and-felei-techcity-present-investment-proposals-at-waiis-2026-pre-summit/',
    pubDate: 'November 20, 2026',
    summary: "SALPOST and Felei TechCity pitched digital postal-logistics modernization and dedicated tech-park infrastructure at the WAIIS 2026 pre-summit to support e-commerce, mobile payments, and tech startups across Sierra Leone.",
    keyFacts: [
      "Transforms SALPOST branches into digital delivery, e-commerce fulfillment, and citizen service points.",
      "Felei TechCity creates serviced workspace, high-speed fiber, and startup incubation capacity.",
      "Supports growing mobile-money checkout ecosystems for local Freetown and provincial merchants.",
      "Connects physical parcel logistics with Sierra Leone's expanding cashless retail sector."
    ],
    suggestedAngle: "Explain how modernizing national parcel logistics and building Felei TechCity boosts e-commerce and tech entrepreneurship in Sierra Leone.",
    writingPrompt: "Write an analytical feature on the investment proposals presented by SALPOST and Felei TechCity at the WAIIS 2026 pre-summit. Cover digital addressing, e-commerce fulfillment, mobile payment integration, and startup incubation in Sierra Leone, keeping BridgeTech IT Services' viewpoint strictly in the closing section before the references.",
    imageUrl: 'https://mocti.gov.sl/wp-content/uploads/2026/11/salpost-felei-techcity-waiis-2026-presentation.jpg',
    imageCaption: 'Official MoCTI photo: SALPOST and Felei TechCity leadership presenting digital commerce investment proposals at WAIIS 2026.',
    sourceImages: [
      {
        url: 'https://mocti.gov.sl/wp-content/uploads/2026/11/salpost-felei-techcity-waiis-2026-presentation.jpg',
        caption: 'Official MoCTI photo: Presentation by SALPOST and Felei TechCity at WAIIS 2026 Pre-Summit.',
      },
    ],
    isLive: false,
  },
  {
    id: 'mocti-sl-domain-governance',
    title: "MoCTI Establishes Stakeholder Working Group to Guide Transfer of Sierra Leone's .SL Internet Domain",
    suggestedBlogTitle: "Bringing Home .SL: How MoCTI's Working Group Will Modernize Sierra Leone's Official Internet Domain",
    category: 'Digital Governance & MoCTI',
    source: 'Ministry of Communication, Technology and Innovation (MoCTI)',
    sourceUrl: 'https://mocti.gov.sl/mocti-establishes-sl-stakeholder-working-group-to-guide-transfer-of-sierra/',
    pubDate: 'November 10, 2026',
    summary: "MoCTI convened telecom operators, universities, banks, and local developers into a Stakeholder Working Group to transition Sierra Leone's country-code top-level domain (.sl) to modern, accessible local governance.",
    keyFacts: [
      "Simplifies registering .sl, .com.sl, .org.sl, and .edu.sl domains for Sierra Leonean startups and institutions.",
      "Introduces transparent DNS security (DNSSEC) and automated registrar workflows.",
      "Keeps sovereign digital infrastructure governance anchored inside Sierra Leone.",
      "Boosts trust and local search visibility for Freetown and provincial businesses online."
    ],
    suggestedAngle: "Explain what bringing .sl domain management under modernized local governance means for Sierra Leonean SMEs, developers, and institutions.",
    writingPrompt: "Write a clear technical and policy article explaining MoCTI's .SL Stakeholder Working Group and the modernization of Sierra Leone's country-code domain (.sl). Cover registrar automation, DNSSEC resilience, and why local .sl branding matters for startups and businesses, reserving BridgeTech IT Services' note exclusively for the closing section before the references.",
    imageUrl: 'https://mocti.gov.sl/wp-content/uploads/2026/11/mocti-establishes-sl-stakeholder-working-group-to-guide-transfer-of-sierra-1.jpg',
    imageCaption: 'Official MoCTI photo: .SL Stakeholder Working Group convened in Freetown to modernize national domain governance.',
    sourceImages: [
      {
        url: 'https://mocti.gov.sl/wp-content/uploads/2026/11/mocti-establishes-sl-stakeholder-working-group-to-guide-transfer-of-sierra-1.jpg',
        caption: 'Official MoCTI photo: .SL internet domain working group meeting hosted by MoCTI.',
      },
    ],
    isLive: false,
  },
  {
    id: 'mocti-learn2earn-youth-cohort',
    title: "Learn2Earn Program Trains 120 Sierra Leonean Youth in Cohort 4 Digital & Technical Skills",
    suggestedBlogTitle: "Inside Cohort 4 of Sierra Leone's Learn2Earn Tech Program: Training 120 Young Digital Builders",
    category: 'Startups & Youth STEM',
    source: 'Ministry of Communication, Technology and Innovation (MoCTI)',
    sourceUrl: 'https://mocti.gov.sl/learn2earn-now-training-120-young-people-as-cohort-4-begins/',
    pubDate: 'October 25, 2026',
    summary: "Cohort 4 of the Learn2Earn digital skills initiative has kicked off with 120 young Sierra Leoneans receiving hands-on instruction in software skills, digital entrepreneurship, and technical employability.",
    keyFacts: [
      "Equips 120 youth participants in Cohort 4 with market-ready software and digital productivity skills.",
      "Bridges the gap between classroom education and remote freelance or local ICT enterprise work.",
      "Expands gender inclusion and practical tech mentorship across Freetown and partner hubs.",
      "Supports demand for skilled developers, hardware technicians, and IT support specialists."
    ],
    suggestedAngle: "Highlight real career pathways emerging from Learn2Earn Cohort 4 and what employers look for in young Sierra Leonean tech graduates.",
    writingPrompt: "Write an engaging feature on Cohort 4 of Sierra Leone's Learn2Earn program training 120 youth in digital skills as announced by MoCTI. Examine curriculum priorities, freelance/local job readiness, and youth tech entrepreneurship, keeping BridgeTech IT Services' perspective solely in the closing section before the references.",
    imageUrl: 'https://mocti.gov.sl/wp-content/uploads/2026/10/learn2earn-now-training-120-young-people-as-cohort-4-begins-1.jpg',
    imageCaption: 'Official MoCTI photo: Cohort 4 participants attending the Learn2Earn digital skills launch in Sierra Leone.',
    sourceImages: [
      {
        url: 'https://mocti.gov.sl/wp-content/uploads/2026/10/learn2earn-now-training-120-young-people-as-cohort-4-begins-1.jpg',
        caption: 'Official MoCTI photo: Learn2Earn Cohort 4 training cohort opening session.',
      },
    ],
    isLive: false,
  },
  {
    id: 'ncra-mocti-digital-governance-mou',
    title: "NCRA & MoCTI Digital Governance MoU: Integrating National Digital ID with Public Data Systems",
    suggestedBlogTitle: "How Sierra Leone's NCRA & MoCTI Data Exchange Agreement Powers Digital ID Across Banking and GovTech",
    category: 'Digital Governance & MoCTI',
    source: 'National Civil Registration Authority (NCRA)',
    sourceUrl: 'https://ncra.gov.sl/ncra-and-mocti-sign-a-landmark-digital-governance-mou/',
    pubDate: 'November 08, 2026',
    summary: "The National Civil Registration Authority (NCRA) and MoCTI partnered on a digital governance and data exchange layer connecting biometric National Identification Numbers (NIN) with banking KYC, SIM verification, and e-government portals.",
    keyFacts: [
      "Biometric National ID cards feature high-security chip integration and QR verification.",
      "Reduces identity fraud and speeds up bank/mobile-money KYC onboarding across Sierra Leone.",
      "Connects public registries through a standardized national data exchange layer.",
      "Reinforces strict privacy and cybersecurity controls over citizen records."
    ],
    suggestedAngle: "Explain how NCRA-MoCTI data exchange streamlines SIM verification, mobile banking KYC, and secure digital identity across Sierra Leone.",
    writingPrompt: "Write a clear educational article on the NCRA and MoCTI digital governance MoU and national data exchange architecture in Sierra Leone. Outline biometric NIN verification, e-KYC efficiency for fintechs/banks, and data privacy safeguards, placing BridgeTech IT Services' viewpoint solely in the closing section before the source card.",
    imageUrl: 'https://ncra.gov.sl/wp-content/uploads/2024/05/Min-and-DG.jpg',
    imageCaption: 'Official NCRA photo: NCRA Director General and MoCTI Minister Salima Monorma Bah signing the digital governance MoU.',
    sourceImages: [
      {
        url: 'https://ncra.gov.sl/wp-content/uploads/2024/05/Min-and-DG.jpg',
        caption: 'Official NCRA photo: MoCTI Minister Salima Bah and NCRA leadership at the digital governance MoU signing.',
      },
    ],
    isLive: false,
  },
];

/**
 * Clean XML text
 */
function cleanXmlText(text: string): string {
  if (!text) return '';
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

/**
 * Categorize a news item based on headline and snippet keywords
 */
function categorizeNewsItem(title: string, snippet: string): SierraLeoneTechTopic['category'] {
  const combined = `${title} ${snippet}`.toLowerCase();
  
  if (combined.includes('unique group') || combined.includes('assembly') || combined.includes('hardware') || combined.includes('laptop') || combined.includes('smartphone') || combined.includes('electronics')) {
    return 'Hardware & Assembly';
  }
  if (combined.includes('mocti') || combined.includes('salima bah') || combined.includes('government') || combined.includes('ministry') || combined.includes('president bio') || combined.includes('parliament') || combined.includes('policy') || combined.includes('ncra')) {
    return 'Digital Governance & MoCTI';
  }
  if (combined.includes('natca') || combined.includes('telecom') || combined.includes('fiber') || combined.includes('cable') || combined.includes('4g') || combined.includes('5g') || combined.includes('starlink') || combined.includes('satellite') || combined.includes('broadband') || combined.includes('orange') || combined.includes('africell') || combined.includes('qcell')) {
    return 'Telecom & 4G/5G';
  }
  if (combined.includes('money') || combined.includes('fintech') || combined.includes('bank') || combined.includes('wallet') || combined.includes('payment') || combined.includes('afrimoney') || combined.includes('cashless')) {
    return 'FinTech & Payments';
  }
  if (combined.includes('cyber') || combined.includes('security') || combined.includes('csirt') || combined.includes('hack') || combined.includes('ransomware') || combined.includes('virus') || combined.includes('malware')) {
    return 'Cybersecurity & Enterprise';
  }
  if (combined.includes('solar') || combined.includes('power') || combined.includes('energy') || combined.includes('grid') || combined.includes('green') || combined.includes('battery') || combined.includes('inverter')) {
    return 'Green Tech & Power';
  }
  return 'Startups & Youth STEM';
}

/**
 * Resolve Google News RSS redirect URLs (`news.google.com/rss/articles/...`)
 * to the actual publisher article URL via Google News batchexecute RPC.
 */
export async function resolveGoogleNewsUrl(sourceUrl: string): Promise<string> {
  if (!sourceUrl || !sourceUrl.includes('news.google.com/')) {
    return sourceUrl;
  }

  try {
    const res = await fetch(sourceUrl, {
      signal: AbortSignal.timeout(4500),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });
    const html = await res.text();

    const sgMatch = html.match(/data-n-a-sg="([^"]+)"/);
    const tsMatch = html.match(/data-n-a-ts="([^"]+)"/);
    const idMatch = sourceUrl.match(/articles\/([^?]+)/);

    if (!sgMatch || !tsMatch || !idMatch) {
      return sourceUrl;
    }

    const payload = JSON.stringify([
      [
        [
          'Fbv4je',
          JSON.stringify([
            'garturlreq',
            [
              ['X', 'X', ['X', 'X'], null, null, 1, 1, 'US:en', null, 1, null, null, null, null, null, 0, 1],
              'X',
              'X',
              1,
              [1, 1, 1],
              1,
              1,
              null,
              0,
              0,
              null,
              0,
            ],
            idMatch[1],
            Number(tsMatch[1]),
            sgMatch[1],
          ]),
          null,
          'generic',
        ],
      ],
    ]);

    const bRes = await fetch('https://news.google.com/_/DotsSplashUi/data/batchexecute', {
      signal: AbortSignal.timeout(3500),
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36',
      },
      body: 'f.req=' + encodeURIComponent(payload),
    });

    const bText = await bRes.text();
    const line = bText.split('\n').find((l) => l.includes('garturlres'));
    if (!line) return sourceUrl;

    const outer = JSON.parse(line);
    const inner = JSON.parse(outer[0][2]);
    return typeof inner[1] === 'string' && inner[1].startsWith('http') ? inner[1] : sourceUrl;
  } catch {
    return sourceUrl;
  }
}

export interface FallbackImageSpec {
  id: string;
  url: string;
  caption: string;
  altText: string;
}

/**
 * Verify that a candidate remote image URL actually responds with HTTP 2xx and an image Content-Type.
 * Fast-paths first-party site assets to avoid unnecessary self-fetch round-trips.
 */
export async function verifyReachableImageUrl(url: string, refererUrl?: string): Promise<boolean> {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  if (/^https:\/\/(?:www\.)?itservicesfreetown\.com\//i.test(url)) return true;

  const probe = async (method: 'HEAD' | 'GET', headers: Record<string, string>): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2400);
    try {
      return await fetch(url, {
        method,
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          ...(refererUrl ? { Referer: refererUrl } : {}),
          ...headers,
        },
        redirect: 'follow',
      });
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    let res = await probe('HEAD', {});
    if (res.status === 405 || res.status === 403 || res.status === 501) {
      res = await probe('GET', { Range: 'bytes=0-0' });
    }
    if (!res.ok) return false;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    return contentType.startsWith('image/');
  } catch {
    return false;
  }
}

/**
 * Unified, verified HTTP-200 category image fallbacks shared by Storyline Finder & AI Story Investigator.
 */
export function getCategoryFallbackImages(categoryOrTopic: string): FallbackImageSpec[] {
  const lower = categoryOrTopic.toLowerCase();

  if (
    lower.includes('fintech') ||
    lower.includes('orange money') ||
    lower.includes('afrimoney') ||
    lower.includes('payment') ||
    lower.includes('wallet') ||
    lower.includes('cashless') ||
    lower.includes('bank')
  ) {
    return [
      {
        id: 'mobile-money-retail',
        url: 'https://images.unsplash.com/photo-1556742044-3c52d6e88c62?auto=format&fit=crop&w=1200&q=80',
        caption: 'Mobile wallet transaction and digital point-of-sale checkout accelerating cashless commerce.',
        altText: 'Digital mobile payment transaction on smartphone screen in retail store',
      },
      {
        id: 'fintech-card-terminal',
        url: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=1200&q=80',
        caption: 'Contactless digital payments and secure fintech payment gateway infrastructure.',
        altText: 'Contactless mobile payment and digital checkout terminal',
      },
    ];
  }

  if (
    lower.includes('hardware') ||
    lower.includes('assembly') ||
    lower.includes('repair') ||
    lower.includes('screen') ||
    lower.includes('motherboard') ||
    lower.includes('laptop') ||
    lower.includes('smartphone') ||
    lower.includes('solder')
  ) {
    return [
      {
        id: 'hardware-assembly-line',
        url: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=80',
        caption: 'Precision electronics assembly line and component diagnostics testing.',
        altText: 'Technician assembling and testing electronic circuit hardware',
      },
      {
        id: 'bridgetech-motherboard-bench',
        url: 'https://www.itservicesfreetown.com/assets/images/slider/motherboard-repair.jpg',
        caption: 'Precision hardware diagnostics and motherboard micro-soldering at BridgeTech IT Services standards in Freetown.',
        altText: 'Technician performing motherboard diagnostics and repair at BridgeTech IT Services',
      },
    ];
  }

  if (
    lower.includes('fiber') ||
    lower.includes('telecom') ||
    lower.includes('natca') ||
    lower.includes('cable') ||
    lower.includes('subsea') ||
    lower.includes('broadband') ||
    lower.includes('4g') ||
    lower.includes('5g') ||
    lower.includes('sierratel') ||
    lower.includes('africell')
  ) {
    return [
      {
        id: 'fiber-optic-splicing',
        url: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=1200&q=80',
        caption: 'High-speed terrestrial fiber optic data cables and transmission switching hardware.',
        altText: 'Fiber optic communication cables in telecommunications exchange',
      },
      {
        id: 'core-telecom-rack',
        url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
        caption: 'Core telecom routing and optical network switching infrastructure.',
        altText: 'Network switching racks and enterprise telecom servers',
      },
    ];
  }

  if (lower.includes('starlink') || lower.includes('satellite')) {
    return [
      {
        id: 'satellite-broadband-dish',
        url: 'https://images.unsplash.com/photo-1516849841032-87cbac4d88f7?auto=format&fit=crop&w=1200&q=80',
        caption: 'Satellite communication array supporting off-grid high-speed broadband connectivity.',
        altText: 'Satellite communication infrastructure for broadband internet',
      },
      {
        id: 'network-home-office',
        url: 'https://www.itservicesfreetown.com/assets/images/ai-generated/ai_home_office_network.jpg',
        caption: 'Enterprise WAN failover and local Wi-Fi network distribution in Freetown.',
        altText: 'Enterprise router and local network distribution setup',
      },
    ];
  }

  if (
    lower.includes('cyber') ||
    lower.includes('security') ||
    lower.includes('csirt') ||
    lower.includes('nc3') ||
    lower.includes('ransomware') ||
    lower.includes('data center') ||
    lower.includes('embassy')
  ) {
    return [
      {
        id: 'cybersecurity-monitoring-center',
        url: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1200&q=80',
        caption: 'Network security monitoring, intrusion detection, and enterprise cyber defense.',
        altText: 'Cybersecurity monitoring dashboard and network defense system',
      },
      {
        id: 'enterprise-server-rack',
        url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
        caption: 'Enterprise server hardware racks with redundant power and hardware firewall switches.',
        altText: 'Server room data center equipment with illuminated network switches',
      },
    ];
  }

  if (
    lower.includes('solar') ||
    lower.includes('power') ||
    lower.includes('green') ||
    lower.includes('energy') ||
    lower.includes('inverter') ||
    lower.includes('battery')
  ) {
    return [
      {
        id: 'solar-hybrid-installation',
        url: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=1200&q=80',
        caption: 'Solar photovoltaic arrays providing clean, uninterrupted power to IT and telecom equipment.',
        altText: 'Commercial solar panels installed for clean technology power generation',
      },
      {
        id: 'telecom-network-hardware',
        url: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
        caption: 'Uninterrupted enterprise server and network equipment protected by clean hybrid power.',
        altText: 'Enterprise server rack powered by clean backup energy',
      },
    ];
  }

  if (
    lower.includes('governance') ||
    lower.includes('mocti') ||
    lower.includes('policy') ||
    lower.includes('ncra') ||
    lower.includes('identity') ||
    lower.includes('nin')
  ) {
    return [
      {
        id: 'digital-governance-network',
        url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
        caption: 'Digital connectivity and public network infrastructure powering national services.',
        altText: 'Digital connectivity network interconnecting public infrastructure',
      },
      {
        id: 'digital-identity-office',
        url: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1200&q=80',
        caption: 'Digital transformation strategy, biometric systems, and institutional governance.',
        altText: 'Technology leadership team reviewing digital transformation systems',
      },
    ];
  }

  if (lower.includes('startup') || lower.includes('stem') || lower.includes('youth') || lower.includes('coding')) {
    return [
      {
        id: 'youth-coding-bootcamp',
        url: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80',
        caption: 'Young technology professionals collaborating on software engineering and STEM training.',
        altText: 'Software engineers collaborating at a coding workshop',
      },
      {
        id: 'tech-team-collaboration',
        url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
        caption: 'Digital innovation and startup collaboration in modern tech workspaces.',
        altText: 'Team of tech professionals collaborating in a modern workspace',
      },
    ];
  }

  return [
    {
      id: 'digital-innovation-africa',
      url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
      caption: 'Technology professionals collaborating on modern digital systems and IT services.',
      altText: 'Team of tech professionals collaborating in a modern workspace',
    },
    {
      id: 'bridgetech-service-bench',
      url: 'https://www.itservicesfreetown.com/assets/images/slider/slide-2-technician-repair-bench.jpg',
      caption: 'BridgeTech IT Services hardware repair and diagnostics workshop in Freetown, Sierra Leone.',
      altText: 'BridgeTech IT Services technician bench in Freetown',
    },
  ];
}

export interface SourcePhotoCandidate {
  url: string;
  caption?: string;
  altText?: string;
}

export interface ExtractedSourceDetails {
  images: SourcePhotoCandidate[];
  excerpt?: string;
  paragraphs: string[];
  title?: string;
}

const IMAGE_NOISE_PATTERN =
  /(?:^|[\/_.-])(favicon|avatar|badge|pixel|1x1|blank|placeholder|spinner|doubleclick|googlesyndication|adservice|advert|banner[-_]?ad|share[-_]?(?:btn|icon|button)|social[-_]?(?:icon|bar|share)|fb\.png|x\.png|yt\.png|rss\.png|twitter\.png|linkedin\.png|whatsapp|emoji|smilies|gravatar|site[-_]?logo|header[-_]?logo)(?:[\/_.-]|$)/i;
const TINY_THUMB_PATTERN = /(?:-(?:1[0-4]\d|[5-9]\d)x(?:1[0-4]\d|[5-9]\d)\b|[?&](?:w|width)=(?:[1-9]\d|1\d\d)\b)/i;

function pickLargestFromSrcset(srcset: string): string | null {
  const parts = srcset
    .split(',')
    .map((part) => {
      const tokens = part.trim().split(/\s+/);
      const urlPart = tokens[0] || '';
      const widthMatch = tokens[1]?.match(/^(\d+)w$/i);
      return { url: urlPart, width: widthMatch ? Number(widthMatch[1]) : 0 };
    })
    .filter((entry) => entry.url && !entry.url.startsWith('data:'));

  if (parts.length === 0) return null;
  parts.sort((a, b) => b.width - a.width);
  return parts[0].url;
}

function normalizeCandidateImageUrl(
  rawCandidate: string,
  baseUrl: string,
  allowEditorialLogo = false
): string | null {
  let absUrl = rawCandidate.trim().replace(/&amp;/g, '&');
  if (!absUrl || absUrl.startsWith('data:') || absUrl.startsWith('blob:')) return null;
  try {
    absUrl = new URL(absUrl, baseUrl).href;
  } catch {
    return null;
  }
  if (
    !/^https?:\/\//i.test(absUrl) ||
    IMAGE_NOISE_PATTERN.test(absUrl) ||
    (!allowEditorialLogo && /(?:^|[\/_.-])logo(?:[\/_.-]|$)/i.test(absUrl)) ||
    TINY_THUMB_PATTERN.test(absUrl) ||
    /\.(?:svg|ico|gif)(?:\?|$)/i.test(absUrl)
  ) {
    return null;
  }
  return absUrl;
}

function extractArticleProse(htmlChunk: string, maxChars = 4500): { excerpt?: string; paragraphs: string[] } {
  const stripped = htmlChunk
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<(?:nav|aside|footer|header|form|svg)[\s\S]*?<\/(?:nav|aside|footer|header|form|svg)>/gi, ' ');

  const blockMatches = stripped.match(/<(?:p|li|blockquote|h2|h3)\b[^>]*>[\s\S]*?<\/(?:p|li|blockquote|h2|h3)>/gi) || [];
  const paragraphs: string[] = [];
  const seen = new Set<string>();
  let totalLen = 0;

  for (const block of blockMatches) {
    const clean = cleanXmlText(block.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    if (clean.length < 40) continue;
    if (/^(?:cookie|subscribe|sign up|follow us|copyright|all rights reserved|read also|related)/i.test(clean)) continue;
    const key = clean.slice(0, 60).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    paragraphs.push(clean);
    totalLen += clean.length + 1;
    if (totalLen >= maxChars) break;
  }

  return {
    excerpt: paragraphs.length > 0 ? paragraphs.join('\n').slice(0, maxChars) : undefined,
    paragraphs,
  };
}

/**
 * Fallback to WordPress JSON REST API when direct HTML returns 403/401/bot-challenge.
 */
async function tryWordPressRestFallback(articleUrl: string): Promise<ExtractedSourceDetails | null> {
  try {
    const parsed = new URL(articleUrl);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const slug = segments[segments.length - 1];
    if (!slug || slug.length < 3) return null;

    const apiUrl = `${parsed.origin}/wp-json/wp/v2/posts?slug=${encodeURIComponent(slug)}&_embed`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3200);
    const res = await fetch(apiUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'application/json',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const posts = await res.json();
    const post = Array.isArray(posts) ? posts[0] : null;
    if (!post) return null;

    const hostname = parsed.hostname.replace(/^www\./, '');
    const title = post.title?.rendered ? cleanXmlText(post.title.rendered.replace(/<[^>]+>/g, '')) : undefined;
    const candidates: Array<{ url: string; caption?: string }> = [];

    const featured = post._embedded?.['wp:featuredmedia']?.[0];
    if (featured?.source_url) {
      const normalized = normalizeCandidateImageUrl(featured.source_url, articleUrl);
      if (normalized) {
        candidates.push({
          url: normalized,
          caption: featured.caption?.rendered
            ? cleanXmlText(featured.caption.rendered.replace(/<[^>]+>/g, ''))
            : `Original source photo (${hostname}): ${title || 'Featured photograph'}`,
        });
      }
    }

    const contentHtml = post.content?.rendered || '';
    const wpImgRegex = /<img[^>]+(?:data-src|src)=["']([^"']+)["'][^>]*>/gi;
    let wpImgMatch: RegExpExecArray | null;
    while ((wpImgMatch = wpImgRegex.exec(contentHtml)) !== null) {
      const normalized = normalizeCandidateImageUrl(wpImgMatch[1], articleUrl);
      if (normalized && !candidates.some((c) => c.url === normalized)) {
        candidates.push({
          url: normalized,
          caption: `Original source photo (${hostname}): ${title || 'Article photograph'}`,
        });
      }
    }

    const checks = await Promise.all(
      candidates.slice(0, 6).map(async (c) => ({
        candidate: c,
        ok: await verifyReachableImageUrl(c.url, articleUrl),
      }))
    );

    const images = checks
      .filter((x) => x.ok)
      .slice(0, 5)
      .map((x) => ({
        url: x.candidate.url,
        caption: x.candidate.caption,
        altText: title || 'Original source photograph',
      }));

    const { excerpt, paragraphs } = extractArticleProse(contentHtml, 4500);
    return { images, excerpt, paragraphs, title };
  } catch {
    return null;
  }
}

/**
 * Extract multiple real source photos (up to 5) AND deep article prose from a resolved publisher article URL.
 */
export async function extractSourceArticleDetails(url: string): Promise<ExtractedSourceDetails> {
  if (!url || !url.startsWith('http') || url.includes('news.google.com')) {
    return { images: [], paragraphs: [] };
  }

  try {
    const parsedUrl = new URL(url);
    if (!parsedUrl.pathname || parsedUrl.pathname === '/') {
      return { images: [], paragraphs: [] };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
    });
    clearTimeout(timer);

    if (!res.ok) {
      if (res.status === 403 || res.status === 401) {
        const wpFallback = await tryWordPressRestFallback(url);
        if (wpFallback) return wpFallback;
      }
      return { images: [], paragraphs: [] };
    }

    const html = await res.text();
    const hostname = parsedUrl.hostname.replace(/^www\./, '');
    const ogTitle =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i) ||
      html.match(/<title>([^<]+)<\/title>/i);
    const cleanTitle = ogTitle ? cleanXmlText(ogTitle[1]) : undefined;

    const candidates: Array<{ url: string; caption?: string; altText?: string }> = [];
    const seenUrls = new Set<string>();

    const pushCandidate = (rawImgUrl: string, caption?: string, altText?: string, allowEditorialLogo = false) => {
      const absUrl = normalizeCandidateImageUrl(rawImgUrl, url, allowEditorialLogo);
      if (!absUrl || seenUrls.has(absUrl)) return;
      seenUrls.add(absUrl);
      candidates.push({
        url: absUrl,
        caption: caption || (cleanTitle ? `Original source photo (${hostname}): ${cleanTitle}` : `Original source photo (${hostname})`),
        altText: altText || cleanTitle || 'Original source photograph',
      });
    };

    // 1. OpenGraph & Twitter meta images (allow publisher editorial hero images even if filename includes brand logo)
    const metaPatterns = [
      /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i,
      /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
    ];
    for (const pat of metaPatterns) {
      const m = html.match(pat);
      if (m && m[1]) pushCandidate(m[1], undefined, undefined, true);
    }

    // 2. JSON-LD schema images (handles strings, objects, and arrays of photos)
    const jsonLdMatches = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
    for (const block of jsonLdMatches) {
      try {
        const parsed = JSON.parse(block.replace(/<script[^>]*>|<\/script>/gi, ''));
        const items = Array.isArray(parsed) ? parsed : [parsed];
        for (const obj of items) {
          const imgs = Array.isArray(obj?.image) ? obj.image : obj?.image ? [obj.image] : [];
          for (const entry of imgs) {
            const u = typeof entry === 'string' ? entry : entry?.url;
            if (typeof u === 'string') pushCandidate(u);
          }
          if (typeof obj?.thumbnailUrl === 'string') pushCandidate(obj.thumbnailUrl);
        }
      } catch {}
    }

    // 3. Featured & inline content photos strictly inside the article container (ignoring sidebar/nav/footer/related widgets)
    const containerMatch =
      html.match(/<article\b[\s\S]*?<\/article>/i) ||
      html.match(/<div[^>]+class=["'][^"']*(?:entry-content|post-content|article-content|td-post-content|single-post-content|node__content)[^"']*["'][^>]*>[\s\S]*?<\/div>\s*(?:<\/div>|<footer|<aside|<div[^>]+class=["'][^"']*(?:related|share|comment))/i) ||
      html.match(/<main\b[\s\S]*?<\/main>/i);

    const articleScope = (containerMatch ? containerMatch[0] : html)
      .replace(/<(?:aside|nav|footer|script|style)[\s\S]*?<\/(?:aside|nav|footer|script|style)>/gi, ' ')
      .replace(/<div[^>]+class=["'][^"']*(?:related|recommended|popular-posts|trending|sidebar|comments|author-box)[^"']*["'][\s\S]*?<\/div>/gi, ' ');

    const wpMatch = html.match(
      /<img[^>]+class=["'][^"']*(?:wp-post-image|featured-image|entry-thumb|hero-image|post-thumbnail)[^"']*["'][^>]+(?:data-full-src|data-original|data-lazy-src|data-src|src)=["']([^"']+)["']/i
    );
    if (wpMatch && wpMatch[1]) pushCandidate(wpMatch[1]);

    // Extract ALL inline article <img> tags (supporting lazy-loaded data-src, data-lazy-src, data-original, srcset, and src)
    const figureRegex = /<figure\b[\s\S]*?<\/figure>/gi;
    let figMatch: RegExpExecArray | null;
    while ((figMatch = figureRegex.exec(articleScope)) !== null) {
      const figHtml = figMatch[0];
      const capMatch = figHtml.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
      const figCaption = capMatch ? cleanXmlText(capMatch[1].replace(/<[^>]+>/g, ' ').trim()) : undefined;
      const altMatch = figHtml.match(/\balt=["']([^"']+)["']/i);
      const imgUrlMatch =
        figHtml.match(/\b(?:data-full-src|data-original|data-lazy-src|data-src)=["']([^"']+)["']/i) ||
        figHtml.match(/\bsrc=["']([^"']+)["']/i);
      const srcsetMatch = figHtml.match(/\b(?:data-srcset|srcset)=["']([^"']+)["']/i);
      const chosen = (srcsetMatch && pickLargestFromSrcset(srcsetMatch[1])) || imgUrlMatch?.[1];
      if (chosen) {
        pushCandidate(chosen, figCaption ? `${figCaption} (${hostname})` : undefined, altMatch?.[1]);
      }
    }

    const inlineImgRegex = /<img\b([^>]+)>/gi;
    let imgTagMatch: RegExpExecArray | null;
    while ((imgTagMatch = inlineImgRegex.exec(articleScope)) !== null) {
      const attrs = imgTagMatch[1];
      const altMatch = attrs.match(/\balt=["']([^"']+)["']/i);
      const srcsetMatch = attrs.match(/\b(?:data-srcset|srcset)=["']([^"']+)["']/i);
      const lazyMatch = attrs.match(/\b(?:data-full-src|data-original|data-lazy-src|data-src)=["']([^"']+)["']/i);
      const srcMatch = attrs.match(/\bsrc=["']([^"']+)["']/i);
      const chosen =
        (srcsetMatch && pickLargestFromSrcset(srcsetMatch[1])) ||
        lazyMatch?.[1] ||
        srcMatch?.[1];
      if (chosen) {
        pushCandidate(
          chosen,
          altMatch?.[1] ? `${cleanXmlText(altMatch[1])} (${hostname})` : undefined,
          altMatch?.[1] ? cleanXmlText(altMatch[1]) : undefined
        );
      }
    }

    // Verify top candidates in parallel (upgrade http:// -> https:// when reachable to avoid mixed content)
    const verifiedChecks = await Promise.all(
      candidates.slice(0, 8).map(async (c) => {
        if (c.url.startsWith('http://')) {
          const httpsUrl = `https://${c.url.slice(7)}`;
          if (await verifyReachableImageUrl(httpsUrl, url)) {
            return { candidate: { ...c, url: httpsUrl }, ok: true };
          }
        }
        return {
          candidate: c,
          ok: await verifyReachableImageUrl(c.url, url),
        };
      })
    );

    const images = verifiedChecks
      .filter((entry) => entry.ok)
      .slice(0, 5)
      .map((entry) => entry.candidate);

    const prose = extractArticleProse(articleScope, 4500);
    return {
      images,
      excerpt: prose.excerpt,
      paragraphs: prose.paragraphs,
      title: cleanTitle,
    };
  } catch {
    return { images: [], paragraphs: [] };
  }
}

/**
 * Extract the primary original article photo directly from a resolved publisher webpage
 */
export async function extractPrimarySourcePhoto(
  url: string
): Promise<{ url: string; caption?: string } | null> {
  const details = await extractSourceArticleDetails(url);
  if (details.images.length === 0) return null;
  return { url: details.images[0].url, caption: details.images[0].caption };
}

const STOP_WORDS = new Set([
  'about', 'after', 'also', 'and', 'are', 'been', 'being', 'between', 'bridgetech',
  'could', 'digital', 'ecosystem', 'for', 'freetown', 'from', 'have', 'here', 'how',
  'into', 'its', 'leone', 'means', 'more', 'most', 'national', 'news', 'over',
  'report', 'sierra', 'story', 'tech', 'technology', 'that', 'their', 'them', 'this',
  'what', 'when', 'where', 'which', 'while', 'will', 'with', 'your',
]);

function normalizeTitleText(input: string): string {
  return input
    .toLowerCase()
    .replace(/&amp;/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function significantTokens(input: string): string[] {
  return normalizeTitleText(input)
    .split(' ')
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
}

function normalizeUrlForComparison(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.pathname || parsed.pathname === '/') return null;
    return `${parsed.hostname.replace(/^www\./, '').toLowerCase()}${parsed.pathname.replace(/\/$/, '').toLowerCase()}`;
  } catch {
    return null;
  }
}

export interface PublishedPostRef {
  title: string;
  content?: string;
}

/**
 * Filters out any news topic whose story/URL/headline has already been published on the blog.
 */
export function filterUnpublishedTopics(
  topics: SierraLeoneTechTopic[],
  publishedPosts: PublishedPostRef[]
): { unpublished: SierraLeoneTechTopic[]; removedCount: number } {
  if (!publishedPosts.length) {
    return { unpublished: topics, removedCount: 0 };
  }

  const publishedEntries = publishedPosts.map((post) => {
    const normTitle = normalizeTitleText(post.title || '');
    const tokens = new Set(significantTokens(post.title || ''));
    const urlsInContent = new Set<string>();
    const rawContent = post.content || '';
    const matches = rawContent.match(/https?:\/\/[^\s"'<>)]+/gi) || [];
    for (const u of matches) {
      const normalized = normalizeUrlForComparison(u);
      if (normalized) urlsInContent.add(normalized);
    }
    return { normTitle, tokens, urlsInContent };
  });

  const unpublished: SierraLeoneTechTopic[] = [];
  let removedCount = 0;

  for (const topic of topics) {
    const normTopicTitle = normalizeTitleText(topic.title || '');
    const normSuggestedTitle = normalizeTitleText(topic.suggestedBlogTitle || '');
    const topicUrl = normalizeUrlForComparison(topic.sourceUrl);
    const topicTokens = significantTokens(`${topic.title} ${topic.suggestedBlogTitle || ''}`);
    const uniqueTopicTokens = Array.from(new Set(topicTokens));

    const alreadyPublished = publishedEntries.some((pub) => {
      if (topicUrl && pub.urlsInContent.has(topicUrl)) return true;

      if (normTopicTitle.length >= 16 && pub.normTitle.includes(normTopicTitle)) return true;
      if (normSuggestedTitle.length >= 16 && pub.normTitle.includes(normSuggestedTitle)) return true;
      if (pub.normTitle.length >= 16 && (normTopicTitle.includes(pub.normTitle) || normSuggestedTitle.includes(pub.normTitle))) {
        return true;
      }

      if (uniqueTopicTokens.length >= 3 && pub.tokens.size >= 3) {
        let overlap = 0;
        for (const tok of uniqueTopicTokens) {
          if (pub.tokens.has(tok)) overlap++;
        }
        const denom = Math.min(uniqueTopicTokens.length, pub.tokens.size);
        if (overlap >= 3 && overlap / denom >= 0.55) {
          return true;
        }
      }

      return false;
    });

    if (alreadyPublished) {
      removedCount++;
    } else {
      unpublished.push(topic);
    }
  }

  return { unpublished, removedCount };
}

/**
 * Optionally uses Gemini or Groq (if configured) to generate focused live news search phrases for a topic.
 * Never fabricates news items; only refines query terms for Google News RSS lookup.
 */
async function expandTopicSearchQueryWithAI(topicQuery: string): Promise<string[]> {
  const clean = topicQuery.trim();
  if (!clean) return [];

  const geminiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_AI_KEY ||
    process.env.GOOGLE_API_KEY;
  const groqKey = process.env.GROQ_API_KEY || process.env.GROQ_KEY;

  const fallbackQueries = [
    `${clean} "Sierra Leone" OR Freetown`,
    `${clean} (technology OR tech OR mobile OR cyber OR telecom OR AI)`,
  ];

  const prompt = `Convert this tech blog search topic into 2 short, effective Google News search query strings (no explanations, JSON array of 2 strings only). Topic: "${clean}"`;

  try {
    if (groqKey) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(2200),
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          max_tokens: 120,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const raw = String(data.choices?.[0]?.message?.content || '').trim();
        const match = raw.match(/\[[\s\S]*\]/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (Array.isArray(parsed)) {
            const valid = parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 2).slice(0, 2);
            if (valid.length > 0) return Array.from(new Set([...valid, ...fallbackQueries])).slice(0, 3);
          }
        }
      }
    } else if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          signal: AbortSignal.timeout(2200),
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 120 },
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const raw = String(data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        const match = raw.match(/\[[\s\S]*\]/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (Array.isArray(parsed)) {
            const valid = parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 2).slice(0, 2);
            if (valid.length > 0) return Array.from(new Set([...valid, ...fallbackQueries])).slice(0, 3);
          }
        }
      }
    }
  } catch {
    // Non-fatal: use deterministic fallback queries
  }

  return fallbackQueries;
}

/**
 * Fetch live Sierra Leone & topic tech news from Google News RSS,
 * resolving publisher URLs and capturing multiple original photos & facts from each source.
 */
export async function fetchLiveGoogleNewsSL(searchQuery?: string, forceLive = false): Promise<SierraLeoneTechTopic[]> {
  try {
    const cleanQuery = searchQuery?.trim();
    const searchStrings = cleanQuery
      ? await expandTopicSearchQueryWithAI(cleanQuery)
      : [
          `("Sierra Leone" OR Freetown) AND (technology OR ICT OR digital OR telecom OR "MoCTI" OR "Salima Bah" OR smartphone OR fiber OR internet OR fintech OR cybersecurity)`,
          `("West Africa" OR "Sierra Leone") AND (mobile OR AI OR startup OR fintech OR internet OR laptop OR cybersecurity)`,
        ];

    const rawFeedItems: Array<{ titleMatch: string; linkMatch: string; pubDateStr: string; sourceName: string; rawDesc: string }> = [];
    const seenRawTitles = new Set<string>();

    await Promise.allSettled(
      searchStrings.map(async (qStr) => {
        const feedUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(qStr)}&hl=en-US&gl=US&ceid=US:en`;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4500);
        try {
          const fetchOptions: RequestInit & { next?: { revalidate: number } } = {
            signal: controller.signal,
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
            },
            ...(forceLive || cleanQuery ? { cache: 'no-store' as const } : { next: { revalidate: 3600 } }),
          };
          const res = await fetch(feedUrl, fetchOptions);
          if (!res.ok) return;
          const xml = await res.text();
          const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
          for (const itemXml of itemMatches.slice(0, 8)) {
            const titleM = itemXml.match(/<title>([\s\S]*?)<\/title>/i);
            const linkM = itemXml.match(/<link>([\s\S]*?)<\/link>/i);
            if (!titleM || !linkM) continue;
            const rawTitle = cleanXmlText(titleM[1]);
            const rawLink = cleanXmlText(linkM[1]);
            const key = normalizeTitleText(rawTitle).slice(0, 50);
            if (seenRawTitles.has(key)) continue;
            seenRawTitles.add(key);

            const pubDateM = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
            const sourceM = itemXml.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
            const descM = itemXml.match(/<description>([\s\S]*?)<\/description>/i);
            rawFeedItems.push({
              titleMatch: rawTitle,
              linkMatch: rawLink,
              pubDateStr: pubDateM ? pubDateM[1].trim() : new Date().toLocaleDateString(),
              sourceName: sourceM ? cleanXmlText(sourceM[1]) : 'Google News',
              rawDesc: descM ? cleanXmlText(descM[1]).replace(/<[^>]*>/g, '') : '',
            });
          }
        } finally {
          clearTimeout(timeout);
        }
      })
    );

    if (rawFeedItems.length === 0) return [];

    const parsedPromises = rawFeedItems.slice(0, 10).map(async (item): Promise<SierraLeoneTechTopic | null> => {
      const { titleMatch: rawTitle, linkMatch: rawLink, pubDateStr, sourceName, rawDesc } = item;

      // Clean source off title if Google News appends " - Publisher"
      let cleanTitle = rawTitle;
      const lastDash = rawTitle.lastIndexOf(' - ');
      if (lastDash > 15) {
        cleanTitle = rawTitle.slice(0, lastDash).trim();
      }

      const category = categorizeNewsItem(cleanTitle, rawDesc);

      // Decode Google News redirect to actual publisher URL and extract real photos + article paragraphs
      const resolvedUrl = await resolveGoogleNewsUrl(rawLink);
      const sourceDetails = await extractSourceArticleDetails(resolvedUrl);

      const hasRealSourcePhotos = sourceDetails.images.length > 0;
      const imageUrl = hasRealSourcePhotos ? sourceDetails.images[0].url : undefined;
      const imageCaption = hasRealSourcePhotos
        ? sourceDetails.images[0].caption || `Original photo from ${sourceName}: ${cleanTitle}`
        : undefined;

      const id = `live-${Buffer.from(cleanTitle.slice(0, 30)).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`;

      const extractedFacts = sourceDetails.paragraphs.slice(0, 5);
      const richSummary =
        sourceDetails.paragraphs[0]?.slice(0, 280) ||
        rawDesc.slice(0, 280) ||
        `Latest coverage from ${sourceName}: ${cleanTitle}`;

      return {
        id,
        title: cleanTitle,
        suggestedBlogTitle: cleanTitle,
        category,
        source: sourceName,
        sourceUrl: resolvedUrl,
        pubDate: pubDateStr,
        summary: richSummary,
        keyFacts:
          extractedFacts.length > 0
            ? extractedFacts
            : [
                `Reported by ${sourceName}.`,
                `Source Reference: ${resolvedUrl}`,
              ],
        extractedFacts,
        suggestedAngle: `Investigate the key technical facts, user impact, and relevance for Freetown and Sierra Leone.`,
        writingPrompt: `Write a comprehensive, deeply researched journalistic article about "${cleanTitle}" (Source: ${sourceName}, Reference URL: ${resolvedUrl}). Cover the full factual background, key stakeholders, technical/economic implications, and place BridgeTech IT Services' brief commentary solely at the very end immediately before the reference card.`,
        imageUrl,
        imageCaption,
        sourceImages: hasRealSourcePhotos
          ? sourceDetails.images.map((img) => ({ url: img.url, caption: img.caption }))
          : undefined,
        isLive: true,
      };
    });

    const settled = await Promise.all(parsedPromises);
    return settled.filter((item): item is SierraLeoneTechTopic => item !== null);
  } catch (error) {
    console.warn('[SL Tech News Finder] Live RSS fetch failed:', error);
    return [];
  }
}

/**
 * Fetch live official press releases with real source photographs directly from
 * Sierra Leone government tech agencies (MoCTI, NatCA).
 */
export async function fetchLiveOfficialSlAgencies(searchQuery?: string): Promise<SierraLeoneTechTopic[]> {
  const endpoints = [
    {
      sourceName: 'Ministry of Communication, Technology and Innovation (MoCTI)',
      apiUrl: 'https://mocti.gov.sl/wp-json/wp/v2/posts?per_page=8&_embed',
    },
    {
      sourceName: 'National Communications Authority (NatCA)',
      apiUrl: 'https://natca.gov.sl/wp-json/wp/v2/posts?per_page=4&_embed',
    },
  ];

  const qTerms = searchQuery?.trim()
    ? normalizeTitleText(searchQuery)
        .split(' ')
        .filter((t) => t.length >= 2)
    : [];

  const settled = await Promise.allSettled(
    endpoints.map(async ({ sourceName, apiUrl }) => {
      const res = await fetch(apiUrl, {
        signal: AbortSignal.timeout(4500),
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; BridgeTechNewsBot/1.0; +https://www.itservicesfreetown.com)',
        },
        cache: 'no-store',
      });
      if (!res.ok) return [] as SierraLeoneTechTopic[];
      const posts = await res.json();
      if (!Array.isArray(posts)) return [] as SierraLeoneTechTopic[];

      const topics: SierraLeoneTechTopic[] = [];
      for (const p of posts) {
        const title = cleanXmlText(String(p?.title?.rendered || '').replace(/<[^>]+>/g, '').trim());
        const link = String(p?.link || '').trim();
        const contentHtml = String(p?.content?.rendered || '');
        const excerptHtml = String(p?.excerpt?.rendered || '');
        if (!title || !link || /annual report/i.test(title)) continue;

        const prose = extractArticleProse(contentHtml, 3000);
        const plainExcerpt = cleanXmlText(excerptHtml.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
        const summary = prose.paragraphs[0]?.slice(0, 280) || plainExcerpt.slice(0, 280) || title;

        if (qTerms.length > 0) {
          const hay = `${title} ${summary} ${prose.paragraphs.join(' ')}`.toLowerCase();
          if (!qTerms.every((t) => hay.includes(t))) continue;
        }

        const images: Array<{ url: string; caption?: string }> = [];
        const featured = p?._embedded?.['wp:featuredmedia']?.[0];
        if (featured?.source_url) {
          const absFeatured = normalizeCandidateImageUrl(featured.source_url, link, true);
          if (absFeatured) {
            images.push({
              url: absFeatured,
              caption: `Official ${sourceName.includes('MoCTI') ? 'MoCTI' : 'NatCA'} photo: ${title}`,
            });
          }
        }
        const imgRegex = /<img[^>]+(?:data-src|src)=["']([^"']+)["'][^>]*>/gi;
        let imgMatch: RegExpExecArray | null;
        while ((imgMatch = imgRegex.exec(contentHtml)) !== null && images.length < 4) {
          const abs = normalizeCandidateImageUrl(imgMatch[1], link);
          if (abs && !images.some((i) => i.url === abs)) {
            images.push({
              url: abs,
              caption: `Official ${sourceName.includes('MoCTI') ? 'MoCTI' : 'NatCA'} photo: ${title}`,
            });
          }
        }

        if (images.length === 0) continue;

        const category = categorizeNewsItem(title, `${summary} ${prose.paragraphs.join(' ')}`);
        const pubDate = p?.date ? new Date(p.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Recent';

        topics.push({
          id: `official-${Buffer.from(link).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 18)}`,
          title,
          suggestedBlogTitle: title,
          category,
          source: sourceName,
          sourceUrl: link,
          pubDate,
          summary,
          keyFacts: prose.paragraphs.slice(0, 4).length > 0 ? prose.paragraphs.slice(0, 4) : [summary],
          extractedFacts: prose.paragraphs.slice(0, 5),
          suggestedAngle: `Analyze this official Sierra Leone announcement and what it means for citizens, tech builders, and businesses in Freetown.`,
          writingPrompt: `Write a deeply reported journalistic feature about "${title}" (Source: ${sourceName}, Reference URL: ${link}). Cover the verified facts, key stakeholders, and impact across Sierra Leone, placing BridgeTech IT Services' perspective solely at the end before the reference card.`,
          imageUrl: images[0].url,
          imageCaption: images[0].caption,
          sourceImages: images,
          isLive: true,
        });
      }
      return topics;
    })
  );

  return settled
    .filter((r): r is PromiseFulfilledResult<SierraLeoneTechTopic[]> => r.status === 'fulfilled')
    .flatMap((r) => r.value);
}

/**
 * Get unified Sierra Leone tech topics:
 * - Always removes stories that have already been published on the blog.
 * - On live refresh (without query) or topic search, prioritizes live fetched news and
 *   returns an explicit "No new story found" message when no unpublished matches exist.
 */
export async function getSierraLeoneTechNews(options: {
  query?: string;
  category?: string;
  forceLive?: boolean;
  includeCurated?: boolean;
} = {}): Promise<{
  topics: SierraLeoneTechTopic[];
  total: number;
  publishedFilteredCount: number;
  message: string;
  categories: string[];
}> {
  const { query, category, forceLive = false, includeCurated } = options;
  const trimmedQuery = query?.trim();

  const [liveItemsResult, officialItemsResult, publishedPostsResult] = await Promise.allSettled([
    fetchLiveGoogleNewsSL(trimmedQuery, Boolean(forceLive || trimmedQuery)),
    fetchLiveOfficialSlAgencies(trimmedQuery),
    fetchPublishedBlogPosts(),
  ]);

  const liveItems = liveItemsResult.status === 'fulfilled' ? liveItemsResult.value : [];
  const officialItems = officialItemsResult.status === 'fulfilled' ? officialItemsResult.value : [];
  const publishedPosts = publishedPostsResult.status === 'fulfilled' ? publishedPostsResult.value : [];

  const mergedLive = [...liveItems, ...officialItems];

  // Keep curated topics for initial default view or explicit curated browsing;
  // when clicking "Refresh Live News" with no search term, scan live stories cleanly.
  const shouldIncludeCurated =
    includeCurated !== undefined ? includeCurated : !forceLive || Boolean(trimmedQuery);

  const liveWithPhotos = mergedLive.filter((item) => item.sourceImages && item.sourceImages.length > 0);
  const liveWithoutPhotos = mergedLive.filter((item) => !item.sourceImages || item.sourceImages.length === 0);

  const combined = shouldIncludeCurated
    ? [...liveWithPhotos, ...CURATED_SL_TECH_TOPICS, ...liveWithoutPhotos]
    : [...liveWithPhotos, ...liveWithoutPhotos];

  // Deduplicate within candidate batch
  const seenTitles = new Set<string>();
  const uniqueTopics: SierraLeoneTechTopic[] = [];

  for (const item of combined) {
    const normalized = normalizeTitleText(item.title).slice(0, 40);
    if (!seenTitles.has(normalized)) {
      seenTitles.add(normalized);
      uniqueTopics.push(item);
    }
  }

  // Apply category filtering
  let filtered = uniqueTopics;
  if (category && category !== 'All Categories') {
    filtered = filtered.filter((item) => item.category === category);
  }

  // Apply query relevance filtering (matches any meaningful query term for multi-word topics)
  if (trimmedQuery) {
    const terms = normalizeTitleText(trimmedQuery)
      .split(' ')
      .filter((t) => t.length >= 2);
    filtered = filtered.filter((item) => {
      if (item.isLive) return true; // Already returned from Google News query for this topic
      const haystack = `${item.title} ${item.summary} ${item.category} ${item.keyFacts.join(' ')}`.toLowerCase();
      return terms.every((t) => haystack.includes(t));
    });
  }

  // Remove any story that has already been published on the blog
  const { unpublished, removedCount } = filterUnpublishedTopics(filtered, publishedPosts);

  let message = '';
  if (unpublished.length === 0) {
    if (removedCount > 0) {
      message = trimmedQuery
        ? `No new story found for "${trimmedQuery}" — all matching stories have already been published.`
        : 'No new story found — all discovered live stories have already been published.';
    } else {
      message = trimmedQuery
        ? `No new story found for "${trimmedQuery}". Try a broader topic keyword.`
        : 'No new story found right now.';
    }
  } else {
    message = trimmedQuery
      ? `Found ${unpublished.length} new unpublished ${unpublished.length === 1 ? 'story' : 'stories'} for "${trimmedQuery}".`
      : `Found ${unpublished.length} new unpublished ${unpublished.length === 1 ? 'story' : 'stories'}.`;
  }

  return {
    topics: unpublished,
    total: unpublished.length,
    publishedFilteredCount: removedCount,
    message,
    categories: [...SL_TECH_CATEGORIES],
  };
}
