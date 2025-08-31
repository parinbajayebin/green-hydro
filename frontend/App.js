// App.js
import React, { useState, useEffect } from 'react';
import Web3 from 'web3';
import SubsidyManagerABI from './contracts/SubsidyManager.json';

const CONTRACT_ADDRESS = process.env.REACT_APP_CONTRACT_ADDRESS;
const BACKEND_URL = 'http://localhost:3001';

function App() {
    const [web3, setWeb3] = useState(null);
    const [accounts, setAccounts] = useState([]);
    const [contract, setContract] = useState(null);
    const [userRole, setUserRole] = useState(null);
    const [currentAccount, setCurrentAccount] = useState('');

    // Initialize Web3 and connect to Ganache
    useEffect(() => {
        initWeb3();
    }, []);

    const initWeb3 = async () => {
        console.log('🔗 Connecting to Ganache...');
        
        // Connect to Ganache
        const web3Instance = new Web3('http://localhost:8545');
        const accounts = await web3Instance.eth.getAccounts();
        
        // Initialize contract
        const contractInstance = new web3Instance.eth.Contract(
            SubsidyManagerABI.abi,
            CONTRACT_ADDRESS
        );
        
        setWeb3(web3Instance);
        setAccounts(accounts);
        setContract(contractInstance);
        setCurrentAccount(accounts[0]);
        
        // Determine user role based on account
        if (accounts[0] === accounts[0] || accounts[0] === accounts[1]) {
            setUserRole('government');
        } else {
            setUserRole('producer');
        }
        
        console.log('✅ Connected to blockchain!');
        console.log('📊 Available accounts:', accounts);
    };

    const switchAccount = (accountIndex) => {
        setCurrentAccount(accounts[accountIndex]);
        if (accountIndex <= 1) {
            setUserRole('government');
        } else {
            setUserRole('producer');
        }
    };

    return (
        <div className="App">
            <header style={{ padding: '20px', background: '#2ecc71', color: 'white' }}>
                <h1>🌱 Green Hydrogen Subsidy System</h1>
                <div>
                    <strong>Current Account:</strong> {currentAccount}
                    <strong style={{ marginLeft: '20px' }}>Role:</strong> {userRole}
                </div>
                <div style={{ marginTop: '10px' }}>
                    <strong>Switch Account:</strong>
                    {accounts.map((account, index) => (
                        <button 
                            key={index}
                            onClick={() => switchAccount(index)}
                            style={{ 
                                margin: '0 5px', 
                                padding: '5px 10px',
                                background: currentAccount === account ? '#27ae60' : '#95a5a6'
                            }}
                        >
                            {index <= 1 ? `Gov ${index + 1}` : `Producer ${index - 1}`}
                        </button>
                    ))}
                </div>
            </header>

            <main style={{ padding: '20px' }}>
                {userRole === 'government' ? (
                    <GovernmentDashboard 
                        contract={contract} 
                        currentAccount={currentAccount}
                        web3={web3}
                    />
                ) : (
                    <ProducerDashboard 
                        contract={contract} 
                        currentAccount={currentAccount}
                        web3={web3}
                    />
                )}
            </main>
        </div>
    );
}

