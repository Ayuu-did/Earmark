import { create } from "zustand";
import * as Freight from "@stellar/freighter-api";
import { toast } from "sonner";

interface WalletState {
  address: string | null;
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
}

async function ensureFreighterAllowed(): Promise<boolean> {
  try {
      const { isAllowed } = await Freight.isAllowed();
      if (!isAllowed) {
        const result = await Freight.setAllowed();
        return result.isAllowed;
    }
    return true;
  } catch {
    return false;
  }
}

export const useWalletStore = create<WalletState>((set) => ({
  address: null,
  isConnected: false,

  connect: async () => {
    try {
      const alreadyConnected = await Freight.isConnected();
      if (!alreadyConnected) {
        toast.error("Please install the Freighter wallet extension.");
        return;
      }

      const allowed = await ensureFreighterAllowed();
      if (!allowed) {
        toast.error("Wallet access was denied. Please allow access and try again.");
        return;
      }

      const { address } = await Freight.getAddress();

      set({ address, isConnected: true });
      toast.success("Wallet connected");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : String(err);

      if (message.toLowerCase().includes("reject")) {
        toast.error("Connection rejected by user");
      } else if (
        message.toLowerCase().includes("not installed") ||
        message.toLowerCase().includes("freighter")
      ) {
        toast.error("Freighter wallet is not installed");
      } else {
        toast.error(`Failed to connect wallet: ${message}`);
      }

      set({ address: null, isConnected: false });
    }
  },

  disconnect: () => {
    set({ address: null, isConnected: false });
    toast.success("Wallet disconnected");
  },
}));
