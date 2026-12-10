import type {PortfolioDocument,Project,Reference} from './models'
const projects:Project[]=[
 { _id:'project.trashnetx',_type:'project',title:'TrashNetX',slug:{current:'trashnetx'},category:'AI/ML research',summary:'A machine learning system for waste image classification, incorporating image preprocessing, model development and validation.',technologies:['Python','Scikit-learn'],order:1,visible:true },
 { _id:'project.storeit',_type:'project',title:'StoreIt Web',slug:{current:'storeit-web'},category:'Cloud storage & web development',summary:'A cloud storage platform with user authentication and structured file management.',order:2,visible:true },
 { _id:'project.resume',_type:'project',title:'AI Resume Analyser',slug:{current:'ai-resume-analyser'},category:'AI applications',summary:'An AI-powered application that automates résumé analysis and delivers structured evaluations using Puter.js.',technologies:['Puter.js'],order:3,visible:true },
 { _id:'project.mcq',_type:'project',title:'MCQ Test Maker',slug:{current:'mcq-test-maker'},category:'Automation & education',summary:'A platform that automatically transforms CSV content into multiple-choice questions.',order:4,visible:true },
 { _id:'project.tictactoe',_type:'project',title:'Tic Tac Toe Web Game',slug:{current:'tic-tac-toe'},category:'Web development & containerization',summary:'A multiplayer web application built using Next.js and Docker with containerized deployment.',technologies:['Next.js','Docker'],order:5,visible:true },
 { _id:'project.shinobi',_type:'project',title:'Shinobi Black VS Code Theme',slug:{current:'shinobi-black'},category:'Developer tools',summary:'A published VS Code theme extension with custom syntax highlighting and TextMate token scopes.',technologies:['Visual Studio Code','TextMate'],order:6,visible:true }
]
const featured:Reference[]=projects.slice(0,3).map((p,i)=>({_type:'reference',_ref:p._id,_key:'featured-'+i}))
export const seedDocuments:PortfolioDocument[]=[
 ...projects,
 {_id:'profile',_type:'profile',name:'Sanjay Baskar',headline:'Software Development Aspirant',availability:'Available for freelance',bio:"I'm a Computer Science and Engineering student specializing in Information Technology at SRM Institute of Science and Technology, graduating in 2027. My interests lie at the intersection of software engineering, artificial intelligence and system development. I enjoy transforming complex problems into practical applications, exploring emerging technologies and building solutions with real-world relevance. With hands-on experience in AI/ML research, web development and cloud technologies, alongside solving over 350 problems on LeetCode, I continuously strengthen both my engineering fundamentals and practical development skills. I believe in learning through experimentation, building with purpose and improving through iteration.",leetcodeSolved:350,scholarshipYears:3},
 {_id:'homepage',_type:'homepage',title:'Building intelligent systems and meaningful digital experiences.',intro:'I turn complex problems into practical software through engineering, research and continuous exploration.',eyebrow:'Engineering · Research · Innovation',primaryCta:'Explore my work',secondaryCta:'View résumé',featuredProjects:featured},
 {_id:'siteSettings',_type:'siteSettings',title:'Sanjay Baskar | Portfolio',siteUrl:'https://sanjaybaskar.me',github:'https://github.com/masked-shinobi',linkedin:'https://www.linkedin.com/in/sanjay-baskar-30a289377/',email:'maskedprogrammer.in@gmail.com',sections:['projects','about','skills','experience','education','achievements','certifications','activities','services','articles','contact'].map(key=>({_key:key,key,enabled:key!=='articles'})),seo:{title:'Sanjay Baskar | Software Development & AI/ML Research',description:'Explore Sanjay Baskar’s software projects, AI/ML research, experience, academic achievements and technical skills.'}},
 {_id:'experience.kfu',_type:'experience',title:'Research Intern – AI/ML',organization:'King Faisal University',kind:'Internship',start:'2025-05',end:'2026-05',ongoing:false,highlights:['Developed machine learning models for waste image classification using Python and Scikit-learn.','Implemented image preprocessing and model validation pipelines.'],order:1,visible:true},
 {_id:'experience.infosys',_type:'experience',title:'Virtual Intern – Python Development',organization:'Infosys Springboard',kind:'Virtual internship',start:'2025-09',end:'2025-11',ongoing:false,highlights:['Built modular Python applications.','Practiced debugging, testing and error-handling workflows.'],order:2,visible:true},
 {_id:'experience.cj',_type:'experience',title:'UI/UX & Web Intern',organization:'CJ Network and Smartcookie (via AICTE)',kind:'Internship',start:'2025-04',end:'2025-09',ongoing:false,highlights:['Designed responsive user interface workflows.','Improved usability through A/B testing, bug fixes and iterative feedback.'],order:3,visible:true},
 {_id:'experience.forage',_type:'experience',title:'Software Engineering Virtual Job Simulations',organization:'Forage',kind:'Virtual job simulation',start:'2024',end:'2024',ongoing:false,highlights:['Completed practical simulations involving APIs, DevOps, QA testing and Agile workflows.','Practiced debugging and regression testing.'],order:4,visible:true},
 {_id:'education.srm',_type:'education',title:'B.Tech – Computer Science and Engineering (Information Technology specialization)',institution:'SRM Institute of Science and Technology',location:'Chennai, India',graduationYear:2027,cgpa:9.9,cgpaScale:10,highlights:['Merit scholarship in Years I, II and III.','Topped the merit list in Years II and III.'],order:1,visible:true},
 ...([
 ['programming','Programming languages',['C++','Python','Java']],
 ['web','Web development',['React.js','Node.js','Next.js','REST APIs']],
 ['ai','AI/ML',['TensorFlow','Keras','CNNs','NLP','Scikit-learn','Pandas']],
 ['database','Databases',['PostgreSQL','MongoDB','Oracle DB','Firebase']],
 ['cloud','Cloud & DevOps',['AWS (IAM, S3, EC2)','Docker','Kubernetes','Linux']],
 ['core','Core computer science',['Data Structures and Algorithms','OOP','DBMS','Operating Systems','Computer Networks']],
 ['testing','Testing & quality',['PyTest','Unit Testing','Selenium (Basics)','Debugging']]
 ] as const).map(([id,title,skills],i)=>({_id:'skill.'+id,_type:'skillCategory' as const,title,skills:[...skills],order:i+1,visible:true})),
 ...([
 ['mongodb','MongoDB Certified Developer Associate – Node.js','MongoDB',2026],
 ['cs50x','CS50x','Harvard CS50',2024],
 ['cs50ai','CS50 AI','Harvard CS50',2024],
 ['nptel','Data Structures and Algorithms in Python','NPTEL',2024],
 ['oracle','Oracle Foundations Associate','Oracle',2025]
 ] as const).map(([id,title,issuer,year],i)=>({_id:'certification.'+id,_type:'certification' as const,title,issuer,year,order:i+1,visible:true})),
 {_id:'achievement.grid',_type:'achievement',title:'National Semifinalist',organization:'Flipkart GRID 8.0',summary:'Advanced to the national semifinal round of Flipkart’s engineering challenge.',order:1,visible:true},
 {_id:'achievement.ieee',_type:'achievement',title:'First Prize',organization:'IEEE E-Jigyasa Project Expo',year:2024,summary:'Secured first prize for innovation in Smart Home Automation.',order:2,visible:true},
 {_id:'activity.codecraft',_type:'activity',title:'CODE CRAFT CHASE Hackathon',role:'Organizing Member',dateLabel:'March 2025',order:1,visible:true},
 {_id:'activity.community',_type:'activity',title:'Community Connect',role:'Volunteer',summary:'Health and education awareness initiatives.',order:2,visible:true},
 ...([
 ['software','Software development','service','Web applications, APIs and practical software solutions.'],
 ['ai','AI/ML research and development','service','Machine learning experiments and intelligent applications.'],
 ['data','Data engineering','service','Data processing, transformation and management.'],
 ['consulting','Technology consultation','service','Technical guidance and solution planning.'],
 ['robotics','Robotics & reinforcement learning','researchInterest','Exploration of intelligent agents and autonomous systems.']
 ] as const).map(([id,title,kind,summary],i)=>({_id:'service.'+id,_type:'service' as const,title,kind,summary,order:i+1,visible:true}))
]
