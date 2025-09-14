// scripts/get-products.ts
import { ethers } from "hardhat";
import { readFileSync } from "fs";
import { join } from "path";

// --- Load config file ---
const configPath = join(__dirname, "..", "app-config.json");
const config = JSON.parse(readFileSync(configPath, "utf8"));
const contractAddress = config.supplyChainAddress;
// ------------------------

async function main() {
  if (!contractAddress) {
    console.error("Contract address not found in app-config.json. Please deploy first.");
    process.exit(1);
  }

  const SupplyChain = await ethers.getContractFactory("SupplyChain");
  const supplyChain = SupplyChain.attach(contractAddress);

  // Get total products
  const count = await supplyChain.getProductCount();
  console.log(`Total products on contract ${contractAddress}: ${count.toString()}`);

  // Fetch each product
  for (let i = 1; i <= count.toNumber(); i++) {
    const product = await supplyChain.getProduct(i);
    console.log(`\nProduct ${product.id}:`);
    console.log(`  Name: ${product.name}`);
    console.log(`  Quantity: ${product.quantity.toString()}`);
    console.log(`  Batch No: ${product.batchNumber}`);
    console.log(`  Owner: ${product.currentOwner}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
