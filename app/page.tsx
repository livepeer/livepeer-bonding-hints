/**
 * @file Contains main app page.
 */
"use client";
import { useState } from "react";
import { isAddress } from "web3-validator";
import type { Hints } from "./api/getHints";

type UnbondingLock = {
  amount: string;
  unbondingLockId: string;
  withdrawRound: string;
};

type LocksResponse = {
  enabled: boolean;
  locks: UnbondingLock[];
  currentRound: string | null;
};

/**
 * Home component.
 */
export default function Home() {
  const [delegator, setDelegator] = useState("");
  const [orchestrator, setOrchestrator] = useState("");
  const [results, setResults] = useState<{
    hints: Hints | null;
    locks: UnbondingLock[] | null;
    locksEnabled: boolean;
    currentRound: string | null;
  }>({ hints: null, locks: null, locksEnabled: false, currentRound: null });
  const [addressError, setAddressError] = useState("");
  const [loading, setLoading] = useState(false);

  /**
   * Validates if the provided address is a valid Ethereum address.
   * @param address - The Ethereum address to validate.
   * @returns Returns true if the address is valid, otherwise false.
   */
  const isValidEthAddress = (address: string): boolean => {
    return isAddress(address);
  };

  /**
   * Handles the change event for the delegator input field.
   * @param e - The event object.
   */
  const handleDelegatorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toLowerCase();
    setDelegator(value);
    if (!value) {
      setAddressError("");
      return;
    }
    setAddressError(
      isValidEthAddress(value) ? "" : "Invalid Ethereum address."
    );
  };

  /**
   * Handles the change event for the orchestrator input field.
   * @param e - The event object.
   */
  const handleOrchestratorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toLowerCase();
    setOrchestrator(value);
    if (!value) {
      setAddressError("");
      return;
    }
    setAddressError(
      isValidEthAddress(value) ? "" : "Invalid Ethereum address."
    );
  };

  /**
   * Fetches the orchestrator address based on the provided delegator address.
   * @param delegator - The delegator address.
   * @returns The orchestrator address.
   */
  const fetchOrchestrator = async (delegator: string): Promise<string> => {
    const response = await fetch(
      `/api/getOrchestrator?delegator=${delegator.toLowerCase()}`
    );
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to fetch orchestrator.");
    }
    return data.orchestrator.toLowerCase();
  };

  /**
   * Fetches the hints for a given orchestrator.
   * @param orchestrator - The orchestrator address.
   * @returns The hints object containing previous and next hints.
   */
  const fetchHints = async (orchestrator: string): Promise<Hints> => {
    const response = await fetch(
      `/api/getHints?orchestrator=${orchestrator.toLowerCase()}`
    );
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to fetch hints.");
    }
    return {
      prev: data.hints.prev,
      next: data.hints.next,
    };
  };

  /**
   * Fetches unbonding locks for a delegator (if enabled).
   * @param delegator - The delegator address.
   * @returns The locks response with enabled flag.
   */
  const fetchUnbondingLocks = async (
    delegator: string
  ): Promise<LocksResponse> => {
    const response = await fetch(
      `/api/getUnbondingLocks?delegator=${delegator.toLowerCase()}`
    );
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to fetch unbonding locks.");
    }
    return {
      enabled: data.enabled,
      locks: data.locks ?? [],
      currentRound: data.currentRound ?? null,
    };
  };

  /**
   * Fetches hints based on the provided delegator or orchestrator address.
   * If the orchestrator address is not provided, it fetches it using the delegator
   * address.
   * @returns A promise that resolves when the hints are fetched.
   */
  const getHints = async () => {
    try {
      setAddressError("");
      setLoading(true);

      if (!isValidEthAddress(delegator) && !isValidEthAddress(orchestrator)) {
        setAddressError(
          "Invalid Ethereum address. Please provide a valid delegator or " +
          "orchestrator address."
        );
        setLoading(false);
        return;
      }

      let orch = orchestrator;

      // If no orchestrator is provided, fetch it using the delegator address.
      if (!orch && delegator) {
        orch = await fetchOrchestrator(delegator);
        setOrchestrator(orch);
      }

      if (!orch) {
        throw new Error("Orchestrator address is required.");
      }

      const hints = await fetchHints(orch);
      let locksEnabled = false;
      let locks: UnbondingLock[] | null = null;
      let currentRound: string | null = null;

      if (isValidEthAddress(delegator)) {
        try {
          const locksResponse = await fetchUnbondingLocks(delegator);
          locksEnabled = locksResponse.enabled;
          locks = locksResponse.locks;
          currentRound = locksResponse.currentRound;
        } catch (error) {
          console.error("Error fetching unbonding locks:", error);
        }
      }

      setResults({ hints, locks, locksEnabled, currentRound });
    } catch (error) {
      console.error("Error fetching hints:", error);
      setResults({
        hints: null,
        locks: null,
        locksEnabled: false,
        currentRound: null,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-12 sm:px-8 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white font-sans">
      <main className="mx-auto w-full max-w-2xl">
        <div className="rounded-2xl border border-slate-800/70 bg-slate-900/60 p-5 shadow-xl shadow-slate-950/40 backdrop-blur sm:p-6">
          <div className="flex flex-col gap-3">
            <h1 className="text-3xl font-semibold tracking-tight">
              Get Delegate Hints
            </h1>
            <p className="text-sm leading-6 text-slate-300">
              Retrieve orchestrator list hints to reduce gas costs using a
              delegator or orchestrator address. When available, unbonding locks
              appear to simplify withdrawals. This helps when interacting with
              Livepeer's{" "}
              <a
                href="https://arbiscan.io/address/0x35Bcf3c30594191d53231E4FF333E8A770453e40"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-300 underline decoration-cyan-400/60 underline-offset-4"
              >
                BondingManager
              </a>{" "}
              contract.
            </p>
          </div>
          <div className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                Delegator Address
              </label>
              <input
                type="text"
                placeholder="0x..."
                value={delegator}
                onChange={handleDelegatorChange}
                className={`mt-2 w-full rounded-xl border bg-slate-950/40 px-3 py-2 text-sm text-white shadow-inner shadow-slate-950/40 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400 ${addressError ? "border-red-500" : "border-slate-700"
                  }`}
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                  Orchestrator Address
                </label>
                <span className="text-xs text-slate-500">Optional</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                If you already know the orchestrator address, enter it below.
              </p>
              <input
                type="text"
                placeholder="0x..."
                value={orchestrator}
                onChange={handleOrchestratorChange}
                className={`mt-2 w-full rounded-xl border bg-slate-950/40 px-3 py-2 text-sm text-white shadow-inner shadow-slate-950/40 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400 ${addressError ? "border-red-500" : "border-slate-700"
                  }`}
              />
              {addressError && (
                <p className="text-red-400 text-xs mt-2">{addressError}</p>
              )}
            </div>
            <button
              onClick={getHints}
              className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 px-5 py-2 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 ${!isValidEthAddress(delegator) && !isValidEthAddress(orchestrator)
                ? "opacity-50 cursor-not-allowed"
                : ""
                }`}
              disabled={
                !isValidEthAddress(delegator) && !isValidEthAddress(orchestrator)
              }
            >
              {loading ? "Loading..." : "Get Hints"}
            </button>
          </div>
        </div>
        {loading && (
          <div className="flex items-center justify-center mt-6">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        )}
        {!loading && results.hints && (
          <>
            <div className="mt-5 rounded-2xl border border-slate-800/70 bg-slate-900/60 p-4 shadow-lg shadow-slate-950/40">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-cyan-300">Hints</h2>
              </div>
              <div className="mt-3 space-y-2">
                <div className="rounded-lg border border-slate-800/60 bg-slate-950/40 p-2.5">
                  <div className="text-xs uppercase tracking-wide text-slate-400">
                    Previous
                  </div>
                  <div className="mt-1 font-mono text-sm text-slate-200 break-all">
                    {results.hints.prev || "N/A"}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800/60 bg-slate-950/40 p-2.5">
                  <div className="text-xs uppercase tracking-wide text-slate-400">
                    Next
                  </div>
                  <div className="mt-1 font-mono text-sm text-slate-200 break-all">
                    {results.hints.next || "N/A"}
                  </div>
                </div>
              </div>
            </div>
            {results.locksEnabled && (
              <div className="mt-5 rounded-2xl border border-slate-800/70 bg-slate-900/60 p-4 shadow-lg shadow-slate-950/40">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-cyan-300">
                    Unbonding Locks
                  </h2>
                  {results.locks && results.locks.length > 0 && (
                    <span className="text-xs uppercase tracking-wide text-cyan-200 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-full">
                      {results.locks.length} total
                    </span>
                  )}
                </div>
                {results.currentRound && (
                  <div className="mt-2 text-xs uppercase tracking-wide text-slate-400">
                    Current round{" "}
                    <span className="font-mono text-slate-200">
                      {results.currentRound}
                    </span>
                  </div>
                )}
                {results.locks && results.locks.length > 0 ? (
                  <ul className="mt-3 space-y-2.5">
                    {results.locks.map((lock) => {
                      const currentRound = results.currentRound
                        ? Number(results.currentRound)
                        : null;
                      const withdrawRound = Number(lock.withdrawRound);
                      const isAvailable =
                        currentRound !== null &&
                        Number.isFinite(withdrawRound) &&
                        currentRound >= withdrawRound;

                      return (
                        <li
                          key={lock.unbondingLockId}
                          className="rounded-lg border border-slate-800/60 bg-slate-950/40 p-2.5 text-slate-200"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-xs uppercase tracking-wide text-slate-400">
                              Lock ID
                            </div>
                            <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-slate-400">
                              <span>Withdraw round</span>
                              <span className="text-slate-500">•</span>
                              <span>Amount</span>
                            </div>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                            <div className="font-mono text-sm break-all text-slate-200">
                              {lock.unbondingLockId}
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="font-mono text-sm text-slate-200">
                                {lock.withdrawRound}
                              </div>
                              <div className="font-mono text-sm text-slate-200">
                                {lock.amount}
                              </div>
                              {currentRound !== null && (
                                <span
                                  className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border ${
                                    isAvailable
                                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/40"
                                      : "bg-amber-500/10 text-amber-300 border-amber-500/40"
                                  }`}
                                >
                                  {isAvailable ? "available" : "pending"}
                                </span>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-slate-300 mt-2">No unbonding locks.</p>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
