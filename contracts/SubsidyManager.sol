// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract SubsidyManager {
    
    // Project Structure
    struct Project {
        uint256 id;
        address producer;
        string name;
        uint256 expectedProduction; // kg of H2 per month
        uint256 subsidyRate; // wei per kg
        uint256 totalBudget;
        uint256 disbursed;
        ProjectStatus status;
        uint256 createdAt;
    }
    
    // Milestone Structure  
    struct Milestone {
        uint256 month;
        uint256 actualProduction; // kg of H2 produced
        uint256 subsidyEarned;
        bool verified;
        bool paid;
        uint256 submittedAt;
        string verificationHash; // IPFS hash of proof documents
    }
    
    enum ProjectStatus { Pending, Approved, Active, Completed, Rejected }
    
    // Storage
    mapping(uint256 => Project) public projects;
    mapping(uint256 => Milestone[]) public projectMilestones;
    mapping(address => bool) public governmentOfficials;
    mapping(address => uint256[]) public producerProjects;
    
    uint256 public nextProjectId = 1;
    uint256 public constant SUBSIDY_RATE = 5 ether; // 5 ETH per 1000kg H2
    
    // Events
    event ProjectSubmitted(uint256 indexed projectId, address indexed producer);
    event ProjectApproved(uint256 indexed projectId);
    event MilestoneSubmitted(uint256 indexed projectId, uint256 month);
    event SubsidyDisbursed(uint256 indexed projectId, uint256 amount, uint256 month);
    
    constructor() {
        governmentOfficials[msg.sender] = true; // Contract deployer is government
    }
    
    // STEP 1: Producer submits project
    function submitProject(
        string memory _name,
        uint256 _expectedProduction,
        uint256 _totalBudget
    ) external {
        uint256 projectId = nextProjectId++;
        
        projects[projectId] = Project({
            id: projectId,
            producer: msg.sender,
            name: _name,
            expectedProduction: _expectedProduction,
            subsidyRate: SUBSIDY_RATE,
            totalBudget: _totalBudget,
            disbursed: 0,
            status: ProjectStatus.Pending,
            createdAt: block.timestamp
        });
        
        producerProjects[msg.sender].push(projectId);
        
        emit ProjectSubmitted(projectId, msg.sender);
    }
    
    // STEP 2: Government approves project
    function approveProject(uint256 _projectId) external onlyGovernment {
        require(projects[_projectId].status == ProjectStatus.Pending, "Invalid status");
        
        projects[_projectId].status = ProjectStatus.Approved;
        
        emit ProjectApproved(_projectId);
    }
    
    // STEP 3: Producer submits monthly production data
    function submitMilestone(
        uint256 _projectId,
        uint256 _month,
        uint256 _actualProduction,
        string memory _verificationHash
    ) external {
        require(projects[_projectId].producer == msg.sender, "Not project owner");
        require(projects[_projectId].status == ProjectStatus.Approved, "Project not approved");
        
        // Calculate subsidy earned based on production
        uint256 subsidyEarned = (_actualProduction * SUBSIDY_RATE) / 1000; // per 1000kg
        
        Milestone memory milestone = Milestone({
            month: _month,
            actualProduction: _actualProduction,
            subsidyEarned: subsidyEarned,
            verified: true, // Auto-verify for hackathon demo
            paid: false,
            submittedAt: block.timestamp,
            verificationHash: _verificationHash
        });
        
        projectMilestones[_projectId].push(milestone);
        
        emit MilestoneSubmitted(_projectId, _month);
        
        // AUTO-TRIGGER PAYMENT if milestone meets criteria
        if (_actualProduction >= (projects[_projectId].expectedProduction * 80) / 100) {
            _disburseSubsidy(_projectId, projectMilestones[_projectId].length - 1);
        }
    }
    
    // STEP 4: Automatic subsidy disbursement
    function _disburseSubsidy(uint256 _projectId, uint256 _milestoneIndex) internal {
        Milestone storage milestone = projectMilestones[_projectId][_milestoneIndex];
        Project storage project = projects[_projectId];
        
        require(!milestone.paid, "Already paid");
        require(milestone.verified, "Not verified");
        
        uint256 paymentAmount = milestone.subsidyEarned;
        
        // Check if contract has enough balance
        require(address(this).balance >= paymentAmount, "Insufficient funds");
        
        // Transfer subsidy to producer
        payable(project.producer).transfer(paymentAmount);
        
        // Update records
        milestone.paid = true;
        project.disbursed += paymentAmount;
        
        emit SubsidyDisbursed(_projectId, paymentAmount, milestone.month);
    }
    
    // Government functions
    modifier onlyGovernment() {
        require(governmentOfficials[msg.sender], "Not authorized");
        _;
    }
    
    function addGovernmentOfficial(address _official) external onlyGovernment {
        governmentOfficials[_official] = true;
    }
    
    // Fund the contract
    function fundContract() external payable onlyGovernment {}
    
    // View functions
    function getProject(uint256 _projectId) external view returns (Project memory) {
        return projects[_projectId];
    }
    
    function getProjectMilestones(uint256 _projectId) external view returns (Milestone[] memory) {
        return projectMilestones[_projectId];
    }
    
    function getProducerProjects(address _producer) external view returns (uint256[] memory) {
        return producerProjects[_producer];
    }
    
    // Get contract balance
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }
}