// MINIMAL WORKING SERVER - Replace your server.js with this
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

console.log('🚀 MINIMAL SERVER STARTING...');

// In-memory storage for demo
let projects = [
    {
        id: 1,
        name: "Mumbai Green H2 Plant",
        producer: "0x1B5967e6b6fC43CA9ca5Da7545D58119Eb5e843f",
        expectedProduction: 5000,
        totalBudget: "100",
        disbursed: "0",
        status: 0, // Pending
        milestones: 0
    }
];

let projectIdCounter = 2;

// Root route
app.get('/', (req, res) => {
    res.json({
        message: '🌱 Green Hydrogen Backend (Minimal Version)',
        status: 'running',
        endpoints: {
            test: '/api/test',
            projects: '/api/projects/all',
            submit: 'POST /api/projects/submit',
            approve: 'POST /api/projects/approve'
        }
    });
});

// Test route
app.get('/api/test', (req, res) => {
    console.log('📞 API Test called');
    res.json({
        message: '🚀 Backend is working!',
        timestamp: new Date().toISOString(),
        status: 'success'
    });
});

// Get all projects
app.get('/api/projects/all', (req, res) => {
    console.log('📋 Projects requested - returning:', projects.length, 'projects');
    res.json({ 
        projects: projects,
        count: projects.length 
    });
});

// Submit project
app.post('/api/projects/submit', (req, res) => {
    try {
        const { name, expectedProduction, totalBudget, producerAddress } = req.body;
        
        console.log('📝 Project submission:', { name, expectedProduction, totalBudget });
        
        const newProject = {
            id: projectIdCounter++,
            name,
            producer: producerAddress,
            expectedProduction: parseInt(expectedProduction),
            totalBudget: totalBudget.toString(),
            disbursed: "0",
            status: 0, // Pending
            milestones: 0
        };
        
        projects.push(newProject);
        console.log('✅ Project added! Total projects:', projects.length);
        
        res.json({
            success: true,
            projectId: newProject.id,
            message: 'Project submitted successfully'
        });
        
    } catch (error) {
        console.error('❌ Submit error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Approve project
app.post('/api/projects/approve', (req, res) => {
    try {
        const { projectId } = req.body;
        console.log('🏛️ Approving project:', projectId);
        
        const project = projects.find(p => p.id == projectId);
        if (project) {
            project.status = 1; // Approved
            console.log('✅ Project approved!');
            res.json({ success: true, message: 'Project approved' });
        } else {
            res.status(404).json({ error: 'Project not found' });
        }
        
    } catch (error) {
        console.error('❌ Approve error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Submit milestone
app.post('/api/milestones/submit', (req, res) => {
    try {
        const { projectId, actualProduction } = req.body;
        console.log('📊 Milestone submission:', { projectId, actualProduction });
        
        const project = projects.find(p => p.id == projectId);
        if (project && project.status === 1) {
            // Simulate auto-payment if production >= 80% of expected
            const threshold = project.expectedProduction * 0.8;
            const paymentTriggered = actualProduction >= threshold;
            const paymentAmount = paymentTriggered ? (actualProduction * 0.005).toString() : "0"; // 0.005 ETH per kg
            
            if (paymentTriggered) {
                project.disbursed = (parseFloat(project.disbursed) + parseFloat(paymentAmount)).toString();
            }
            
            project.milestones++;
            
            console.log(`💰 Payment triggered: ${paymentTriggered}, Amount: ${paymentAmount} ETH`);
            
            res.json({
                success: true,
                paymentTriggered,
                paymentAmount,
                message: paymentTriggered ? `Payment of ${paymentAmount} ETH disbursed!` : 'Milestone recorded'
            });
        } else {
            res.status(400).json({ error: 'Project not found or not approved' });
        }
        
    } catch (error) {
        console.error('❌ Milestone error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🎉 MINIMAL SERVER STARTED!`);
    console.log(`🚀 Running on: http://localhost:${PORT}`);
    console.log(`🔗 Test: http://localhost:${PORT}/api/test`);
    console.log(`📋 Projects: http://localhost:${PORT}/api/projects/all`);
    console.log('✅ Server ready!');
});