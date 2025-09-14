// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title SupplyChain
 * @dev A smart contract to track batches of products through a supply chain
 * from manufacturer to distributor to retailer.
 */
contract SupplyChain {
    // --- Roles ---
    address public manufacturer;
    address public distributor;
    address public retailer;

    // --- State Machine for Batch Status ---
    // Using an enum prevents errors from typos and makes state transitions explicit.
    enum Status {
        Created,                 // 0: Batch just created by manufacturer
        InTransitToDistributor,  // 1: Shipped by manufacturer to distributor
        AtDistributor,           // 2: Received by distributor
        InTransitToRetailer,     // 3: Shipped by distributor to retailer
        AtRetailer,              // 4: Received by retailer
        Sold                     // 5: Marked as sold by retailer
    }

    // --- Core Data Structure ---
    struct Batch {
        uint256 id;
        string name;
        uint256 quantity;
        string batchNumber;
        uint256 productionDate;
        Status status;
        string[] history; // A log of all actions performed on the batch
    }

    uint256 public nextBatchId = 1;
    mapping(uint256 => Batch) private batches;

    // --- Events ---
    event BatchCreated(uint256 id, string name, uint256 quantity, string batchNumber);
    event BatchStatusUpdated(uint256 id, Status newStatus, address by);

    // --- Modifiers for Access Control ---
    modifier onlyRole(address role) {
        require(msg.sender == role, "Caller does not have the required role");
        _;
    }

    constructor(address _distributor, address _retailer) {
        manufacturer = msg.sender;
        distributor = _distributor;
        retailer = _retailer;
    }

    /**
     * @dev Allows the manufacturer to create a new batch of products.
     * @param _name Name of the product in the batch.
     * @param _quantity Number of items in the batch.
     * @param _batchNumber A unique identifier for the batch.
     */
    function createBatch(string memory _name, uint256 _quantity, string memory _batchNumber) external onlyRole(manufacturer) {
        Batch storage batch = batches[nextBatchId];
        batch.id = nextBatchId;
        batch.name = _name;
        batch.quantity = _quantity;
        batch.batchNumber = _batchNumber;
        batch.productionDate = block.timestamp;
        batch.status = Status.Created;
        batch.history.push("Batch Created by Manufacturer");

        emit BatchCreated(nextBatchId, _name, _quantity, _batchNumber);
        nextBatchId++;
    }

    /**
     * @dev Updates the status of a batch, enforcing the supply chain workflow.
     * @param _batchId The ID of the batch to update.
     * @param _newStatus The target status to move the batch to.
     */
    function updateBatchStatus(uint256 _batchId, Status _newStatus) external {
        Batch storage batch = batches[_batchId];
        require(batch.id != 0, "Batch does not exist");

        Status currentStatus = batch.status;

        if (_newStatus == Status.InTransitToDistributor) {
            require(currentStatus == Status.Created, "Batch must be in Created state");
            require(msg.sender == manufacturer, "Only manufacturer can ship to distributor");
            batch.history.push("Shipped to Distributor");
        } else if (_newStatus == Status.AtDistributor) {
            require(currentStatus == Status.InTransitToDistributor, "Batch must be in transit to distributor");
            require(msg.sender == distributor, "Only distributor can receive batch");
            batch.history.push("Received by Distributor");
        } else if (_newStatus == Status.InTransitToRetailer) {
            require(currentStatus == Status.AtDistributor, "Batch must be at distributor");
            require(msg.sender == distributor, "Only distributor can ship to retailer");
            batch.history.push("Shipped to Retailer");
        } else if (_newStatus == Status.AtRetailer) {
            require(currentStatus == Status.InTransitToRetailer, "Batch must be in transit to retailer");
            require(msg.sender == retailer, "Only retailer can receive batch");
            batch.history.push("Received by Retailer");
        } else if (_newStatus == Status.Sold) {
            require(currentStatus == Status.AtRetailer, "Batch must be at retailer");
            require(msg.sender == retailer, "Only retailer can sell batch");
            batch.history.push("Batch marked as Sold");
        } else {
            revert("Invalid status transition");
        }

        batch.status = _newStatus;
        emit BatchStatusUpdated(_batchId, _newStatus, msg.sender);
    }
    
    // ===== View Functions =====

    /**
     * @dev Retrieves all details for a specific batch.
     */
    function getBatch(uint256 _batchId)
        external
        view
        returns (Batch memory)
    {
        return batches[_batchId];
    }

    /**
     * @dev Returns the total number of batches created.
     */
    function getBatchCount() external view returns (uint256) {
        return nextBatchId - 1;
    }

    /**
     * @dev Returns the full history log for a specific batch.
     */
    function getBatchHistory(uint256 _batchId) external view returns (string[] memory) {
        return batches[_batchId].history;
    }

    /**
     * @dev Allows changing the distributor address. Only callable by the manufacturer.
     */
    function setDistributor(address _newDistributor) external onlyRole(manufacturer) {
        distributor = _newDistributor;
    }

    /**
     * @dev Allows changing the retailer address. Only callable by the manufacturer.
     */
    function setRetailer(address _newRetailer) external onlyRole(manufacturer) {
        retailer = _newRetailer;
    }
}

