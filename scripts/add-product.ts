// scripts/add-product.ts
import { ethers } from "hardhat";
import * as readline from "readline";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

// --- Dynamically load the contract address from the config file ---
const configPath = join(__dirname, "..", "app-config.json");
if (!existsSync(configPath)) {
    console.error("Configuration file 'app-config.json' not found. Please deploy the contract first using 'npx hardhat run scripts/deploy.ts'");
    process.exit(1);
}
const config = JSON.parse(readFileSync(configPath, "utf8"));
const supplyChainAddress = config.supplyChainAddress;
// ----------------------------------------------------------------

async function main() {
  if (!supplyChainAddress) {
    console.error("Contract address not found in app-config.json. Please deploy the contract first.");
    process.exit(1);
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  // Helper function to ask questions in the terminal
  function question(query: string): Promise<string> {
    return new Promise((resolve) => rl.question(query, resolve));
  }

  // --- Get User Input ---
  console.log("--- Create a New Product on the Blockchain ---");
  const name = await question("Enter product name: ");
  const quantityStr = await question("Enter quantity: ");
  const batch = await question("Enter batch number: ");
  rl.close();
  // --------------------

  const quantity = parseInt(quantityStr);
  if (isNaN(quantity) || quantity <= 0) {
      console.error("Invalid quantity. Please enter a positive number.");
      process.exit(1);
  }

  // Get the manufacturer signer from Hardhat (the first account configured)
  const [manufacturer] = await ethers.getSigners();

  // Attach to the deployed contract using the address from the config file
  const SupplyChain = await ethers.getContractFactory("SupplyChain");
  const supplyChainContract = SupplyChain.attach(supplyChainAddress);

  // Send the transaction to the blockchain
  console.log(`\nSubmitting transaction to contract at ${supplyChainAddress}...`);
  const tx = await supplyChainContract.connect(manufacturer).createProduct(name, quantity, batch);
  
  console.log(`Transaction sent! Waiting for confirmation... (Hash: ${tx.hash})`);
  await tx.wait();

  console.log(`\n✅ Success! Product "${name}" has been created and stored on the blockchain.`);
}

main().catch((err) => {
  console.error("\n❌ An error occurred:", err);
  process.exit(1);
});

