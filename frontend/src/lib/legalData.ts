export interface LegalSection {
  heading: string;
  body: string[];
}

export interface LegalDocument {
  slug: string;
  title: string;
  shortDescription: string;
  category: 'Legal' | 'Compliance' | 'Support';
  effectiveDate: string;
  lastUpdated: string;
  version: string;
  sections: LegalSection[];
  contactInfo?: {
    email: string;
    department?: string;
  };
}

export const LEGAL_DOCUMENTS: Record<string, LegalDocument> = {
  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy',
    shortDescription: 'How Oldverse TV collects, secures, and handles your account data and viewing telemetry.',
    category: 'Legal',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '2.1.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Data Protection & Privacy Desk'
    },
    sections: [
      {
        heading: '1. Introduction & Scope',
        body: [
          'Oldverse TV ("OTV", "we", "our") is committed to protecting the privacy and personal data of our viewers.',
          'This Privacy Policy describes our practices regarding the collection, storage, and processing of personal data when you access our streaming website and applications.',
          'Operating Entity: TheOldverse ([INSERT VERIFIED LEGAL ENTITY NAME]). Primary Market: Republic of India.'
        ]
      },
      {
        heading: '2. Information We Actually Collect',
        body: [
          'Account Credentials: Your full name, email address, cryptographic password hash (Argon2id), and account status.',
          'Viewing & Playback Telemetry: Video resume timestamps, qualified watch metrics (streams >=30 seconds), adaptive bitrate logs, and player error diagnostics.',
          'Technical Diagnostics: Client IP address, browser user-agent, operating system, and secure session identifiers.',
          'Oldverse TV does NOT collect physical financial payment data during free streaming tiers.'
        ]
      },
      {
        heading: '3. Technical Data Security & Storage',
        body: [
          'Passwords are never stored in plaintext. Passwords utilize Argon2id salted key-derivation algorithms.',
          'Session tokens are stored using cryptographically secure random values and validated via HttpOnly cookies.',
          'All web transmissions and video chunk deliveries are protected with TLS 1.3 encryption in transit.'
        ]
      },
      {
        heading: '4. Alignment with Digital Personal Data Protection (DPDP) Act, 2023',
        body: [
          'We recognize the provisions of the Digital Personal Data Protection Act, 2023 and applicable Rules.',
          'Users have the right to request access to their personal data, request correction of inaccurate records, and request account deletion.',
          'Certain provisions of the DPDP Act are subject to phased government notification timelines.'
        ]
      },
      {
        heading: '5. Data Retention & Deletion',
        body: [
          'Account data is retained for the duration of your active subscription or account registration.',
          'Upon account deletion request to support@theoldverse.tv, account records and associated session tokens are purged from active stores within 30 days.'
        ]
      }
    ]
  },

  terms: {
    slug: 'terms',
    title: 'Terms of Use',
    shortDescription: 'General terms and conditions governing your access to and use of Oldverse TV streaming services.',
    category: 'Legal',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '2.2.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Legal Affairs'
    },
    sections: [
      {
        heading: '1. Acceptance of Terms',
        body: [
          'By creating an account or accessing content on Oldverse TV, you agree to comply with and be bound by these Terms of Use.',
          'If you disagree with any part of these terms, you must discontinue your use of the platform.'
        ]
      },
      {
        heading: '2. Eligibility & Account Security',
        body: [
          'Users must be at least 13 years old to register. Viewers under 18 must use the platform with parent or guardian oversight.',
          'You are responsible for safeguarding your login credentials and for all activities occurring under your account.'
        ]
      },
      {
        heading: '3. Limited Streaming License',
        body: [
          'Oldverse TV grants you a personal, non-exclusive, non-transferable, revocable license to access and stream audio-visual content for personal, non-commercial entertainment purposes.',
          'Accessing or viewing content does NOT transfer intellectual property rights or copyright ownership to users.',
          'Screen recording, unauthorized downloading, redistribution, public broadcasting, or circumvention of digital streams is strictly prohibited.'
        ]
      },
      {
        heading: '4. Prohibited Platform Activities',
        body: [
          'You agree not to decompile, reverse-engineer, or disassemble any portion of the video player or backend APIs.',
          'You agree not to deploy automated crawlers, scrapers, or bots that disrupt platform operations or harvest streaming URLs.'
        ]
      },
      {
        heading: '5. Governing Law & Jurisdiction',
        body: [
          'These terms are governed by the laws of India. Any legal disputes arising out of your use of Oldverse TV shall be subject to the competent courts of India.'
        ]
      }
    ]
  },

  cookies: {
    slug: 'cookies',
    title: 'Cookie Policy',
    shortDescription: 'Information about the cookies and local storage tokens used to operate and secure Oldverse TV.',
    category: 'Legal',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '2.0.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Privacy Team'
    },
    sections: [
      {
        heading: '1. What Are Cookies?',
        body: [
          'Cookies are small text files placed on your device by websites you visit.',
          'They allow websites to recognize your browser, maintain logged-in state, and store playback volume and subtitle settings.'
        ]
      },
      {
        heading: '2. Categories of Cookies Used on Oldverse TV',
        body: [
          'Strictly Necessary Cookies: Essential for authentication (otv_session), CSRF security, and basic video playback routing.',
          'Functional Preferences: Local storage entries that save your language preferences, audio volume level, and subtitle styling.',
          'Streaming Diagnostics: Non-invasive telemetry that logs buffering times and streaming error rates to maintain video quality.',
          'Third-Party Advertising Cookies: Oldverse TV does NOT deploy commercial cross-site marketing trackers.'
        ]
      },
      {
        heading: '3. Managing Your Preferences',
        body: [
          'You can customize your cookie preferences at any time using our Cookie Preference Centre via the link in the website footer.',
          'You can also configure your browser to block cookies, though blocking essential cookies will prevent authentication.'
        ]
      }
    ]
  },

  'content-policy': {
    slug: 'content-policy',
    title: 'Content Policy & Classification',
    shortDescription: 'Age classifications, editorial standards, and content compliance under Indian digital media regulations.',
    category: 'Compliance',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.4.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Content Compliance & Editorial Desk'
    },
    sections: [
      {
        heading: '1. Editorial Scope',
        body: [
          'Oldverse TV publishes original feature films, episodic web series, music recordings, and artistic promotional media.',
          'We adhere to high creative standards while maintaining viewer transparency and regulatory compliance.'
        ]
      },
      {
        heading: '2. Age Ratings & Classification (IT Rules, 2021)',
        body: [
          'In alignment with the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, all titles are categorized:',
          '• U (Universal): Suitable for all age groups.',
          '• U/A 7+ and U/A 13+: Suitable with guidance for children under 7 or 13.',
          '• U/A 16+: Content containing mature themes, suitable with guidance for viewers under 16.',
          '• A (Adult 18+): Content reserved strictly for adult viewers.'
        ]
      },
      {
        heading: '3. Content Restrictions',
        body: [
          'We do not permit content that incites violence, violates national sovereignty, defames individuals, or infringes intellectual property rights.',
          'Content with explicit or mature depictions requires age-acknowledgment prior to playback.'
        ]
      }
    ]
  },

  copyright: {
    slug: 'copyright',
    title: 'Copyright & IP Policy',
    shortDescription: 'Intellectual property ownership, licensing rules, and copyright infringement reporting procedure.',
    category: 'Legal',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.3.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Designated Copyright Desk'
    },
    sections: [
      {
        heading: '1. Proprietary Rights',
        body: [
          'All cinematographic films, sound recordings, screenplays, musical compositions, artwork, and brand marks on Oldverse TV are owned by TheOldverse or licensed from respective copyright owners.',
          'Unlicensed copying, downloading, distribution, or public performance is an actionable violation under the Copyright Act, 1957.'
        ]
      },
      {
        heading: '2. Copyright Infringement Reporting',
        body: [
          'If you believe that your copyrighted work is hosted on Oldverse TV without authorization, please email support@theoldverse.tv with:',
          '• Identification of the copyrighted work claimed to be infringed.',
          '• Direct URL or specific title on Oldverse TV where the material appears.',
          '• Proof of ownership or authorization to act on behalf of the owner.',
          '• A good-faith statement and authorized electronic signature.'
        ]
      },
      {
        heading: '3. Verification & Resolution',
        body: [
          'Our legal desk reviews valid complaints expeditiously and takes appropriate investigative or corrective actions in accordance with applicable laws.'
        ]
      }
    ]
  },

  subscription: {
    slug: 'subscription',
    title: 'Subscription & Payment Policy',
    shortDescription: 'Transparent disclosure regarding platform access, free tiers, and future premium services.',
    category: 'Compliance',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.2.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Billing & Subscriptions'
    },
    sections: [
      {
        heading: '1. Current Platform Model: 100% Free Streaming',
        body: [
          'Oldverse TV currently provides full streaming access to our published catalog free of charge.',
          'No payment gateway is active for general streaming, and no subscription billing fees are charged to registered viewers.'
        ]
      },
      {
        heading: '2. Future Paid Tiers',
        body: [
          'If paid subscription tiers, pay-per-view cinema passes, or ad-free premium tiers are introduced in the future, full pricing details, billing cycles, and payment methods will be clearly disclosed prior to purchase.'
        ]
      }
    ]
  },

  refund: {
    slug: 'refund',
    title: 'Refund & Cancellation Policy',
    shortDescription: 'Policy governing transaction cancellations, duplicate charges, and refund requests.',
    category: 'Legal',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.1.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Customer Accounts'
    },
    sections: [
      {
        heading: '1. Free Service Scope',
        body: [
          'Because Oldverse TV currently provides free access with no paid subscriptions, no user fees are collected.',
          'Consequently, refund disputes are not applicable to standard streaming accounts at this time.'
        ]
      },
      {
        heading: '2. Protection for Future Commercial Transactions',
        body: [
          'In the event of future paid transactions, any duplicate charges, technical failures preventing service access, or billing errors will be eligible for investigation and refund within statutory timeframes.',
          'This policy will never exclude statutory rights under the Consumer Protection Act, 2019.'
        ]
      }
    ]
  },

  'community-guidelines': {
    slug: 'community-guidelines',
    title: 'Community Guidelines',
    shortDescription: 'Standards of conduct for viewer reviews, interactions, and feedback on Oldverse TV.',
    category: 'Support',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.2.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Community Safety'
    },
    sections: [
      {
        heading: '1. Purpose & Spirit',
        body: [
          'Oldverse TV is a platform dedicated to cinematic art, creative storytelling, and constructive viewer discussion.',
          'We expect all community members to engage respectfully.'
        ]
      },
      {
        heading: '2. Prohibited Conduct in Reviews & Comments',
        body: [
          'Hate speech, harassment, abusive language, or discrimination based on religion, caste, race, gender, or sexual orientation.',
          'Defamatory remarks, personal attacks, or commercial advertising and spam.',
          'Posting major narrative spoilers without clear spoiler tags.'
        ]
      },
      {
        heading: '3. Enforcement',
        body: [
          'Reviews violating these guidelines will be removed during moderation.',
          'Persistent violations may result in account review or suspension.'
        ]
      }
    ]
  },

  disclaimer: {
    slug: 'disclaimer',
    title: 'Platform Disclaimer',
    shortDescription: 'Important notices regarding streaming availability, network dependencies, and service limitations.',
    category: 'Legal',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.1.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Legal Operations'
    },
    sections: [
      {
        heading: '1. Service Availability',
        body: [
          'Oldverse TV aims to provide continuous, high-definition streaming.',
          'However, uninterrupted playback depends upon end-user internet connectivity, ISP routing, device compatibility, and CDN edge availability.'
        ]
      },
      {
        heading: '2. Creative Expression Disclaimer',
        body: [
          'All films and series featured on Oldverse TV are works of creative fiction or artistic expression.',
          'Characters, events, and dialogues are fictional or artistic representations and are not intended to reflect on any living person or community.'
        ]
      }
    ]
  },

  grievance: {
    slug: 'grievance',
    title: 'Grievance Redressal Policy',
    shortDescription: 'Structured complaint handling procedure under Rule 11 of the Information Technology Rules, 2021.',
    category: 'Compliance',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.5.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Designated Grievance Redressal Desk'
    },
    sections: [
      {
        heading: '1. Three-Tier Grievance Mechanism (IT Rules, 2021)',
        body: [
          'Under the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, Oldverse TV provides a structured grievance mechanism:',
          '• Level I: Publisher level grievance redressal by the designated Grievance Officer.',
          '• Level II: Self-regulating body of publishers recognized by the Ministry of Information & Broadcasting.',
          '• Level III: Oversight mechanism by the Central Government Inter-Departmental Committee.'
        ]
      },
      {
        heading: '2. Designated Grievance Officer Information',
        body: [
          'Officer Name: [INSERT VERIFIED GRIEVANCE OFFICER NAME]',
          'Designation: Grievance Officer — Oldverse TV',
          'Operating Entity: TheOldverse ([INSERT VERIFIED LEGAL ENTITY NAME])',
          'Email for Grievances: support@theoldverse.tv (Subject: "Grievance — IT Rules 2021")',
          'Postal Address: [INSERT VERIFIED REGISTERED OFFICE ADDRESS, INDIA]'
        ]
      },
      {
        heading: '3. Timelines & Procedure',
        body: [
          'Acknowledgment: Grievances are acknowledged within 24 hours of receipt with a unique tracking reference number.',
          'Disposal: Complaints are investigated and redressed within 15 days of receipt in accordance with statutory guidelines.'
        ]
      }
    ]
  },

  accessibility: {
    slug: 'accessibility',
    title: 'Accessibility Statement',
    shortDescription: 'Our commitment to digital accessibility, inclusive video playback, and assistive technology support.',
    category: 'Support',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.2.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Accessibility & User Experience'
    },
    sections: [
      {
        heading: '1. Commitment to Inclusive Entertainment',
        body: [
          'Oldverse TV is committed to ensuring digital accessibility for viewers of all abilities, adhering to WCAG 2.1 Level AA principles.'
        ]
      },
      {
        heading: '2. Implemented Accessibility Features',
        body: [
          '• Keyboard Navigation: Full tab and arrow key control for the web player (Space for play/pause, M for mute, F for fullscreen).',
          '• High Contrast Subtitles: Scalable closed captions with high contrast backgrounds.',
          '• Semantic Structure: Proper ARIA landmarks and screen-reader accessible control labels.'
        ]
      },
      {
        heading: '3. Feedback',
        body: [
          'If you encounter accessibility barriers, please contact our team at support@theoldverse.tv.'
        ]
      }
    ]
  },

  faq: {
    slug: 'faq',
    title: 'Frequently Asked Questions',
    shortDescription: 'Answers to common questions about Oldverse TV accounts, video streaming quality, and device compatibility.',
    category: 'Support',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.2.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Support Desk'
    },
    sections: [
      {
        heading: 'Is Oldverse TV free to watch?',
        body: [
          'Yes! Currently, all original series, feature films, and music videos on Oldverse TV are available for free streaming to all registered viewers.'
        ]
      },
      {
        heading: 'What video quality is available?',
        body: [
          'Our productions stream in up to 4K Ultra HD with adaptive bitrate switching depending on your internet connection speed.'
        ]
      },
      {
        heading: 'Which devices are supported?',
        body: [
          'You can stream on desktop web browsers (Chrome, Edge, Firefox, Safari), modern mobile browsers on Android and iOS, and cast to smart TVs.'
        ]
      },
      {
        heading: 'How do I resume where I left off?',
        body: [
          'Our video player automatically saves your watch progress so you can pick up directly from your "Continue Watching" row on the home screen.'
        ]
      }
    ]
  },

  help: {
    slug: 'help',
    title: 'Help Centre',
    shortDescription: 'Guides and assistance for account setup, streaming issues, and playback troubleshooting.',
    category: 'Support',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.2.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Technical Support'
    },
    sections: [
      {
        heading: 'Video Playback Troubleshooting',
        body: [
          '• If a video fails to play or buffers repeatedly, refresh your browser or check your network connection speed.',
          '• Ensure hardware acceleration is enabled in your browser settings for smooth 4K playback.'
        ]
      },
      {
        heading: 'Account & Password Assistance',
        body: [
          '• If you forgot your password, use the "Forgot Password" link on the sign-in screen to receive a secure reset link.',
          '• To update your profile name or details, navigate to Account Settings from the top right profile menu.'
        ]
      },
      {
        heading: 'Contacting Support',
        body: [
          'Our support team is available via email at support@theoldverse.tv. We typically reply within 24–48 hours.'
        ]
      }
    ]
  },

  corporate: {
    slug: 'corporate',
    title: 'Corporate Information',
    shortDescription: 'Verified platform operator details and legal entity disclosures for Oldverse TV.',
    category: 'Compliance',
    effectiveDate: '1 January 2026',
    lastUpdated: '19 November 2026',
    version: '1.2.0',
    contactInfo: {
      email: 'support@theoldverse.tv',
      department: 'Corporate Secretariat'
    },
    sections: [
      {
        heading: 'Platform Operator & Brand',
        body: [
          'Platform Name: Oldverse TV (OTV)',
          'Brand Operator: TheOldverse',
          'Platform Category: OTT Entertainment & Digital Streaming Platform',
          'Primary Market: Republic of India'
        ]
      },
      {
        heading: 'Legal Entity Details',
        body: [
          'Registered Legal Entity Name: [INSERT VERIFIED LEGAL ENTITY NAME]',
          'Corporate Identification Number (CIN): [INSERT VERIFIED CIN, IF INCORPORATED IN INDIA]',
          'Registered Office Address: [INSERT VERIFIED REGISTERED OFFICE ADDRESS, INDIA]',
          'GSTIN: [INSERT VERIFIED GST NUMBER, IF APPLICABLE]'
        ]
      },
      {
        heading: 'Official Communications',
        body: [
          'General & Viewer Inquiries: support@theoldverse.tv',
          'Grievance & Legal Communications: support@theoldverse.tv',
          'Hosting & Cloud Infrastructure: Centralized Cloud Delivery & Storage Networks'
        ]
      }
    ]
  }
};
