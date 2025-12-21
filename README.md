# Livepeer Bonding Hints

A simple tool to retrieve orchestrator list hints (to reduce gas when interacting with the list) based on either the orchestrator address or the delegator address, and show any unbonding locks when available so you can identify locks to withdraw during undelegation. This helps when interacting with Livepeer's [BondingManager](https://arbiscan.io/address/0x35Bcf3c30594191d53231E4FF333E8A770453e40) smart contract.

## What Are Hints?

Hints are positional references used in the `SortedDoublyLL` data structure within the Livepeer protocol. They help smart contracts efficiently find the correct position in the list of orchestrators, reducing computational costs and gas fees.

## Why Use Hints?

Providing accurate hints avoids expensive linear searches in the contract, significantly reducing gas costs for operations like bonding, unbonding, and rebonding.

## How to Run

1. Install dependencies:

   ```bash
   npm install
   ```

2. (Optional) Set the RPC endpoint variable in the `.env` file:

   ```properties
   RPC_URL=<your_rpc_endpoint>
   ```

   Replace `<your_rpc_endpoint>` with the URL of your desired Ethereum RPC endpoint (e.g., `https://arb1.arbitrum.io/rpc`).

3. (Optional) Enable subgraph-powered unbonding lock data:

   ```properties
   LIVEPEER_GRAPHQL_TOKEN=<your_graphql_token>
   ```

   When `LIVEPEER_GRAPHQL_TOKEN` is set, the UI also shows any unbonding locks found for a delegator.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.
6. Enter the delegator's address to retrieve the orchestrator and corresponding hints.
