const Job = require('../models/Job.model');
const { generateEmbedding } = require('../services/ai.service');

// Pre-seeded job descriptions for the platform
const seedJobs = [
  {
    title: 'Senior Software Engineer',
    company: 'TechCorp Inc.',
    description: 'We are looking for a Senior Software Engineer to join our backend team. You will design, develop, and maintain scalable services using Node.js and Python. Strong system design skills required.',
    requirements: ['5+ years experience', 'Node.js', 'Python', 'PostgreSQL', 'AWS', 'Docker'],
    skills: ['Node.js', 'Python', 'PostgreSQL', 'AWS', 'Docker', 'Kubernetes', 'REST APIs', 'System Design'],
    location: 'Remote',
    type: 'full-time',
    level: 'senior',
    salary: { min: 130000, max: 180000, currency: 'USD' }
  },
  {
    title: 'Full Stack Developer',
    company: 'StartupXYZ',
    description: 'Join our fast-growing startup as a Full Stack Developer. Build amazing features using React and Node.js. Work in an agile environment with a talented team.',
    requirements: ['3+ years experience', 'React.js', 'Node.js', 'MongoDB', 'Git'],
    skills: ['React.js', 'Node.js', 'MongoDB', 'TypeScript', 'Express.js', 'Git', 'Agile', 'REST APIs'],
    location: 'San Francisco, CA',
    type: 'full-time',
    level: 'mid',
    salary: { min: 100000, max: 140000, currency: 'USD' }
  },
  {
    title: 'Machine Learning Engineer',
    company: 'AI Innovations',
    description: 'Build and deploy machine learning models at scale. Work with large datasets, implement deep learning algorithms, and optimize model performance.',
    requirements: ['Python', 'TensorFlow or PyTorch', 'ML/DL knowledge', 'Data pipelines', 'Cloud ML services'],
    skills: ['Python', 'TensorFlow', 'PyTorch', 'scikit-learn', 'MLOps', 'AWS SageMaker', 'Data Science', 'NLP'],
    location: 'New York, NY',
    type: 'full-time',
    level: 'mid',
    salary: { min: 140000, max: 200000, currency: 'USD' }
  },
  {
    title: 'Frontend Developer',
    company: 'DesignStudio',
    description: 'Create stunning, performant user interfaces using React and modern CSS. Collaborate with designers to implement pixel-perfect designs.',
    requirements: ['React.js', 'CSS/SCSS', 'TypeScript', 'Performance optimization', 'Accessibility'],
    skills: ['React.js', 'TypeScript', 'CSS', 'SCSS', 'Figma', 'Webpack', 'Testing-Library', 'Accessibility'],
    location: 'Remote',
    type: 'full-time',
    level: 'mid',
    salary: { min: 90000, max: 130000, currency: 'USD' }
  },
  {
    title: 'DevOps Engineer',
    company: 'CloudSystems',
    description: 'Manage and improve our CI/CD pipelines, infrastructure as code, and cloud infrastructure. Ensure high availability and performance.',
    requirements: ['AWS/GCP/Azure', 'Kubernetes', 'Terraform', 'Docker', 'CI/CD'],
    skills: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'Jenkins', 'GitHub Actions', 'Linux', 'Monitoring'],
    location: 'Remote',
    type: 'full-time',
    level: 'senior',
    salary: { min: 120000, max: 170000, currency: 'USD' }
  },
  {
    title: 'Data Scientist',
    company: 'DataDriven Co.',
    description: 'Analyze complex datasets, build predictive models, and generate insights to drive business decisions. Strong statistics background required.',
    requirements: ['Python', 'R', 'SQL', 'Statistics', 'Machine Learning', 'Data Visualization'],
    skills: ['Python', 'R', 'SQL', 'Pandas', 'NumPy', 'Matplotlib', 'Machine Learning', 'Statistics'],
    location: 'Chicago, IL',
    type: 'full-time',
    level: 'mid',
    salary: { min: 110000, max: 155000, currency: 'USD' }
  },
  {
    title: 'Backend Developer',
    company: 'FinTech Solutions',
    description: 'Build secure, high-performance backend services for financial applications. Experience with payment systems and compliance is a plus.',
    requirements: ['Java or Go', 'Microservices', 'PostgreSQL', 'Security', 'API Design'],
    skills: ['Java', 'Go', 'PostgreSQL', 'Redis', 'Kafka', 'Microservices', 'Docker', 'Security'],
    location: 'Austin, TX',
    type: 'full-time',
    level: 'senior',
    salary: { min: 125000, max: 175000, currency: 'USD' }
  },
  {
    title: 'iOS Developer',
    company: 'MobileFirst',
    description: 'Build exceptional iOS applications using Swift. Collaborate with product and design teams to deliver world-class mobile experiences.',
    requirements: ['Swift 5+', 'SwiftUI', 'UIKit', 'Xcode', 'App Store deployment'],
    skills: ['Swift', 'SwiftUI', 'UIKit', 'Xcode', 'Core Data', 'REST APIs', 'Git', 'TestFlight'],
    location: 'Seattle, WA',
    type: 'full-time',
    level: 'mid',
    salary: { min: 105000, max: 150000, currency: 'USD' }
  }
];

