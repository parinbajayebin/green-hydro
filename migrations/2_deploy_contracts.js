const SubsidyManager = artifacts.require("SubsidyManager");

module.exports = async function(deployer, network, accounts) {
    console.log("🚀 Deploying SubsidyManager contract...");
    console.log("📊 Network:", network);
    console.log("👥 Available accounts:", accounts.length);
    
    // Deploy main contract
    await deployer.deploy(SubsidyManager);
    const subsidyManager = await SubsidyManager.deployed();
    
    console.log("📜 Contract deployed at:", subsidyManager.address);
    
    // Fund the contract with initial subsidy pool (Government funds it)
    const governmentAccount = accounts[0]; // First Ganache account
    
    console.log("💰 Funding contract with 1000 ETH...");
    await web3.eth.sendTransaction({
        from: governmentAccount,
        to: subsidyManager.address,
        value: web3.utils.toWei('1000', 'ether') // 1000 ETH subsidy pool
    });
    
    // Set up additional government officials
    await subsidyManager.addGovernmentOfficial(accounts[1], { from: governmentAccount });
    
    console.log("✅ Deployment complete!");
    console.log("🏛️ Government accounts:", [accounts[0], accounts[1]]);
    console.log("🏭 Producer accounts:", accounts.slice(2, 5));
    console.log("📝 Contract Address:", subsidyManager.address);
    console.log("💰 Contract funded with 1000 ETH");
    
    // Save contract address to file for backend
    const fs = require('fs');
    const contractInfo = {
        address: subsidyManager.address,
        network: network,
        deployedAt: new Date().toISOString()
    };
    
    fs.writeFileSync('./contract-address.json', JSON.stringify(contractInfo, null, 2));
    console.log("📁 Contract address saved to contract-address.json");
};