// scripts/manufacturer.ts
import { ethers } from "hardhat";
import { readFileSync } from "fs";
import { join } from "path";

// --- Load config file ---
const configPath = join(__dirname, "..", "app-config.json");
const config = JSON.parse(readFileSync(configPath, "utf8"));
const supplyChainAddress = config.supplyChainAddress;
// ------------------------

async function main() {
    if (!supplyChainAddress) {
    console.error("Contract address not found in app-config.json. Please deploy first.");
    process.exit(1);
  }
  
  const [manufacturer] = await ethers.getSigners();

  const SupplyChain = await ethers.getContractFactory("SupplyChain");
  const supplyChain = SupplyChain.attach(supplyChainAddress);

  console.log(`Using manufacturer: ${manufacturer.address}`);
  console.log(`Interacting with contract: ${supplyChainAddress}`);

  const tx1 = await supplyChain.connect(manufacturer).createProduct("Product A", 100, "BATCH001");
  await tx1.wait();
  console.log("Product A created");

  const tx2 = await supplyChain.connect(manufacturer).createProduct("Product B", 200, "BATCH002");
  await tx2.wait();
  console.log("Product B created");
}

main().catch(console.error);
