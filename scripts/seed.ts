// scripts/seed.ts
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
    console.error("Contract address not found in app-config.json. Please deploy first using 'npx hardhat run scripts/deploy.ts'");
    process.exit(1);
  }

  // Get the accounts
  const [manufacturer, distributor, retailer] = await ethers.getSigners();

  // Attach to the already deployed contract
  const SupplyChain = await ethers.getContractFactory("SupplyChain");
  const supplyChain = SupplyChain.attach(supplyChainAddress);

  console.log(`\n🌱 Seeding data to contract at: ${supplyChainAddress}`);
  console.log("----------------------------------------------------\n");

  // --- Step 1: Manufacturer creates products ---
  console.log("🏭 Manufacturer creating products...");
  const products = [
    { name: "Eco-Friendly Water Bottle", qty: 150, batch: "B001-ALPHA" },
    { name: "Organic Cotton T-Shirt", qty: 300, batch: "B002-BETA" },
  ];

  for (const p of products) {
    const tx = await supplyChain.connect(manufacturer).createProduct(p.name, p.qty, p.batch);
    await tx.wait();
    console.log(`   - Created ${p.qty}x "${p.name}"`);
  }

  // --- Step 2: Manufacturer transfers to Distributor ---
  console.log("\n🚚 Manufacturer transferring to distributor...");
  for (let id = 1; id <= products.length; id++) {
    const tx = await supplyChain.connect(manufacturer).transferProduct(id, distributor.address, "Shipped via CargoLink Express");
    await tx.wait();
    console.log(`   - Product ID ${id} shipped to distributor.`);
  }

  // --- Step 3: Distributor transfers to Retailer ---
  console.log("\n🚚 Distributor transferring to retailer...");
  for (let id = 1; id <= products.length; id++) {
    const tx = await supplyChain.connect(distributor).transferProduct(id, retailer.address, "Delivered to Main Street Store");
    await tx.wait();
    console.log(`   - Product ID ${id} delivered to retailer.`);
  }

  // --- Step 4: Retailer records sales ---
  console.log("\n🛒 Retailer recording sales...");
  await (await supplyChain.connect(retailer).recordRetailEvent(1, "Sold 25 units in-store")).wait();
  console.log(`   - Retail event recorded for Product ID 1.`);
  await (await supplyChain.connect(retailer).recordRetailEvent(2, "Sold 40 units online")).wait();
  console.log(`   - Retail event recorded for Product ID 2.`);
  
  console.log("\n✅ Blockchain data seeded successfully!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
