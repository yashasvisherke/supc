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
  // Get local accounts
  const [manufacturer, distributor, retailer] = await ethers.getSigners();

  // Attach to the deployed SupplyChain contract from config
  const SupplyChain = await ethers.getContractFactory("SupplyChain");
  const supplyChain = SupplyChain.attach(supplyChainAddress);

  console.log("Transferring product ID 1 along the supply chain...");
  console.log(`Interacting with contract: ${supplyChainAddress}`);

  // Manufacturer → Distributor
  let tx = await supplyChain.connect(manufacturer).transferProduct(1, distributor.address, "Shipped to distributor");
  await tx.wait();
  console.log(`Product 1 transferred to distributor: ${distributor.address}`);

  // Distributor → Retailer
  tx = await supplyChain.connect(distributor).transferProduct(1, retailer.address, "Shipped to retailer");
  await tx.wait();
  console.log(`Product 1 transferred to retailer: ${retailer.address}`);

  // Verify current owner
  const product = await supplyChain.getProduct(1);
  console.log("Current owner of product 1:", product.currentOwner);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
