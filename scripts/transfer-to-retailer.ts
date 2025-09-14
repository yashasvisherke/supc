// scripts/transfer-to-retailer.ts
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

  const [, distributor, retailer] = await ethers.getSigners();

  const SupplyChain = await ethers.getContractFactory("SupplyChain");
  const supplyChain = SupplyChain.attach(supplyChainAddress);

  console.log(`Using distributor: ${distributor.address}`);
  console.log(`Transferring to retailer: ${retailer.address}`);
  console.log(`Interacting with contract: ${supplyChainAddress}`);

  for (let id = 1; id <= 2; id++) {
    const tx = await supplyChain.connect(distributor).transferProduct(id, retailer.address, "Shipped to retailer");
    await tx.wait();
    console.log(`Product ${id} shipped to retailer`);
  }
}

main().catch(console.error);
