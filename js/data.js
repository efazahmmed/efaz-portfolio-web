/**
 * Structured portfolio & CV data for Efaz Ahmmed Asfi.
 * Edit this file to update projects, experience, skills, or Cyber theme metadata.
 */
(function (global) {
  'use strict';

  var THEME = {
    id: 'architect',
    name: 'Cyber 3D',
    colors: {
      bg: '#080711',
      primary: '#8b7dff',
      secondary: '#ff4da6',
      accent: '#00f5d4'
    }
  };

  var PROFILE = {
    name: 'Efaz Ahmmed Asfi',
    headlineRoles: [
      'Software Engineering Student',
      'Full-Stack Developer',
      'Student Leader'
    ],
    location: 'Bangladesh',
    phones: ['+880 1873-735191', '+880 1619-041130'],
    email: 'efazahmmed@gmail.com',
    linkedinUrl: 'https://www.linkedin.com/in/efaz-ahmmed-89a21724a',
    linkedinDisplay: 'linkedin.com/in/efaz-ahmmed-89a21724a',
    summary:
      'Software Engineering undergraduate, full-stack developer, and student leader building live web platforms (Softengen.com, RoutineScraperDIU.com) and applying software, AI, and data systems to fisheries safety, climate change, and sustainability.',
    highlights: [
      {
        label: 'Live Platforms',
        value: '02',
        detail: 'Softengen.com · RoutineScraperDIU.com'
      },
      {
        label: 'Projects & Research',
        value: '05',
        detail: 'MARISAFE · Climate AI · Python'
      },
      {
        label: 'Leadership',
        value: 'Secretary',
        detail: 'DIU Software Engineering Club'
      },
      {
        label: 'Degree & Languages',
        value: 'B.Sc. SWE',
        detail: 'DIU (2027) · Bengali, English'
      }
    ]
  };

  var BEACONS_3D = [
    {
      id: 'beacon-fullstack',
      label: 'Platforms',
      sublabel: 'Softengen & RoutineScraperDIU',
      targetSection: '#projects',
      filter: 'platforms',
      position: [-2.8, 1.35, 0.8]
    },
    {
      id: 'beacon-marisafe',
      label: 'MARISAFE',
      sublabel: 'Fishers Safety Network · PSTU',
      targetSection: '#projects',
      filter: 'research',
      position: [2.9, 1.1, -0.4]
    },
    {
      id: 'beacon-climate',
      label: 'Climate AI',
      sublabel: 'ML Research & Publication',
      targetSection: '#projects',
      filter: 'research',
      position: [2.35, -1.45, 1.1]
    },
    {
      id: 'beacon-leadership',
      label: 'DIU SEC',
      sublabel: 'Secretary · CODETRAP',
      targetSection: '#timeline',
      filter: 'leadership',
      position: [-2.55, -1.3, -0.9]
    }
  ];

  var PROJECTS = [
    {
      id: 'routinescraperdiu',
      title: 'RoutineScraperDIU.com',
      subtitle: 'Automated Timetable Platform',
      category: 'platforms',
      categoryLabel: 'Live Platform',
      status: 'Live · Jan 2024 – Present',
      statusType: 'live',
      organization: 'Founder & Developer',
      url: 'https://routinescraperdiu.com',
      urlLabel: 'Visit Site',
      summary:
        'Automated scheduling utility streamlining academic timetables for university students.',
      highlights: [
        'Architected, developed, and deployed end-to-end from design to production.',
        'Powered by Python PDF and web schedule parsing.'
      ],
      stack: ['Python', 'JavaScript', 'HTML5', 'CSS3', 'Cloud Platforms'],
      skills: ['Python', 'JavaScript', 'HTML5', 'CSS3', 'Cloud Platforms', 'Git', 'GitHub'],
      accentGlyph: 'RS'
    },
    {
      id: 'softengen',
      title: 'Softengen.com',
      subtitle: 'Full-Stack Web Platform',
      category: 'platforms',
      categoryLabel: 'Live Platform',
      status: 'Live · Jan 2024 – Present',
      statusType: 'live',
      organization: 'Founder & Developer',
      url: 'https://softengen.com',
      urlLabel: 'Visit Site',
      summary:
        'Responsive UI/UX web platform engineered and maintained across the full SDLC.',
      highlights: [
        'Built with focus on responsive UI/UX and reliable backend performance.',
        'Managed architecture, implementation, and production deployment.'
      ],
      stack: ['React', 'Node.js', 'JavaScript', 'Docker', 'Microservices'],
      skills: ['React', 'Node.js', 'JavaScript', 'HTML5', 'CSS3', 'Docker', 'Microservices', 'Git', 'Adobe Photoshop', 'Adobe Illustrator'],
      accentGlyph: 'SE'
    },
    {
      id: 'fishers-safety-network',
      title: 'Fishers Safety Network',
      subtitle: 'MARISAFE Research Team · PSTU',
      category: 'research',
      categoryLabel: 'Research',
      status: 'Ongoing',
      statusType: 'ongoing',
      organization: 'MARISAFE Research Team, Patuakhali Science and Technology University',
      url: '',
      urlLabel: '',
      summary:
        'Digital safety network platform improving operational safety for fishers.',
      highlights: [
        'Collaborating with the MARISAFE Research Team at PSTU on platform design and development.'
      ],
      stack: ['React', 'Node.js', 'Cloud Platforms', 'Microservices'],
      skills: ['React', 'Node.js', 'JavaScript', 'Cloud Platforms', 'Microservices', 'Git', 'GitHub'],
      accentGlyph: 'MS'
    },
    {
      id: 'climate-ai-research',
      title: 'AI & ML for Climate Change & Sustainability',
      subtitle: 'Applied Research & Publication',
      category: 'research',
      categoryLabel: 'Research',
      status: 'Ongoing',
      statusType: 'ongoing',
      organization: 'Applied Research',
      url: '',
      urlLabel: '',
      summary:
        'Applied AI and machine learning research toward publication for climate resilience and sustainability.',
      highlights: [
        'Leveraging AI/ML and data-driven systems for climate resilience and sustainability.'
      ],
      stack: ['Python', 'AI / ML'],
      skills: ['Python', 'Google Workspace', 'Microsoft Office Suite'],
      accentGlyph: 'AI'
    },
    {
      id: 'pstu-academic-portfolio',
      title: 'Prof. Dr. Md. Sazedul Hoque Portfolio',
      subtitle: 'Faculty of Fisheries · PSTU',
      category: 'automation',
      categoryLabel: 'Web',
      status: 'Completed',
      statusType: 'completed',
      organization: 'Patuakhali Science and Technology University, Bangladesh',
      url: 'https://sazedul-portfolio.pages.dev/',
      urlLabel: 'Visit Site',
      summary:
        'Designed and deployed an academic portfolio website for Prof. Dr. Md. Sazedul Hoque.',
      highlights: [
        'Faculty of Fisheries, Patuakhali Science and Technology University, Bangladesh.'
      ],
      stack: ['HTML5', 'CSS3', 'JavaScript'],
      skills: ['HTML5', 'CSS3', 'JavaScript', 'Adobe Photoshop', 'Adobe Illustrator', 'GitHub'],
      accentGlyph: 'SH'
    },
    {
      id: 'routine-scraper-python',
      title: 'Routine Scraper Utility',
      subtitle: 'Python Automation Tool',
      category: 'automation',
      categoryLabel: 'Automation',
      status: 'Completed',
      statusType: 'completed',
      organization: 'Automation Utility',
      url: '',
      urlLabel: '',
      summary:
        'Parses university PDF documents and web sources to generate personalized class schedules.',
      highlights: [
        'Automates schedule extraction from PDFs and university web sources.'
      ],
      stack: ['Python', 'Git'],
      skills: ['Python', 'Git', 'GitHub'],
      accentGlyph: 'PY'
    },
    {
      id: 'personal-design-portfolio',
      title: 'Developer & Design Portfolio',
      subtitle: 'Responsive Web Application',
      category: 'automation',
      categoryLabel: 'Web & Design',
      status: 'Completed',
      statusType: 'completed',
      organization: 'Personal Application',
      url: '',
      urlLabel: '',
      summary:
        'Responsive web portfolio showcasing full-stack engineering and visual design work.',
      highlights: [
        'Showcases full-stack software projects alongside visual design and media work.'
      ],
      stack: ['HTML5', 'CSS3', 'JavaScript', 'Adobe Photoshop', 'DaVinci Resolve'],
      skills: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Adobe Photoshop', 'Adobe Illustrator', 'Adobe Premiere Pro', 'DaVinci Resolve'],
      accentGlyph: 'DP'
    }
  ];

  var SKILL_GROUPS = [
    {
      id: 'languages',
      label: 'Programming Languages',
      items: ['Java', 'Python', 'C', 'C++', 'JavaScript', 'HTML5', 'CSS3']
    },
    {
      id: 'web',
      label: 'Web & Development Tools',
      items: ['React', 'Node.js', 'Git', 'GitHub']
    },
    {
      id: 'cloud',
      label: 'Cloud & DevOps',
      items: ['Microservices', 'Docker', 'Cloud Platforms']
    },
    {
      id: 'creative',
      label: 'Creative & Design Software',
      items: ['Adobe Photoshop', 'Adobe Illustrator', 'Adobe Premiere Pro', 'DaVinci Resolve']
    },
    {
      id: 'productivity',
      label: 'Productivity & Collaboration',
      items: ['Google Workspace', 'Microsoft Office Suite']
    }
  ];

  var TIMELINE = [
    {
      id: 'exp-founder',
      type: 'experience',
      badge: 'Experience',
      period: 'Jan 2024 – Present',
      title: 'Founder & Developer',
      organization: 'Softengen.com & RoutineScraperDIU.com',
      bullets: [
        'Architected, developed, and deployed RoutineScraperDIU.com, an automated scheduling utility streamlining academic timetables for university students.',
        'Engineered and maintained Softengen.com with a focus on responsive UI/UX design and reliable backend performance.',
        'Managed the end-to-end software development lifecycle from system architecture and implementation to production deployment.'
      ]
    },
    {
      id: 'lead-secretary',
      type: 'leadership',
      badge: 'Leadership',
      period: 'Present',
      title: 'Secretary',
      organization: 'Software Engineering Club, Daffodil International University',
      bullets: [
        'Leading executive operations, organizational coordination, and student technical initiatives within the DIU Software Engineering Club.'
      ]
    },
    {
      id: 'lead-deputy',
      type: 'leadership',
      badge: 'Leadership',
      period: 'Spring 2024 – Fall 2026',
      title: 'Deputy Secretary, Program Organization Wing',
      organization: 'Software Engineering Club, Daffodil International University',
      bullets: [
        'Organized departmental orientation programs for the Department of Software Engineering and supported campus-wide student engagement.',
        'Coordinated and volunteered in flagship CODETRAP programming events (2025 – 2026).'
      ]
    },
    {
      id: 'edu-bsc',
      type: 'education',
      badge: 'Education',
      period: 'Jul 2023 – Present (Expected: 2027)',
      title: 'B.Sc. in Software Engineering',
      organization: 'Daffodil International University',
      bullets: [
        'Relevant Coursework: Data Structures, Algorithms, Software Design.'
      ]
    },
    {
      id: 'lead-contest',
      type: 'leadership',
      badge: 'Contest',
      period: '2024 – 2025',
      title: 'Competitive Programming Participant',
      organization: 'Break the Algorithm Contest, Daffodil International University',
      bullets: [
        'Competed in the Break the Algorithm programming contest, solving algorithmic and data-structure challenges under timed conditions.'
      ]
    },
    {
      id: 'exp-tutor',
      type: 'experience',
      badge: 'Mentorship',
      period: 'Present',
      title: 'Academic Tutor',
      organization: 'Private Tutoring',
      bullets: [
        'Provided individualized instruction to students across Grades 8–12, supporting steady academic progress and strong examination outcomes.'
      ]
    },
    {
      id: 'exp-teacher',
      type: 'experience',
      badge: 'Experience',
      period: 'Jan 2023 – Feb 2024',
      title: 'Teacher',
      organization: 'Siddique Memorial Ideal Academy, Feni',
      bullets: [
        'Delivered structured classroom instruction and managed student cohorts, strengthening communication, mentorship, and leadership capabilities.'
      ]
    },
    {
      id: 'edu-hsc',
      type: 'education',
      badge: 'Education',
      period: '2021',
      title: 'Higher Secondary Certificate (HSC) — Science',
      organization: 'Milestone College, Dhaka · GPA: 4.93 / 5.00',
      bullets: []
    },
    {
      id: 'edu-ssc',
      type: 'education',
      badge: 'Education',
      period: '2019',
      title: 'Secondary School Certificate (SSC) — Science',
      organization: 'Shaheen Academy, Feni · GPA: 4.06 / 5.00',
      bullets: []
    }
  ];

  global.PortfolioData = {
    THEME: THEME,
    PROFILE: PROFILE,
    BEACONS_3D: BEACONS_3D,
    PROJECTS: PROJECTS,
    SKILL_GROUPS: SKILL_GROUPS,
    TIMELINE: TIMELINE
  };
})(window);
