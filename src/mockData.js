export const hcpsList = [
  { id: 'hcp-1', name: 'Dr. Jane Doe, MD', specialty: 'Cardiology', affiliation: 'St. Jude Cardiac Center', status: 'High Value' },
  { id: 'hcp-2', name: 'Dr. Robert Chen, MD', specialty: 'Cardiology', affiliation: 'Metro Health Medical Center', status: 'Active' },
  { id: 'hcp-3', name: 'Dr. Sarah Jenkins, MD', specialty: 'Pediatrics', affiliation: 'Childrens Mercy Hospital', status: 'High Value' },
  { id: 'hcp-4', name: 'Dr. Michael Vance, MD', specialty: 'Geriatrics', affiliation: 'Vance Senior Health Clinic', status: 'Active' },
  { id: 'hcp-5', name: 'Dr. John Smith, MD', specialty: 'Cardiology', affiliation: 'St. Jude Cardiac Center', status: 'High Value' }
];

export const initialLogs = [
  {
    id: 1,
    type: 'visit', // 'visit' | 'email' | 'call' | 'webinar'
    date: '2026-07-06',
    time: '14:15',
    representative: 'Alex Carter',
    subject: 'In-Person Discussion: Cardiovascular Safety Profile',
    sentiment: 'positive', // 'positive' | 'neutral' | 'skeptical'
    tags: ['Sample Dropped: CardiaShield', 'Follow-up Required'],
    summary: 'Dr. Doe expressed strong interest in the new phase 3 safety results for CardiaShield. She mentioned she has several patients who would benefit from its lower renal load profile.',
    details: [
      'Presented the 3-year cardiovascular outcome data (MACE endpoint reduction of 14%).',
      'Dr. Doe verified that the renal tolerability data fits her current patient demographic well.',
      'Requested a follow-up packet containing comparative efficacy tables with standard beta-blockers.',
      'Left 5 starter packs of CardiaShield 10mg (Lot #CS-8890).'
    ],
    nextSteps: [
      'Email comparative trial data tables by July 10.',
      'Arrange a meeting with medical science liaison (MSL) to discuss renal clearance parameters.'
    ],
    objections: [
      'Lacks direct head-to-head active-control trials for patients with class IV heart failure.'
    ],
    samplesDropped: [
      '5 x CardiaShield 10mg Starter Pack (Lot #CS-8890)'
    ],
    attachments: [
      { name: 'CardiaShield_Phase3_RenalTolerability.pdf', size: '2.8 MB', dateAdded: 'Jul 06, 2026' },
      { name: 'CardiaShield_vs_BetaBlocker_MACE.pdf', size: '1.4 MB', dateAdded: 'Jul 06, 2026' }
    ],
    transcript: `[Alex Carter (Rep)]: Good afternoon, Dr. Doe. Thanks for taking a few minutes to connect today. I wanted to briefly highlight the new phase 3 renal outcomes from our CardiaShield safety registry.
[Dr. Doe (HCP)]: Ah yes, Alex. I saw the press release. I've been hesitant to use it in patients with declining GFR. How does the clearance hold up?
[Alex Carter (Rep)]: Actually, that's exactly what this study addressed. We observed a 22% lower renal filtration load compared to traditional agents, meaning minimal dosage adjustments are required down to 30 mL/min.
[Dr. Doe (HCP)]: That is relevant for my senior clinic. Do you have the head-to-head safety tables against standard beta-blockers?
[Alex Carter (Rep)]: I do. I have the MACE endpoint summary here, showing a 14% relative risk reduction. I can drop off these five 10mg starter packs for your current patient evaluation.
[Dr. Doe (HCP)]: Excellent, please leave those. Also, email me those safety tables. I want to review the hazard ratios before my clinical rounds next week.`
  },
  {
    id: 2,
    type: 'email',
    date: '2026-06-28',
    time: '09:40',
    representative: 'Alex Carter',
    subject: 'Request: Pediatric Dosage Guidelines for CardiaShield',
    sentiment: 'neutral',
    tags: ['Medical Inquiry', 'Pediatric Use'],
    summary: 'Dr. Doe emailed asking for off-label pediatric safety publications. She is treating an adolescent patient with complex congenital symptoms and wanted literature references.',
    details: [
      'Inquiry forwarded to Medical Information Department per regulatory compliance guidelines.',
      'Confirmed receipt of request and indicated that standard medical info letters would be sent directly to her.',
      'Physician noted she is hesitant to prescribe off-label without seeing the recent peer-reviewed pediatric cohorts.'
    ],
    nextSteps: [
      'Monitor Medical Information response status.',
      'Follow up on pediatric inquiry during next visit.'
    ],
    objections: [
      'Safety and efficacy in pediatric cohorts under age 16 are not yet FDA-approved.'
    ],
    samplesDropped: [],
    attachments: [
      { name: 'Medical_Information_Request_Form_102.pdf', size: '154 KB', dateAdded: 'Jun 28, 2026' }
    ],
    transcript: `Email Thread:
From: Dr. Jane Doe <j.doe@stjude-cardiology.org>
To: Alex Carter <a.carter@aegispharma.com>
Subject: Re: CardiaShield Pediatric literature

Hi Alex,
I have an adolescent patient (15yo) presenting with atypical tachyarrhythmia and standard agents are causing excessive fatigue. Has there been any peer-reviewed literature published on pediatric dosing or tolerance studies for CardiaShield? I know this is off-label, but I need options.
Thanks,
Dr. Jane Doe, MD

---

From: Alex Carter <a.carter@aegispharma.com>
To: Dr. Jane Doe <j.doe@stjude-cardiology.org>

Dear Dr. Doe,
Thank you for reaching out. Per regulatory compliance, I cannot provide off-label guidance or pediatric dosage literature directly. However, I have forwarded your inquiry to our Medical Information Department. A medical information officer will contact you within 24 hours with standard literature letters regarding pediatric observations.
Best regards,
Alex Carter`
  },
  {
    id: 3,
    type: 'call',
    date: '2026-06-15',
    time: '11:00',
    representative: 'Alex Carter',
    subject: 'Phone Call: Feedback on Patient Tolerability',
    sentiment: 'skeptical',
    tags: ['Tolerability Issues', 'Side Effects'],
    summary: 'Dr. Doe reported that two of her senior patients experienced mild gastrointestinal upset after starting the CardiaShield starter regimen. She wanted to discuss dose titration strategies.',
    details: [
      'Discussed the option of taking the drug with food, which mitigated GI side effects in 82% of phase 2 patients.',
      'Dr. Doe was skeptical but agreed to try titrating from 5mg to 10mg over two weeks instead of starting immediately at 10mg.',
      'Noted she would monitor these patients and update us on their tolerance levels.'
    ],
    nextSteps: [
      'Call clinic manager next week to check on patient follow-up reports.'
    ],
    objections: [
      'Gastrointestinal side effects reported in senior patients.',
      'Initial dose titration feels too steep for patients over 75.'
    ],
    samplesDropped: [],
    attachments: [
      { name: 'CardiaShield_GI_Tolerance_Technical_Brief.pdf', size: '612 KB', dateAdded: 'Jun 15, 2026' }
    ],
    transcript: `[Phone Call Transcript]
[Alex Carter]: Hi Dr. Doe, this is Alex from Aegis Pharma. I'm following up on how your patients are responding to the CardiaShield packs I left.
[Dr. Doe]: Hello, Alex. Actually, I was meaning to call you. I started two of my geriatric patients on the standard 10mg regimen. Both have complained of moderate GI distress—mostly nausea and cramping.
[Alex Carter]: I'm sorry to hear that. During the phase 2 trials, we saw minor GI disturbances in about 8% of senior patients. Taking the medication with a meal resolved it for over 80% of them. Have they been taking it on an empty stomach?
[Dr. Doe]: They likely have. Still, I'm a bit concerned. I think starting them at 10mg right away might be too aggressive.
[Alex Carter]: That's a valid concern. Some physicians prefer a gradual titration—starting with 5mg for the first 10 days before stepping up to the 10mg maintenance dose.
[Dr. Doe]: Yes, I'm going to instruct them to cut the tablets to 5mg for the next week and take it with food. Let's see how that affects tolerability. I'll need to monitor this closely.`
  }
];

