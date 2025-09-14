// scripts/retailer.ts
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

  const [, , retailer] = await ethers.getSigners(); // Third account

  const SupplyChain = await ethers.getContractFactory("SupplyChain");
  const supplyChain = SupplyChain.attach(supplyChainAddress);
  
  console.log(`Using retailer: ${retailer.address}`);
  console.log(`Interacting with contract: ${supplyChainAddress}`);

  const tx1 = await supplyChain.connect(retailer).recordRetailEvent(1, "Sold 50 units");
  await tx1.wait();
  console.log("Product 1 sale recorded");

  const tx2 = await supplyChain.connect(retailer).recordRetailEvent(2, "Sold 70 units");
  await tx2.wait();
  console.log("Product 2 sale recorded");

  // Print product histories
  for (let id = 1; id <= 2; id++) {
    const history = await supplyChain.getProductHistory(id);
    console.log(`\nProduct ${id} history:`);
    history.forEach((event: string, index: number) => console.log(`${index + 1}. ${event}`));
  }
}

main().catch(console.error);
