export const defaultContent={
 name:'Pranav Kalbande',heroFirst:'PRANAV',heroLast:'KALBANDE',role:'ARCHITECTURE & INTERIOR DESIGN',heroTitle:'Thoughtful design.\nMeaningful spaces.',heroText:'Exploring the relationship between people, spaces and the environment.',heroImage:'/images/hero.webp',heroCredit:'Illustrative render · SplitShire',heroCreditUrl:'https://www.splitshire.com/images/the-modern-minimalist-house-amidst-greenery-iVwS',
 location:'Pune, Maharashtra, India',city:'Pune',degree:'B.Arch',college:'D. Y. Patil College of Architecture, Akurdi',education:'Second year · Expected 2029',
 aboutTitle:'Inspired by people.\nGrounded in context.',aboutText:'I am Pranav Kalbande, an architecture student passionate about exploring the relationship between people, spaces and the environment.',aboutMore:'My interests include contemporary architecture, sustainable design and interior architecture. I develop spaces that balance aesthetics, functionality and human experiences.',aboutImage:'/images/about.jpg',
 values:'Human-centric|People at the heart of design.\nContextual|Connected to nature and place.\nFunctional|Thoughtful, practical spaces.',
 skillsTitle:'Ideas, tools and curiosity.',skillsText:'Interested in thoughtful, functional and environmentally conscious design, with a focus on contemporary spaces and human experiences.',skillCards:'Contemporary design|Modern, minimalist and contemporary architectural styles.\nSustainable thinking|Exploring connections between architecture, nature and context.\nHuman-centric spaces|Functional space planning and interior architecture.\nObserve & explore|Photography, travelling and discovering new places and architectural spaces.',
 softwareLevel:'Intermediate',software:'AutoCAD, SketchUp, Lumion, Adobe Photoshop, V-Ray, Canva',interests:'Contemporary Architecture, Sustainable Architecture, Interior Architecture, Modern Architecture, Human-Centric Design, Contextual Architecture, Functional Space Planning',
 workTitle:'Ideas taking form.',workText:'A selection of academic projects. Detailed project drawings, design development and original visualisations will be added as the project materials are supplied.',
 philosophyTitle:'Spaces that connect.',philosophy:'Architecture is about creating meaningful spaces that connect people, nature and their surroundings.',experienceTitle:'Learning is ongoing.',experience:'Workshops, competitions, internships, exhibitions, certificates and achievements will be featured here when details are available.',
 resumeTitle:'Want to know more about me?',resumeText:'Download the current profile and academic portfolio drafts. Original CV and project documentation are still pending.',cv:'/downloads/profile-draft.pdf',cvLabel:'Profile draft',portfolioPdf:'/downloads/portfolio-draft.pdf',portfolioLabel:'Portfolio draft',
 contactTitle:'Let’s make room\nfor possibility.',contactText:"Have a project, opportunity or idea? I'd love to hear from you.",email:'pranavkalbande6@gmail.com',instagram:'https://www.instagram.com/pranav.kalbande/',linkedin:'https://www.linkedin.com/in/pranav-arun-kalbande-1980a9340/',
 exploreTitle:'From idea to experience.',exploreText:'Explore the interactive tools using sample visualizations while original project material is being prepared.',sketchbookTitle:'Study of form.',sketchbookText:'Illustrative visual studies, awaiting original drawings and design notes.'
};
export const contentGroups=[
 ['Brand & hero',['name','heroFirst','heroLast','role','heroTitle','heroText','heroImage','heroCredit','heroCreditUrl']],
 ['About & education',['location','city','degree','college','education','aboutTitle','aboutText','aboutMore','aboutImage','values']],
 ['Skills & work',['skillsTitle','skillsText','skillCards','softwareLevel','software','interests','workTitle','workText']],
 ['Design & experience',['philosophyTitle','philosophy','experienceTitle','experience','exploreTitle','exploreText','sketchbookTitle','sketchbookText']],
 ['CV & portfolio',['resumeTitle','resumeText','cv','cvLabel','portfolioPdf','portfolioLabel']],
 ['Contact & socials',['contactTitle','contactText','email','instagram','linkedin']]
];
export const isPublished=p=>p.status!=='draft';
export const imageKeys=['heroImage','aboutImage'];
export const docKeys=['cv','portfolioPdf'];