export const presetNotes = [
  {
    id: 'note-1',
    label: 'Pediatric Efficacy Inquiry',
    text: 'Met Dr. Doe today, she liked the new clinical data but wants to see the pediatric efficacy study. Drop off samples next Tuesday.',
    simulatedAnalysis: {
      sentiment: 'positive',
      tags: ['Sample Request', 'Pediatric Inquiry', 'In-Person Visit'],
      summary: 'Dr. Doe is highly interested in the standard clinical data but requested targeted pediatric study literature. Scheduled a sample drop-off for next week.',
      details: [
        'Expressed interest in standard clinical trial data presented during the visit.',
        'Requested specific pediatric efficacy and safety literature.',
        'Requested additional starter samples.'
      ],
      nextSteps: [
        'Deliver starter samples to clinic next Tuesday (July 14).',
        'Retrieve and print the pediatric clinical efficacy study PDF.'
      ],
      type: 'visit',
      subject: 'In-Person Visit: Pediatric Study Requests & Samples',
      objections: [
        'Anxious about prescribing off-label pediatric guidelines without peer-reviewed data.'
      ],
      samplesDropped: [
        'Requested: 5 x CardiaShield 5mg Dosing Packs'
      ],
      attachments: [
        { name: 'CardiaShield_Pediatric_Efficacy_Preview.pdf', size: '890 KB', dateAdded: 'Jul 08, 2026' }
      ],
      representative: 'Alex Carter',
      transcript: `[Rep Alex Carter]: Good afternoon Dr. Doe, great to see you again.
[Dr. Doe]: Hi Alex, I was just reviewing the new adult safety packet you left. The numbers look good, but I have a pediatric case where I'm considering it. What pediatric efficacy data do you have?
[Rep Alex Carter]: While we are still off-label for pediatrics, I can submit a medical information request for our pediatric efficacy preview slides.
[Dr. Doe]: Yes, please do that. And I'll need some starter samples if we move forward. Can you drop off samples next Tuesday?
[Rep Alex Carter]: Absolutely, I'll log that and bring them over.`
    }
  }
];
