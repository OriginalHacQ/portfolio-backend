const express = require('express');
const multer = require('multer');
const path = require('path');
const Project = require('../models/Project');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow images, videos, and documents
    const allowedTypes = /jpeg|jpg|png|gif|mp4|mov|avi|pdf|doc|docx|txt/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

// GET all projects
router.get('/', async (req, res) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET a single project
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }
    res.json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST create new project
router.post('/', upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'video', maxCount: 1 },
  { name: 'documents', maxCount: 5 }
]), async (req, res) => {
  try {
    const {
      title,
      description,
      technologies,
      githubUrl,
      liveUrl,
      featured
    } = req.body;

    // Parse technologies if it's a string
    let techArray = technologies;
    if (typeof technologies === 'string') {
      techArray = technologies.split(',').map(tech => tech.trim());
    }

    const projectData = {
      title,
      description,
      technologies: techArray,
      githubUrl,
      liveUrl,
      featured: featured === 'true'
    };

    // Handle file uploads
    if (req.files) {
      if (req.files.image) {
        projectData.image = req.files.image[0].path;
      }
      if (req.files.video) {
        projectData.video = req.files.video[0].path;
      }
      if (req.files.documents) {
        projectData.documents = req.files.documents.map(file => ({
          name: file.originalname,
          path: file.path
        }));
      }
    }

    const project = new Project(projectData);
    const savedProject = await project.save();
    res.status(201).json(savedProject);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PUT update project
router.put('/:id', upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'video', maxCount: 1 },
  { name: 'documents', maxCount: 5 }
]), async (req, res) => {
  try {
    const {
      title,
      description,
      technologies,
      githubUrl,
      liveUrl,
      featured
    } = req.body;

    // Parse technologies if it's a string
    let techArray = technologies;
    if (typeof technologies === 'string') {
      techArray = technologies.split(',').map(tech => tech.trim());
    }

    const updateData = {
      title,
      description,
      technologies: techArray,
      githubUrl,
      liveUrl,
      featured: featured === 'true'
    };

    // Handle file uploads
    if (req.files) {
      if (req.files.image) {
        updateData.image = req.files.image[0].path;
      }
      if (req.files.video) {
        updateData.video = req.files.video[0].path;
      }
      if (req.files.documents) {
        updateData.documents = req.files.documents.map(file => ({
          name: file.originalname,
          path: file.path
        }));
      }
    }

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE project
router.delete('/:id', async (req, res) => {
  try {
    const id = req.params.id
    // Validate ObjectId to avoid CastError
    const isValidObjectId = id && id.match(/^[a-fA-F0-9]{24}$/)
    if (!isValidObjectId) {
      return res.status(400).json({ message: 'Invalid project id' })
    }

    const project = await Project.findByIdAndDelete(id)
    if (!project) {
      return res.status(404).json({ message: 'Project not found' })
    }
    res.json({ message: 'Project deleted successfully' })
  } catch (error) {
    // Standardize server error
    res.status(500).json({ message: 'Server error deleting project' })
  }
})

module.exports = router;