// **PRODUCER DASHBOARD - Where Magic Happens**
function ProducerDashboard({ contract, currentAccount, web3 }) {
    const [projects, setProjects] = useState([]);
    const [newProject, setNewProject] = useState({
        name: '',
        expectedProduction: '',
        totalBudget: ''
    });
    const [milestoneData, setMilestoneData] = useState({
        projectId: '',
        month: '',
        actualProduction: ''
    });

    // Load producer's projects
    useEffect(() => {
        loadProjects();
        setupEventListeners();
    }, [contract, currentAccount]);

    const loadProjects = async () => {
        if (!contract) return;
        
        try {
            const projectIds = await contract.methods
                .getProducerProjects(currentAccount)
                .call();
            
            const projectsData = [];
            for (let id of projectIds) {
                const project = await contract.methods.getProject(id).call();
                const milestones = await contract.methods.getProjectMilestones(id).call();
                
                projectsData.push({
                    ...project,
                    milestones: milestones
                });
            }
            
            setProjects(projectsData);
        } catch (error) {
            console.error('Error loading projects:', error);
        }
    };

    const setupEventListeners = () => {
        if (!contract) return;

        // Listen for payment events
        contract.events.SubsidyDisbursed()
            .on('data', (event) => {
                const { projectId, amount } = event.returnValues;
                alert(`🎉 Payment Received! ${web3.utils.fromWei(amount, 'ether')} ETH for Project ${projectId}`);
                loadProjects(); // Refresh data
            })
            .on('error', console.error);
    };

    // **WORKFLOW STEP 1: Submit Project**
    const submitProject = async (e) => {
        e.preventDefault();
        
        try {
            console.log('📝 Submitting project to blockchain...');
            
            // Call backend API which handles blockchain interaction
            const response = await fetch(`${BACKEND_URL}/api/projects/submit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...newProject,
                    producerAddress: currentAccount,
                    documents: ['project_plan.pdf', 'environmental_permit.pdf']
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                alert(`✅ Project submitted! ID: ${result.projectId}`);
                setNewProject({ name: '', expectedProduction: '', totalBudget: '' });
                loadProjects();
            } else {
                alert('❌ Submission failed: ' + result.error);
            }
            
        } catch (error) {
            console.error('Submission error:', error);
            alert('Error submitting project');
        }
    };

    // **WORKFLOW STEP 3: Submit Production Milestone**
    const submitMilestone = async (e) => {
        e.preventDefault();
        
        try {
            console.log('📊 Submitting production milestone...');
            
            const response = await fetch(`${BACKEND_URL}/api/milestones/submit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...milestoneData,
                    producerAddress: currentAccount,
                    documents: ['production_report.pdf', 'iot_data.json']
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                if (result.paymentTriggered) {
                    alert(`🎉 MILESTONE COMPLETED! Subsidy of ${result.paymentAmount} ETH disbursed automatically!`);
                } else {
                    alert('✅ Milestone submitted for verification');
                }
                setMilestoneData({ projectId: '', month: '', actualProduction: '' });
                loadProjects();
            }
            
        } catch (error) {
            console.error('Milestone submission error:', error);
            alert('Error submitting milestone');
        }
    };

    return (
        <div>
            <h2>🏭 Producer Dashboard</h2>
            
            {/* PROJECT SUBMISSION FORM */}
            <div style={{ border: '2px solid #3498db', padding: '20px', margin: '20px 0', borderRadius: '10px' }}>
                <h3>📝 Register New Green Hydrogen Project</h3>
                <form onSubmit={submitProject}>
                    <div style={{ marginBottom: '15px' }}>
                        <label>Project Name:</label><br/>
                        <input 
                            type="text" 
                            value={newProject.name}
                            onChange={(e) => setNewProject({...newProject, name: e.target.value})}
                            placeholder="e.g., Mumbai Green H2 Plant"
                            style={{ width: '300px', padding: '8px' }}
                            required
                        />
                    </div>
                    <div style={{ marginBottom: '15px' }}>
                        <label>Expected Monthly Production (kg H2):</label><br/>
                        <input 
                            type="number" 
                            value={newProject.expectedProduction}
                            onChange={(e) => setNewProject({...newProject, expectedProduction: e.target.value})}
                            placeholder="e.g., 5000"
                            style={{ width: '300px', padding: '8px' }}
                            required
                        />
                    </div>
                    <div style={{ marginBottom: '15px' }}>
                        <label>Total Budget Requested (ETH):</label><br/>
                        <input 
                            type="number" 
                            value={newProject.totalBudget}
                            onChange={(e) => setNewProject({...newProject, totalBudget: e.target.value})}
                            placeholder="e.g., 100"
                            style={{ width: '300px', padding: '8px' }}
                            required
                        />
                    </div>
                    <button type="submit" style={{ padding: '10px 20px', background: '#3498db', color: 'white', border: 'none', borderRadius: '5px' }}>
                        🚀 Submit Project for Approval
                    </button>
                </form>
            </div>

            {/* MILESTONE SUBMISSION FORM */}
            <div style={{ border: '2px solid #e67e22', padding: '20px', margin: '20px 0', borderRadius: '10px' }}>
                <h3>📊 Submit Production Milestone</h3>
                <form onSubmit={submitMilestone}>
                    <div style={{ marginBottom: '15px' }}>
                        <label>Project ID:</label><br/>
                        <select 
                            value={milestoneData.projectId}
                            onChange={(e) => setMilestoneData({...milestoneData, projectId: e.target.value})}
                            style={{ width: '300px', padding: '8px' }}
                            required
                        >
                            <option value="">Select Project</option>
                            {projects.filter(p => p.status === '1').map(project => (
                                <option key={project.id} value={project.id}>
                                    Project {project.id} - {project.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div style={{ marginBottom: '15px' }}>
                        <label>Month:</label><br/>
                        <input 
                            type="number" 
                            value={milestoneData.month}
                            onChange={(e) => setMilestoneData({...milestoneData, month: e.target.value})}
                            placeholder="e.g., 1 for January"
                            style={{ width: '300px', padding: '8px' }}
                            min="1" max="12"
                            required
                        />
                    </div>
                    <div style={{ marginBottom: '15px' }}>
                        <label>Actual H2 Production (kg):</label><br/>
                        <input 
                            type="number" 
                            value={milestoneData.actualProduction}
                            onChange={(e) => setMilestoneData({...milestoneData, actualProduction: e.target.value})}
                            placeholder="e.g., 4500"
                            style={{ width: '300px', padding: '8px' }}
                            required
                        />
                    </div>
                    <button type="submit" style={{ padding: '10px 20px', background: '#e67e22', color: 'white', border: 'none', borderRadius: '5px' }}>
                        📊 Submit Milestone (Auto-Payment if Target Met!)
                    </button>
                </form>
                <p style={{ fontSize: '12px', color: '#666' }}>
                    💡 <strong>Auto-Payment Logic:</strong> If your production ≥ 80% of expected, subsidy is disbursed automatically!
                </p>
            </div>

            {/* PROJECTS LIST */}
            <div style={{ border: '2px solid #27ae60', padding: '20px', margin: '20px 0', borderRadius: '10px' }}>
                <h3>📋 My Green Hydrogen Projects</h3>
                {projects.length === 0 ? (
                    <p>No projects yet. Submit your first project above!</p>
                ) : (
                    projects.map(project => (
                        <div key={project.id} style={{ 
                            border: '1px solid #bdc3c7', 
                            padding: '15px', 
                            margin: '10px 0', 
                            borderRadius: '8px',
                            background: '#f8f9fa'
                        }}>
                            <h4>🏭 {project.name} (ID: {project.id})</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                                <div>
                                    <p><strong>Status:</strong> 
                                        <span style={{ 
                                            color: project.status === '1' ? '#27ae60' : '#e74c3c',
                                            fontWeight: 'bold',
                                            marginLeft: '10px'
                                        }}>
                                            {['⏳ Pending', '✅ Approved', '🚀 Active', '🏁 Completed', '❌ Rejected'][project.status]}
                                        </span>
                                    </p>
                                    <p><strong>Expected Production:</strong> {project.expectedProduction} kg/month</p>
                                    <p><strong>Total Budget:</strong> {web3?.utils.fromWei(project.totalBudget || '0', 'ether')} ETH</p>
                                    <p><strong>Disbursed:</strong> {web3?.utils.fromWei(project.disbursed || '0', 'ether')} ETH</p>
                                </div>
                                <div>
                                    <h5>📊 Milestones:</h5>
                                    {project.milestones?.length > 0 ? (
                                        project.milestones.map((milestone, index) => (
                                            <div key={index} style={{ 
                                                padding: '8px', 
                                                margin: '5px 0', 
                                                background: milestone.paid ? '#d5f4e6' : '#fff3cd',
                                                borderRadius: '4px'
                                            }}>
                                                <strong>Month {milestone.month}:</strong> {milestone.actualProduction} kg
                                                <br/>
                                                <small>
                                                    {milestone.paid ? (
                                                        `💰 Paid: ${web3?.utils.fromWei(milestone.subsidyEarned, 'ether')} ETH`
                                                    ) : (
                                                        `⏳ Pending: ${web3?.utils.fromWei(milestone.subsidyEarned, 'ether')} ETH`
                                                    )}
                                                </small>
                                            </div>
                                        ))
                                    ) : (
                                        <p style={{ fontSize: '14px', color: '#666' }}>No milestones submitted yet</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

// **GOVERNMENT DASHBOARD**
function GovernmentDashboard({ contract, currentAccount, web3 }) {
    const [pendingProjects, setPendingProjects] = useState([]);
    const [allProjects, setAllProjects] = useState([]);
    const [contractBalance, setContractBalance] = useState('0');

    useEffect(() => {
        loadAllProjects();
        getContractBalance();
        setupEventListeners();
    }, [contract]);

    const loadAllProjects = async () => {
        if (!contract) return;
        
        try {
            // In a real implementation, you'd have a way to get all projects
            // For demo, we'll simulate getting projects 1-10
            const projectsData = [];
            for (let i = 1; i <= 10; i++) {
                try {
                    const project = await contract.methods.getProject(i).call();
                    if (project.producer !== '0x0000000000000000000000000000000000000000') {
                        const milestones = await contract.methods.getProjectMilestones(i).call();
                        projectsData.push({
                            ...project,
                            milestones: milestones
                        });
                    }
                } catch (error) {
                    // Project doesn't exist, skip
                    break;
                }
            }
            
            setAllProjects(projectsData);
            setPendingProjects(projectsData.filter(p => p.status === '0')); // Pending status
        } catch (error) {
            console.error('Error loading projects:', error);
        }
    };

    const getContractBalance = async () => {
        if (!web3 || !contract) return;
        
        const balance = await web3.eth.getBalance(contract._address);
        setContractBalance(web3.utils.fromWei(balance, 'ether'));
    };

    const setupEventListeners = () => {
        if (!contract) return;

        contract.events.ProjectSubmitted()
            .on('data', (event) => {
                alert(`📨 New project submitted by ${event.returnValues.producer}`);
                loadAllProjects();
            })
            .on('error', console.error);

        contract.events.SubsidyDisbursed()
            .on('data', (event) => {
                const { projectId, amount } = event.returnValues;
                alert(`💸 Subsidy disbursed: ${web3.utils.fromWei(amount, 'ether')} ETH to Project ${projectId}`);
                loadAllProjects();
                getContractBalance();
            })
            .on('error', console.error);
    };

    // **WORKFLOW STEP 2: Approve Project**
    const approveProject = async (projectId) => {
        try {
            console.log(`🏛️ Government approving project ${projectId}...`);
            
            const response = await fetch(`${BACKEND_URL}/api/projects/approve`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    projectId,
                    governmentAddress: currentAccount
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                alert(`✅ Project ${projectId} approved!`);
                loadAllProjects();
            } else {
                alert('❌ Approval failed: ' + result.error);
            }
            
        } catch (error) {
            console.error('Approval error:', error);
            alert('Error approving project');
        }
    };

    const fundContract = async () => {
        try {
            await web3.eth.sendTransaction({
                from: currentAccount,
                to: contract._address,
                value: web3.utils.toWei('500', 'ether')
            });
            alert('💰 Contract funded with 500 ETH!');
            getContractBalance();
        } catch (error) {
            console.error('Funding error:', error);
        }
    };

    return (
        <div>
            <h2>🏛️ Government Dashboard</h2>
            
            {/* CONTRACT STATUS */}
            <div style={{ border: '2px solid #9b59b6', padding: '20px', margin: '20px 0', borderRadius: '10px' }}>
                <h3>💰 Subsidy Pool Status</h3>
                <p><strong>Available Funds:</strong> {contractBalance} ETH</p>
                <button 
                    onClick={fundContract}
                    style={{ padding: '10px 20px', background: '#9b59b6', color: 'white', border: 'none', borderRadius: '5px' }}
                >
                    💳 Add 500 ETH to Pool
                </button>
            </div>

            {/* PENDING APPROVALS */}
            <div style={{ border: '2px solid #e74c3c', padding: '20px', margin: '20px 0', borderRadius: '10px' }}>
                <h3>⏳ Projects Pending Approval ({pendingProjects.length})</h3>
                {pendingProjects.length === 0 ? (
                    <p>No pending projects</p>
                ) : (
                    pendingProjects.map(project => (
                        <div key={project.id} style={{ 
                            border: '1px solid #e74c3c', 
                            padding: '15px', 
                            margin: '10px 0', 
                            borderRadius: '8px',
                            background: '#fdedec'
                        }}>
                            <h4>📋 {project.name} (ID: {project.id})</h4>
                            <p><strong>Producer:</strong> {project.producer}</p>
                            <p><strong>Expected Production:</strong> {project.expectedProduction} kg/month</p>
                            <p><strong>Budget Requested:</strong> {web3?.utils.fromWei(project.totalBudget, 'ether')} ETH</p>
                            
                            <button 
                                onClick={() => approveProject(project.id)}
                                style={{ 
                                    padding: '8px 16px', 
                                    background: '#27ae60', 
                                    color: 'white', 
                                    border: 'none', 
                                    borderRadius: '4px',
                                    marginRight: '10px'
                                }}
                            >
                                ✅ Approve Project
                            </button>
                            <button 
                                style={{ 
                                    padding: '8px 16px', 
                                    background: '#e74c3c', 
                                    color: 'white', 
                                    border: 'none', 
                                    borderRadius: '4px'
                                }}
                            >
                                ❌ Reject
                            </button>
                        </div>
                    ))
                )}
            </div>

            {/* ALL PROJECTS OVERVIEW */}
            <div style={{ border: '2px solid #27ae60', padding: '20px', margin: '20px 0', borderRadius: '10px' }}>
                <h3>📈 All Projects Overview</h3>
                {allProjects.map(project => (
                    <div key={project.id} style={{ 
                        border: '1px solid #27ae60', 
                        padding: '15px', 
                        margin: '10px 0', 
                        borderRadius: '8px',
                        background: '#eafaf1'
                    }}>
                        <h4>🏭 {project.name} (ID: {project.id})</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                            <div>
                                <p><strong>Status:</strong> {['⏳ Pending', '✅ Approved', '🚀 Active', '🏁 Completed', '❌ Rejected'][project.status]}</p>
                                <p><strong>Producer:</strong> {project.producer}</p>
                                <p><strong>Total Disbursed:</strong> {web3?.utils.fromWei(project.disbursed, 'ether')} ETH</p>
                            </div>
                            <div>
                                <p><strong>Milestones Completed:</strong> {project.milestones?.filter(m => m.paid).length || 0}</p>
                                <p><strong>Total Production:</strong> {
                                    project.milestones?.reduce((sum, m) => sum + parseInt(m.actualProduction), 0) || 0
                                } kg</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default App;