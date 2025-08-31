// ganache-config.js
module.exports = {
    accounts: [
        // Government accounts (first 2)
        {
            secretKey: "0x4f3edf983ac636a65a842ce7c78d9aa706d3b113bce9c46f30d7d21715b23b1d",
            balance: web3.utils.toWei("1000", "ether")
        },
        {
            secretKey: "0x6cbed15c793ce57650b9877cf6fa156fbef513c4e6134f022a85b1ffdd59b2a1b", 
            balance: web3.utils.toWei("1000", "ether")
        },
        // Producer accounts (next 5)
        {
            secretKey: "0x6370fd033278c143179d81c5526140625662b8daa446c22ee2d73db3707e620c",
            balance: web3.utils.toWei("100", "ether")
        },
        {
            secretKey: "0x646f1ce2fdad0e6deeeb5c7e8e5543bdde65e86029e2fd9fc169899c440a7913",
            balance: web3.utils.toWei("100", "ether")
        },
        {
            secretKey: "0xadd53f9a7e588d003326d1cbf9e4a43c061aadd9bc938c843a79e7b4fd2ad743",
            balance: web3.utils.toWei("100", "ether")
        }
    ],
    gasPrice: web3.utils.toWei("20", "gwei"),
    gasLimit: "0x6691b7"
};