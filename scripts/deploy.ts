// scripts/deploy.ts
import { ethers } from "hardhat";
import { writeFileSync } from "fs";
import { join } from "path";

async function main() {
  // Get local accounts
  const [manufacturer, distributor, retailer] = await ethers.getSigners();

  console.log("Deploying contract with the following accounts:");
  console.log("- Manufacturer:", manufacturer.address);
  console.log("- Distributor:", distributor.address);
  console.log("- Retailer:", retailer.address);

  const SupplyChain = await ethers.getContractFactory("SupplyChain");
  const supplyChain = await SupplyChain.deploy(distributor.address, retailer.address);

  await supplyChain.deployed();

  console.log("\nSupplyChain contract deployed to:", supplyChain.address);

  // --- Save the contract address to a configuration file ---
  const config = {
    supplyChainAddress: supplyChain.address,
    manufacturerAddress: manufacturer.address,
    distributorAddress: distributor.address,
    retailerAddress: retailer.address
  };

  const configPath = join(__dirname, "..", "app-config.json");
  writeFileSync(configPath, JSON.stringify(config, null, 2));

  console.log(`\nConfiguration saved to ${configPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
