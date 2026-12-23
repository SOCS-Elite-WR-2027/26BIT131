(function (globalScope) {
  'use strict';

  var CATEGORIES = [
    { id: 'all', label: 'All Topics', icon: '📚' },
    { id: 'elder', label: 'Elder Care', icon: '🛡️' },
    { id: 'cyber', label: 'Scam Defense', icon: '🔒' },
    { id: 'property', label: 'Property & Will', icon: '🏠' },
    { id: 'banking', label: 'Banking & Pension', icon: '🏦' },
    { id: 'health', label: 'Health & Consent', icon: '🏥' },
    { id: 'consumer', label: 'Consumer Rights', icon: '⚖️' }
  ];

  var LEGAL_GUIDES = [
    {
      id: 'elder-maintenance-act',
      category: 'elder',
      title: 'Right to Maintenance & Care from Family',
      lawRef: 'Maintenance & Welfare of Parents and Senior Citizens Act, 2007 (Section 4 & 5)',
      summary: 'Senior citizens unable to maintain themselves have a legal right to financial support, food, shelter, and medical care from adult children or relatives who inherit their property.',
      rights: [
        'You can claim monthly maintenance before a Maintenance Tribunal without needing an expensive lawyer.',
        'Tribunals aim to decide maintenance applications within 90 days of notice.',
        'Medical care, shelter, and basic dignity are included under maintenance obligations.'
      ],
      steps: [
        'Gather proof of age, residence, and basic monthly living/medical expenses.',
        'Submit a written application to your local Sub-Divisional Magistrate (Maintenance Tribunal) or seek free help from the District Legal Services Authority (DLSA).',
        'Ask for interim maintenance if you need urgent monthly support while the case is heard.'
      ],
      documents: ['Aadhaar / Age Proof', 'Bank Passbook or Pension Slip', 'Medical Bills Summary']
    },
    {
      id: 'elder-property-revocation',
      category: 'elder',
      title: 'Reclaiming Property Gifted Under Condition of Care',
      lawRef: 'Senior Citizens Act (Section 23 — Voiding Conditional Transfer)',
      summary: 'If you transferred property as a gift or settlement on the condition that the recipient cares for you, and they neglect or abandon you, you can petition the Tribunal to cancel the transfer.',
      rights: [
        'A transfer made subject to the condition of basic amenities and physical care can be declared void if care is refused.',
        'This protects seniors pressured into signing away their home early.',
        'Always write the care-and-residence condition clearly inside the registered gift deed.'
      ],
      steps: [
        'Keep a certified copy of the registered gift or settlement deed.',
        'Document any refusal of food, medicine, or residence (messages, clinic visits, witness notes).',
        'File a Section 23 application before the Maintenance Tribunal requesting cancellation of the deed.'
      ],
      documents: ['Registered Gift / Settlement Deed', 'Property Tax Receipts', 'Proof of Neglect or Complaints']
    },
    {
      id: 'cyber-digital-arrest',
      category: 'cyber',
      title: 'Beware of "Digital Arrest" & Fake Police Video Calls',
      lawRef: 'Information Technology Act & Cyber Crime Advisory',
      summary: 'Police, CBI, Customs, or Judges NEVER arrest anyone over WhatsApp/Skype video calls or demand money to "clear your name" or "verify accounts."',
      rights: [
        'Indian law has NO concept of "digital arrest" or online bail.',
        'Law enforcement cannot demand UPI transfers, RTGS deposits, or gift cards on a phone or video call.',
        'You always have the right to disconnect, verify in person at your local police station, and consult family.'
      ],
      steps: [
        'Hang up immediately — do not stay on video call under intimidation or secrecy demands.',
        'Do not share Aadhaar, PAN, bank balances, or OTPs on screen.',
        'Report the caller number immediately on Helpline 1930 or cybercrime.gov.in.'
      ],
      documents: ['Caller Phone Number & Screenshot', 'Call Time Log', 'Bank Transaction ID (if money was sent)']
    },
    {
      id: 'cyber-kyc-otp',
      category: 'cyber',
      title: 'KYC Update, Screen-Sharing & OTP Fraud Protection',
      lawRef: 'RBI Zero / Limited Liability Guidelines for Unauthorized Electronic Banking',
      summary: 'Banks never ask you to install remote screen-sharing apps (AnyDesk, TeamViewer, QuickSupport) or share OTPs/PINs to keep your pension or account active.',
      rights: [
        'If an unauthorized digital debit occurs and you report it within 3 working days, RBI rules protect customers from liability in third-party breaches.',
        'Even if tricked, immediate reporting helps freeze the recipient account quickly.',
        'Official KYC updates happen inside your bank branch or verified official bank portal.'
      ],
      steps: [
        'Call your bank fraud helpline immediately and block your card/netbanking.',
        'Call Cyber Crime Helpline 1930 within the "golden hour" to hold stolen funds.',
        'File a written complaint at your bank branch and get a dated acknowledgement receipt.'
      ],
      documents: ['SMS Alert Screenshots', 'Bank Account Statement', '1930 Complaint Reference Number']
    },
    {
      id: 'cyber-pension-life-cert',
      category: 'cyber',
      title: 'Safe Life Certificate (Jeevan Pramaan) & Pension Calls',
      lawRef: 'Pension Disbursing Agency & Official Jeevan Pramaan Guidelines',
      summary: 'Scammers impersonate treasury or pension officers claiming your pension will stop today unless you click an APK link or pay a verification fee.',
      rights: [
        'Submit your annual Life Certificate only via your bank branch, Post Office, CSC center, or the official Jeevan Pramaan / Doorstep Banking service.',
        'Never install `.apk` files sent on WhatsApp or SMS.',
        'Pension verification never requires sharing an ATM PIN or paying a "release fee."'
      ],
      steps: [
        'Delete suspicious `.apk` links without tapping.',
        'Verify your pension status directly by visiting your home bank branch or calling its official toll-free number.',
        'If you tapped an unknown link, turn off mobile data/Wi-Fi and ask a trusted family member or technician to inspect installed apps.'
      ],
      documents: ['PPO (Pension Payment Order) Number', 'Official Bank Branch Number', 'Aadhaar Copy']
    },
    {
      id: 'property-valid-will',
      category: 'property',
      title: 'Writing a Clear, Legally Valid Will',
      lawRef: 'Indian Succession Act, 1925 (Section 63 — Execution of Unprivileged Wills)',
      summary: 'A valid Will ensures your savings and home go exactly to the people you choose and prevents painful disputes later.',
      rights: [
        'A Will can be written on plain paper — registration is optional (though helpful against challenges).',
        'You can change or revoke your Will as many times as you wish during your lifetime.',
        'For soundness of mind, elderly testators benefit from a brief doctor fitness certificate attached on the same date.'
      ],
      steps: [
        'List all self-acquired assets (bank accounts, fixed deposits, house, jewelry) and name clear beneficiaries + an alternate.',
        'Sign the Will in the presence of two independent witnesses (who are NOT beneficiaries under the Will), and have both sign in your presence.',
        'Store the original securely and tell a trusted person where it is kept.'
      ],
      documents: ['Asset & Account Inventory', 'Two Independent Witnesses', 'Optional Doctor Mental-Fitness Note']
    },
    {
      id: 'property-coerced-signature',
      category: 'property',
      title: 'Protection Against Forced or Misled Signatures',
      lawRef: 'Indian Contract Act (Sections 15–18: Coercion, Undue Influence, Fraud)',
      summary: 'No agreement, power of attorney, or sale deed signed under threat, deception, or without understanding its contents is legally binding if challenged promptly.',
      rights: [
        'You have the right to read or have every page read aloud to you in a language you understand before signing.',
        'Never sign blank stamp papers or blank bank withdrawal slips.',
        'A Power of Attorney should be limited to specific tasks and can be revoked in writing with notice.'
      ],
      steps: [
        'Refuse to sign anything urgently at home without a trusted family member or independent lawyer reviewing it.',
        'If pressured into signing a document, immediately send a written notice to the Sub-Registrar and local police stating lack of free consent.',
        'Consult District Legal Services Authority (DLSA) for free legal advice.'
      ],
      documents: ['Copy of Signed Document (if any)', 'Written Objection / Police GD Entry', 'Medical or Witness Notes']
    },
    {
      id: 'banking-senior-services',
      category: 'banking',
      title: 'Senior Citizen Priority & Doorstep Banking Rights',
      lawRef: 'RBI Master Circular on Customer Service & Senior Citizen Facilities',
      summary: 'Banks must provide dedicated priority counters, easier cheque/passbook services, and doorstep banking options for seniors over 70 and persons with limited mobility.',
      rights: [
        'Banks provide separate priority queues or seating for senior citizens at branches.',
        'Customers aged 70+ and differently-abled persons are entitled to basic doorstep services (cash/cheque pickup, life certificate pickup, KYC) as per RBI norms.',
        'Thumb impression or assisted signatures are valid with proper bank witness procedure if hands tremble.'
      ],
      steps: [
        'Ask the Branch Manager for the Senior Citizen Desk or Doorstep Banking enrollment.',
        'Ensure your mobile number is linked to your account for instant SMS transaction alerts.',
        'If denied basic service, escalate to the Bank Nodal Officer or RBI Ombudsman (cms.rbi.org.in).'
      ],
      documents: ['Aadhaar / Senior Citizen Proof', 'Bank Passbook', 'Doorstep Service Request Form']
    },
    {
      id: 'banking-nominee-vs-heir',
      category: 'banking',
      title: 'Bank Nominee vs. Legal Heir — Know the Difference',
      lawRef: 'Banking Regulation Act & Succession Law',
      summary: 'A bank nominee is only a temporary caretaker authorized to receive funds after death — a nominee does NOT automatically become the sole legal owner unless they are also the legal heir or named in a Will.',
      rights: [
        'Updating nominees on every bank account, FD, locker, and mutual fund prevents frozen family funds.',
        'To ensure a specific person inherits the money permanently, state it clearly in your Will.',
        'Joint "Either or Survivor" accounts allow smooth access, but clarify ownership in writing.'
      ],
      steps: [
        'Check your passbooks or bank app to confirm every account and FD has a current nominee.',
        'Verify nominee names match your Will so there is no conflict between family members.',
        'Keep a sealed list of account numbers and nominee details in your home safe.'
      ],
      documents: ['Bank Nomination Acknowledgements', 'Locker Agreement', 'Copy of Will']
    },
    {
      id: 'health-informed-consent',
      category: 'health',
      title: 'Right to Informed Consent & Transparent Hospital Bills',
      lawRef: 'Charter of Patients’ Rights (NHRC / Ministry of Health) & Clinical Establishments Rules',
      summary: 'Before any surgery or invasive procedure, doctors must explain the risks, alternatives, and expected costs in plain language you understand.',
      rights: [
        'You have the right to get an itemized hospital bill and copies of all indoor case papers, scan reports, and discharge summary.',
        'A hospital cannot detain a patient or refuse discharge solely over a billing dispute — financial recovery must follow lawful billing channels.',
        'You may seek a second medical opinion before non-emergency procedures.'
      ],
      steps: [
        'Ask for a written cost estimate before planned admissions and verify cashless insurance pre-authorization.',
        'Request copies of lab reports and the full discharge summary at checkout.',
        'Report overcharging or denied records to the Hospital Grievance Officer or State Medical Council / Consumer Commission.'
      ],
      documents: ['Itemized Bill & Receipts', 'Discharge Summary', 'Health Insurance Policy & Pre-Auth Letter']
    },
    {
      id: 'consumer-misleading-sales',
      category: 'consumer',
      title: 'Stopping Mis-Sold Insurance & Unwanted Financial Plans',
      lawRef: 'Consumer Protection Act, 2019 & IRDAI Free-Look Period Rules',
      summary: 'If an agent sold you an insurance policy or investment plan disguised as a "high-interest Fixed Deposit," you have legal remedies to cancel and recover funds.',
      rights: [
        'Life & health insurance policies include a Free-Look Period (typically 15–30 days from receipt of policy document) to cancel for a refund.',
        'Mis-selling by hiding lock-in periods or recurring premium obligations is an unfair trade practice.',
        'You can file free/low-cost complaints online via E-Daakhil (Consumer Commission) or IRDAI Bima Bharosa.'
      ],
      steps: [
        'Read the policy schedule as soon as it arrives; check "Premium Paying Term" vs. "Fixed Deposit."',
        'Send a written cancellation email/letter within the Free-Look Period and keep proof of delivery.',
        'If past the Free-Look window due to agent fraud, file a written mis-selling complaint with the insurer Grievance Redressal Officer and IRDAI Ombudsman.'
      ],
      documents: ['Policy Bond & Proposal Form', 'Payment Receipt', 'Written Cancellation / Complaint Email']
    },
    {
      id: 'consumer-free-legal-aid',
      category: 'consumer',
      title: 'Free Legal Aid for Senior Citizens',
      lawRef: 'Legal Services Authorities Act, 1987 (Section 12 — Eligibility for Free Legal Services)',
      summary: 'Senior citizens in many states and low-income seniors nationwide qualify for free legal advice, drafting, and court representation through Legal Services Authorities.',
      rights: [
        'NALSA (National Legal Services Authority) and State/District Legal Services Authorities provide free lawyers and mediation.',
        'National Toll-Free Legal Aid Helpline 15100 connects you to state legal aid clinics.',
        'Lok Adalats offer fast, zero-court-fee amicable settlement for family, utility, and bank disputes.'
      ],
      steps: [
        'Call 15100 or visit your nearest District Court Legal Aid Clinic.',
        'Carry your age proof, ID, and copies of relevant notices or property/bank papers.',
        'Request referral to a Senior Citizen Legal Aid Clinic or Lok Adalat if suitable.'
      ],
      documents: ['Age & Identity Proof', 'Income Certificate (if applicable)', 'Case / Notice Copies']
    }
  ];

  var SCAM_SCENARIOS = [
    {
      id: 'scam-police-video',
      question: 'Someone on phone/WhatsApp claims to be Police, CBI, or Customs saying your Aadhaar/parcel is in a crime and asks you to stay on video call or pay money.',
      riskLevel: 'HIGH DANGER — 100% SCAM',
      explanation: 'Law enforcement NEVER conducts "digital arrest" over video calls or demands money to clear charges.',
      action: 'Disconnect immediately. Do not transfer any money. Call 1930 or visit your local police station with a family member.'
    },
    {
      id: 'scam-kyc-app',
      question: 'A caller says your bank account, SIM card, or pension will close today unless you share an OTP or install AnyDesk / TeamViewer / QuickSupport.',
      riskLevel: 'HIGH DANGER — 100% SCAM',
      explanation: 'Screen-sharing apps let fraudsters watch your screen and drain your bank account silently.',
      action: 'Never share OTPs or install remote apps. Hang up and call the official number printed on the back of your bank card.'
    },
    {
      id: 'scam-apk-link',
      question: 'You received a WhatsApp message or SMS with a file ending in ".apk" (such as "PM Pension Update.apk" or "Electricity Bill.apk").',
      riskLevel: 'HIGH DANGER — MALWARE TRAP',
      explanation: '`.apk` files sent in chats install spyware that steals SMS OTPs and banking logins.',
      action: 'Do NOT tap or download the file. Delete the message and block the sender.'
    },
    {
      id: 'scam-pressure-sign',
      question: 'A relative or acquaintance asks you to quickly sign property papers or blank stamp papers today without letting you read them or consult anyone.',
      riskLevel: 'HIGH LEGAL RISK — STOP & VERIFY',
      explanation: 'Urgency and secrecy are classic warning signs of coerced or fraudulent property transfers.',
      action: 'Firmly refuse to sign today. Insist on taking copies home and consulting an independent lawyer or DLSA (15100).'
    },
    {
      id: 'scam-lottery-investment',
      question: 'A message promises guaranteed double returns, an unexpected prize, or an unclaimed insurance bonus if you first pay a "processing tax."',
      riskLevel: 'HIGH DANGER — ADVANCE-FEE SCAM',
      explanation: 'Legitimate prizes, bonuses, or refunds never require you to pay a fee upfront.',
      action: 'Ignore and block. Never pay "release taxes" or share bank details.'
    }
  ];

  var DOCUMENT_CHECKLIST = [
    { id: 'doc-id', title: 'Aadhaar, PAN & Senior Citizen Card', detail: 'Keep photocopies and scanned copies in a clearly labeled folder.' },
    { id: 'doc-nominees', title: 'Bank & FD Nominees Verified', detail: 'Confirm every bank account, FD, and locker lists a current nominee.' },
    { id: 'doc-will', title: 'Signed & Witnessed Will', detail: 'Clear distribution of assets signed with two independent witnesses.' },
    { id: 'doc-ppo', title: 'Pension (PPO) & Life Certificate Records', detail: 'Keep PPO number and branch contact handy for November renewals.' },
    { id: 'doc-medical', title: 'Health Insurance Policy & Cashless Card', detail: 'Store policy copy, TPA helpline, and emergency hospital list.' },
    { id: 'doc-property', title: 'Original Property Deeds & Tax Receipts', detail: 'Keep originals locked safely; inform a trusted person where copies live.' },
    { id: 'doc-contacts', title: 'Emergency Legal & Family Contact Sheet', detail: 'Printed list near your phone with Elder Line, 1930, 112, and trusted relatives.' },
    { id: 'doc-sms-alerts', title: 'Bank SMS & Fraud Alerts Enabled', detail: 'Ensure your active mobile number receives instant debit alerts.' }
  ];

  var HELPLINES = [
    {
      id: 'hl-elderline',
      name: 'National Elder Line',
      number: '14567',
      hours: 'Toll-Free • 8 AM – 8 PM',
      purpose: 'Free guidance, emotional support, pension/legal info, and rescue help for senior citizens.'
    },
    {
      id: 'hl-cyber',
      name: 'Cyber Crime Helpline',
      number: '1930',
      hours: '24×7 Toll-Free',
      purpose: 'Immediate reporting of bank/UPI scams, fake police calls, and online fraud to freeze stolen money.'
    },
    {
      id: 'hl-nalsa',
      name: 'Free Legal Aid (NALSA)',
      number: '15100',
      hours: 'Toll-Free Legal Services',
      purpose: 'Connects you to District Legal Services Authority for free legal advice and representation.'
    },
    {
      id: 'hl-emergency',
      name: 'National Emergency (Police / Medical)',
      number: '112',
      hours: '24×7 Emergency',
      purpose: 'Immediate police, ambulance, or physical safety assistance.'
    },
    {
      id: 'hl-women',
      name: 'Women & Senior Safety Helpline',
      number: '181',
      hours: '24×7 Toll-Free',
      purpose: 'Support against domestic abuse, harassment, or unsafe living situations.'
    }
  ];

  var RIGHTS_AND_RESPONSIBILITIES = {
    rights: [
      {
        title: 'Right to Maintenance, Shelter & Dignity',
        detail: 'Senior citizens unable to maintain themselves can claim food, shelter, clothing, and medical care from adult children or inheriting relatives.'
      },
      {
        title: 'Right to Safe Digital & Banking Services',
        detail: 'Banks provide priority counters and doorstep options (70+); RBI limits your liability when unauthorized fraud is reported promptly.'
      },
      {
        title: 'Right to Informed Consent & Free Will',
        detail: 'No medical procedure, property gift, or contract is valid without clear understanding and free consent.'
      },
      {
        title: 'Right to Free Legal Aid (15100)',
        detail: 'Eligible senior citizens can obtain free legal guidance, mediation, and representation via Legal Services Authorities.'
      }
    ],
    responsibilities: [
      {
        title: 'Protect OTPs, PINs & Screen Access',
        detail: 'Never share bank OTPs, ATM PINs, or install remote apps like AnyDesk/TeamViewer for unknown callers.'
      },
      {
        title: 'Read & Verify Before Signing',
        detail: 'Never sign blank stamp papers or hurried property documents; ask a trusted family member or advocate to review first.'
      },
      {
        title: 'Keep Nominees & Will Updated',
        detail: 'Maintain active nominees across bank accounts/FDs and write a clear, witnessed Will to prevent family disputes.'
      },
      {
        title: 'Report Fraud & Neglect Early',
        detail: 'Call 1930 immediately for cyber/UPI scams and 14567 (Elder Line) or 15100 for senior support and legal help.'
      }
    ]
  };

  var QUIZ_QUESTIONS = [
    {
      id: 'q-digital-arrest',
      topic: 'Digital Safety',
      question: 'A caller on WhatsApp video wearing a police uniform says you are under "Digital Arrest" and must transfer money to clear your name. What should you do?',
      options: [
        'Stay on video and transfer the verification deposit',
        'Hang up immediately — Indian law has no "digital arrest"',
        'Share your Aadhaar and bank balance on camera'
      ],
      correctIndex: 1,
      explanation: 'Police, CBI, or Judges never arrest anyone over video calls or demand money. Disconnect right away and report to 1930.'
    },
    {
      id: 'q-otp-screen',
      topic: 'Fraud Prevention',
      question: 'Someone claiming to be from your bank asks you to install AnyDesk or share an OTP so your pension keeps running. What is the safest response?',
      options: [
        'Refuse, hang up, and call the official number on your bank card',
        'Share only one OTP so they can verify your account',
        'Install the app briefly and delete it later'
      ],
      correctIndex: 0,
      explanation: 'Remote screen-sharing apps and OTPs give fraudsters full access to drain your bank account.'
    },
    {
      id: 'q-legal-gift',
      topic: 'Legal Awareness',
      question: 'Under Section 23 of the Senior Citizens Act, what can happen if you gifted property on the condition of care and the recipient neglects you?',
      options: [
        'Nothing can ever be done once a gift deed is signed',
        'You can petition the Maintenance Tribunal to declare the transfer void',
        'You must pay a fine before asking for shelter'
      ],
      correctIndex: 1,
      explanation: 'If a registered transfer includes a condition of basic amenities and care that is refused, the Tribunal can cancel the transfer.'
    },
    {
      id: 'q-rights-resp',
      topic: 'Rights & Responsibilities',
      question: 'Which statement accurately describes a bank account nominee vs. a legal Will?',
      options: [
        'A bank nominee automatically becomes the sole permanent owner over all heirs',
        'A nominee is a temporary caretaker after death; your Will decides final ownership',
        'You do not need a Will if you have a bank nominee'
      ],
      correctIndex: 1,
      explanation: 'Nominees receive funds smoothly from the bank, while a valid Will and succession law determine legal inheritance.'
    },
    {
      id: 'q-senior-banking',
      topic: 'Senior Citizen Awareness',
      question: 'Which toll-free national helpline provides dedicated guidance, emotional support, and rescue assistance for senior citizens?',
      options: [
        '14567 (National Elder Line)',
        '1930 (Cyber Fraud only)',
        '9000 (Private Helpline)'
      ],
      correctIndex: 0,
      explanation: '14567 is the National Elder Line for senior citizens; 1930 is for cyber fraud; 15100 is for free legal aid.'
    },
    {
      id: 'q-apk-safety',
      topic: 'Digital Safety',
      question: 'You receive an SMS or WhatsApp file named "Pension_Update.apk". What is your responsibility to stay safe?',
      options: [
        'Install it to check your pension status',
        'Forward it to friends so they check first',
        'Never tap or install unknown .apk files; delete and block the sender'
      ],
      correctIndex: 2,
      explanation: 'Unknown .apk files install spyware that steals SMS OTPs and banking credentials.'
    }
  ];

  var exported = {
    CATEGORIES: CATEGORIES,
    LEGAL_GUIDES: LEGAL_GUIDES,
    SCAM_SCENARIOS: SCAM_SCENARIOS,
    DOCUMENT_CHECKLIST: DOCUMENT_CHECKLIST,
    HELPLINES: HELPLINES,
    RIGHTS_AND_RESPONSIBILITIES: RIGHTS_AND_RESPONSIBILITIES,
    QUIZ_QUESTIONS: QUIZ_QUESTIONS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    globalScope.SilverSafeData = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
