import { expect } from "chai";
import { ethers } from "hardhat";
import { SignerWithAddress } from "@nomiclabs/hardhat-ethers/signers";
import { SupplyChain } from "../typechain-types"; // This may require `npx hardhat typechain`

describe("SupplyChain Contract", function () {
    let supplyChain: SupplyChain;
    let manufacturer: SignerWithAddress, distributor: SignerWithAddress, retailer: SignerWithAddress, unauthorized: SignerWithAddress;
    
    // Status Enum values from the contract
    const Status = {
        Created: 0,
        InTransitToDistributor: 1,
        AtDistributor: 2,
        InTransitToRetailer: 3,
        AtRetailer: 4,
        Sold: 5
    };

    beforeEach(async function () {
        [manufacturer, distributor, retailer, unauthorized] = await ethers.getSigners();
        const SupplyChainFactory = await ethers.getContractFactory("SupplyChain", manufacturer);
        supplyChain = await SupplyChainFactory.deploy(distributor.address, retailer.address);
        await supplyChain.deployed();
    });

    describe("Deployment", function () {
        it("Should set the right roles", async function () {
            expect(await supplyChain.manufacturer()).to.equal(manufacturer.address);
            expect(await supplyChain.distributor()).to.equal(distributor.address);
            expect(await supplyChain.retailer()).to.equal(retailer.address);
        });
    });

    describe("Batch Creation", function () {
        it("Should allow the manufacturer to create a batch", async function () {
            await expect(supplyChain.connect(manufacturer).createBatch("Coffee Beans", 100, "B001"))
                .to.emit(supplyChain, "BatchCreated")
                .withArgs(1, "Coffee Beans", 100, "B001");
            
            const batch = await supplyChain.getBatch(1);
            expect(batch.name).to.equal("Coffee Beans");
            expect(batch.status).to.equal(Status.Created);
            expect(await supplyChain.getBatchCount()).to.equal(1);
        });

        it("Should NOT allow non-manufacturers to create a batch", async function () {
            await expect(
                supplyChain.connect(distributor).createBatch("Illegal Beans", 50, "B002")
            ).to.be.revertedWith("Caller does not have the required role");
        });
    });

    describe("Batch Status Updates (State Machine)", function () {
        beforeEach(async function () {
            // Create a batch to work with in these tests
            await supplyChain.connect(manufacturer).createBatch("Tea Leaves", 200, "T001");
        });

        it("Should allow manufacturer to ship to distributor", async function () {
            await expect(supplyChain.connect(manufacturer).updateBatchStatus(1, Status.InTransitToDistributor))
                .to.emit(supplyChain, "BatchStatusUpdated")
                .withArgs(1, Status.InTransitToDistributor, manufacturer.address);
            
            const batch = await supplyChain.getBatch(1);
            expect(batch.status).to.equal(Status.InTransitToDistributor);
        });

        it("Should allow distributor to receive a batch", async function () {
            await supplyChain.connect(manufacturer).updateBatchStatus(1, Status.InTransitToDistributor);
            await expect(supplyChain.connect(distributor).updateBatchStatus(1, Status.AtDistributor))
                .to.emit(supplyChain, "BatchStatusUpdated")
                .withArgs(1, Status.AtDistributor, distributor.address);

            const batch = await supplyChain.getBatch(1);
            expect(batch.status).to.equal(Status.AtDistributor);
        });

        it("Should follow the full lifecycle correctly", async function () {
            // Manufacturer -> Distributor
            await supplyChain.connect(manufacturer).updateBatchStatus(1, Status.InTransitToDistributor);
            // Distributor receives
            await supplyChain.connect(distributor).updateBatchStatus(1, Status.AtDistributor);
            // Distributor -> Retailer
            await supplyChain.connect(distributor).updateBatchStatus(1, Status.InTransitToRetailer);
            // Retailer receives
            await supplyChain.connect(retailer).updateBatchStatus(1, Status.AtRetailer);
            // Retailer sells
            await supplyChain.connect(retailer).updateBatchStatus(1, Status.Sold);

            const batch = await supplyChain.getBatch(1);
            expect(batch.status).to.equal(Status.Sold);
            
            const history = await supplyChain.getBatchHistory(1);
            expect(history.length).to.equal(6);
            expect(history[5]).to.equal("Batch marked as Sold");
        });

        it("Should revert on invalid status transition", async function () {
             await expect(
                supplyChain.connect(manufacturer).updateBatchStatus(1, Status.Sold)
            ).to.be.revertedWith("Batch must be at retailer");
        });

        it("Should revert if an unauthorized role tries to update status", async function () {
            // Manufacturer creates and ships
            await supplyChain.connect(manufacturer).updateBatchStatus(1, Status.InTransitToDistributor);
            
            // Retailer tries to receive, but it's meant for the distributor
            await expect(
                supplyChain.connect(retailer).updateBatchStatus(1, Status.AtDistributor)
            ).to.be.revertedWith("Only distributor can receive batch");
        });
    });
});
