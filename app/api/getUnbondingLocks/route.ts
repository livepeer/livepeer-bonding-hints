/**
 * @file Contains API route that fetches unbonding locks for a delegator using
 * the Livepeer subgraph.
 */
import { GraphQLClient, gql } from "graphql-request";
import {
  LIVEPEER_GRAPHQL_TOKEN,
  LIVEPEER_SUBGRAPH_URL,
} from "../../../config";

type UnbondingLock = {
  amount: string;
  unbondingLockId: string;
  withdrawRound: string;
};

type DelegatorLocksResponse = {
  delegator: {
    unbondingLocks: UnbondingLock[];
  } | null;
  protocol: {
    currentRound: {
      id: string;
    } | null;
  } | null;
};

const SUBGRAPH_QUERY = gql`
  query DelegatorLocks($id: ID!) {
    delegator(id: $id) {
      unbondingLocks {
        amount
        unbondingLockId
        withdrawRound
      }
    }
    protocol(id: "0") {
      currentRound {
        id
      }
    }
  }
`;

/**
 * Fetches unbonding locks from the subgraph.
 * @param delegator - Delegator address.
 * @returns A list of unbonding locks.
 */
const fetchUnbondingLocks = async (
  delegator: string
): Promise<{ locks: UnbondingLock[]; currentRound: string | null }> => {
  const client = new GraphQLClient(LIVEPEER_SUBGRAPH_URL, {
    headers: LIVEPEER_GRAPHQL_TOKEN
      ? { Authorization: `Bearer ${LIVEPEER_GRAPHQL_TOKEN}` }
      : {},
  });

  const data = await client.request<DelegatorLocksResponse>(SUBGRAPH_QUERY, {
    id: delegator.toLowerCase(),
  });

  return {
    locks: data.delegator?.unbondingLocks ?? [],
    currentRound: data.protocol?.currentRound?.id ?? null,
  };
};

/**
 * Handles GET requests to fetch unbonding locks for a given delegator.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const delegator = url.searchParams.get("delegator");

  if (!delegator) {
    console.error("Error: Missing delegator parameter in request.");
    return new Response(
      JSON.stringify({ error: "Delegator address is required." }),
      { status: 400 }
    );
  }

  const enabled = Boolean(LIVEPEER_GRAPHQL_TOKEN);

  if (!enabled) {
    return new Response(JSON.stringify({ enabled: false, locks: [] }), {
      status: 200,
    });
  }

  try {
    const { locks, currentRound } = await fetchUnbondingLocks(delegator);
    return new Response(
      JSON.stringify({ enabled: true, locks, currentRound }),
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error(
      `Error fetching unbonding locks for delegator: ${delegator}.`,
      error
    );

    const errorMessage =
      error instanceof Error ? error.message : "An unknown error occurred.";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
    });
  }
}