/**
 * @desc    Get all active jobs
 * @route   GET /api/jobs
 * @access  Private
 */
const getJobs = async (req, res) => {
  try {
    const { search, level, type, page = 1, limit = 10 } = req.query;
    const filter = { isActive: true };

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { skills: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    if (level) filter.level = level;
    if (type) filter.type = type;

    const total = await Job.countDocuments(filter);
    const jobs = await Job.find(filter)
      .select('-embedding')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({ success: true, jobs, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch jobs.' });
  }
};

/**
 * @desc    Create a new job listing
 * @route   POST /api/jobs
 * @access  Private
 */
const createJob = async (req, res) => {
  try {
    const { title, company, description, requirements, skills, location, type, level, salary } = req.body;

    if (!title || !company || !description) {
      return res.status(400).json({ error: 'Title, company, and description are required.' });
    }

    // Generate embedding for the job
    const jobText = `${title} ${company} ${description} ${(requirements || []).join(' ')} ${(skills || []).join(' ')}`;
    let embedding = [];
    try {
      embedding = await generateEmbedding(jobText);
    } catch (e) {
      console.warn('Job embedding failed:', e.message);
    }

    const job = await Job.create({
      title, company, description, requirements, skills, location, type, level, salary,
      embedding, createdBy: req.user.id
    });

    res.status(201).json({ success: true, message: 'Job created successfully!', job });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create job.' });
  }
};

/**
 * @desc    Seed default jobs (run once)
 * @route   POST /api/jobs/seed
 * @access  Private
 */
const seedDefaultJobs = async (req, res) => {
  try {
    const existing = await Job.countDocuments();
    if (existing > 0) {
      return res.json({ success: true, message: `${existing} jobs already exist. No seeding needed.` });
    }

    // Generate embeddings for all seed jobs
    const jobsWithEmbeddings = await Promise.all(
      seedJobs.map(async (job) => {
        const jobText = `${job.title} ${job.company} ${job.description} ${job.requirements.join(' ')} ${job.skills.join(' ')}`;
        let embedding = [];
        try {
          embedding = await generateEmbedding(jobText);
        } catch (e) {
          console.warn('Seed embedding failed:', e.message);
        }
        return { ...job, embedding };
      })
    );

    await Job.insertMany(jobsWithEmbeddings);

    res.json({ success: true, message: `✅ Seeded ${jobsWithEmbeddings.length} jobs successfully!` });
  } catch (error) {
    console.error('Seed jobs error:', error);
    res.status(500).json({ error: 'Failed to seed jobs.' });
  }
};

module.exports = { getJobs, createJob, seedDefaultJobs };
