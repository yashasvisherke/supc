import { HardhatUserConfig } from "hardhat/config";
import "@nomiclabs/hardhat-waffle";
import "@typechain/hardhat";
import "dotenv/config";

const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL || "";
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";

const config: HardhatUserConfig = {
  solidity: "0.8.28",
  networks: {
    hardhat: {},
    localhost: {
      url: "http://127.0.0.1:8545",
    },
   // sepolia: {
   //   url: SEPOLIA_RPC_URL,
   //   accounts: [PRIVATE_KEY],
   //   chainId: 11155111,
   // },
  },
  typechain: {
    outDir: 'typechain-types',
    target: 'ethers-v5',
  },
};

export default config;

