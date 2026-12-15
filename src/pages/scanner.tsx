import type {
  GetServerSidePropsContext,
  GetServerSidePropsResult,
  NextPage,
} from "next";
import Head from "next/head";
import { Scanner } from "@yudiel/react-qr-scanner";
import Drawer from "../components/Drawer";
import { getServerAuthSession } from "../server/common/get-server-auth-session";
import { Role, Station } from "@prisma/client";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import clsx from "clsx";
import { trpc } from "../utils/trpc";
import { useOfflineQueue } from "../hooks/useOfflineQueue";
import { z } from "zod";
import { Input } from "../components/Input";
import { Checkbox } from "../components/Checkbox";
import {
  type StationName,
  type WizardState,
  type WizardAction,
  type ScannerQueueItem,
  type ScanState,
  type SelectedStation,
  initialWizardState,
  stationLabels,
} from "../schemas/scanner";

function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case "SELECT_STATION": {
      if (action.stationName === "checkIn" || action.stationName === "judges") {
        return {
          step: "ready",
          station: {
            name: action.stationName,
            stationId: action.stationName,
            optionLabel: null,
          },
        };
      }
      return {
        step: "selectingOption",
        station: {
          name: action.stationName,
          stationId: null,
          optionLabel: null,
        },
      };
    }
    case "SELECT_OPTION":
      if (!state.station) return state;
      return {
        ...state,
        step: "ready",
        station: {
          name: state.station.name,
          stationId: action.stationId,
          optionLabel: action.optionLabel,
        },
      };
    case "RESET":
      return initialWizardState;
    default:
      return state;
  }
}

const StationSelection: React.FC<{
  stations: {
    checkIn: boolean;
    food: boolean;
    events: boolean;
    sleepingBag: boolean;
    hardware: boolean;
    judges: boolean;
  };
  changeStation: (stationName: StationName) => void;
}> = ({ stations, changeStation }) => {
  return (
    <div className="rounded-md p-8 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 bg-white border">
      <h2 className="text-xl font-semibold mb-4 text-black dark:text-white text-center">
        Select Station
      </h2>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 text-center mb-6">
        Choose which station you are scanning for.
      </p>
      <div className="flex flex-col gap-3 max-w-md mx-auto">
        {stations.checkIn && (
          <button
            onClick={() => changeStation("checkIn")}
            className="px-6 py-4 rounded-lg font-medium transition-colors bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600"
          >
            Check In
          </button>
        )}
        {stations.food && (
          <button
            onClick={() => changeStation("food")}
            className="px-6 py-4 rounded-lg font-medium transition-colors bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600"
          >
            Food
          </button>
        )}
        {stations.events && (
          <button
            onClick={() => changeStation("events")}
            className="px-6 py-4 rounded-lg font-medium transition-colors bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600"
          >
            Events
          </button>
        )}
        {stations.sleepingBag && (
          <button
            onClick={() => changeStation("sleepingBag")}
            className="px-6 py-4 rounded-lg font-medium transition-colors bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600"
          >
            Sleeping Bag
          </button>
        )}
        {stations.hardware && (
          <button
            onClick={() => changeStation("hardware")}
            className="px-6 py-4 rounded-lg font-medium transition-colors bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600"
          >
            Hardware
          </button>
        )}
        {stations.judges && (
          <button
            onClick={() => changeStation("judges")}
            className="px-6 py-4 rounded-lg font-medium transition-colors bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600"
          >
            Judges
          </button>
        )}
      </div>
    </div>
  );
};

const StationConfigSelection: React.FC<{
  stationName: StationName;
  options: Station[];
  changeStationOption: (stationId: string, optionLabel: string) => void;
  onBack: () => void;
}> = ({ stationName, options, changeStationOption, onBack }) => {
  const [search, setSearch] = useState("");
  const filteredOptions = options.filter((opt) =>
    opt.option.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="rounded-md p-8 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 bg-white border flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300"
        >
          ← Back
        </button>
      </div>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 text-center">
        {stationName === "food" && "Which meal are you serving?"}
        {stationName === "events" && "Which event are you scanning for?"}
        {stationName === "sleepingBag" && "Is this a check out or return?"}
        {stationName === "hardware" && "Is this a sign out or return?"}
      </p>
      <Input
        placeholder="Search for an option"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="flex flex-col gap-3 ">
        {filteredOptions.length === 0 ? (
          <p className="text-center text-red-500 dark:text-red-400">
            No options configured. Please add options in the admin panel.
          </p>
        ) : (
          filteredOptions.map((opt) => (
            <button
              key={opt.id}
              className="px-6 py-4 rounded-lg font-medium transition-colors bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600"
              onClick={() => changeStationOption(opt.id, opt.option)}
            >
              {opt.option}
            </button>
          ))
        )}
      </div>
    </div>
  );
};

const HardwareSignOutForm: React.FC<{
  userId: string;
  onDone: (message: string) => void;
  onCancel: () => void;
}> = ({ userId, onDone, onCancel }) => {
  const utils = trpc.useUtils();
  const [items, setItems] = useState<{ name: string; quantity: number }[]>([]);
  const [newItem, setNewItem] = useState("");
  const [idCollected, setIdCollected] = useState(false);
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const { data: hardwareList } = trpc.scanner.getStationOptions.useQuery({
    name: "hardware",
  });
  const listedNames = new Set(hardwareList?.map((s) => s.option));

  const signOut = trpc.equipment.signOutHardware.useMutation({
    onSuccess: () => {
      utils.equipment.getHardwareStatus.invalidate({ userId });
      onDone("Hardware signed out");
    },
  });

  const handleAddItem = () => {
    const name = newItem.trim();
    if (!name) return;
    if (items.some((item) => item.name === name)) {
      setFormError(`${name} is already added, change its quantity instead`);
      return;
    }
    setItems([...items, { name, quantity: 1 }]);
    setNewItem("");
    setFormError(null);
  };

  const quantitiesValid = items.every(
    (item) =>
      Number.isInteger(item.quantity) &&
      item.quantity >= 1 &&
      item.quantity <= 100,
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Input
          placeholder="Pick from the list or type an item"
          list="hardware-list"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleAddItem();
          }}
        />
        <datalist id="hardware-list">
          {hardwareList?.map((s) => (
            <option key={s.id} value={s.option} />
          ))}
        </datalist>
        <button
          onClick={handleAddItem}
          disabled={!newItem.trim()}
          className="px-4 py-2 rounded-lg text-sm font-medium transition-colors bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-600 disabled:opacity-50"
        >
          Add
        </button>
      </div>

      {items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {items.map((item, index) => (
            <li key={item.name} className="flex items-center gap-2">
              <span className="flex-1 text-sm text-neutral-900 dark:text-neutral-100">
                {item.name}
                {!listedNames.has(item.name) && (
                  <span className="ml-2 text-xs italic text-neutral-500 dark:text-neutral-400">
                    free text
                  </span>
                )}
              </span>
              <Input
                type="number"
                min={1}
                max={100}
                step={1}
                className="w-20"
                aria-label={`${item.name} quantity`}
                value={item.quantity || ""}
                onChange={(e) =>
                  setItems(
                    items.map((it, i) =>
                      i === index
                        ? { ...it, quantity: Number(e.target.value) }
                        : it,
                    ),
                  )
                }
              />
              <button
                onClick={() => setItems(items.filter((_, i) => i !== index))}
                className="text-sm text-red-600 dark:text-red-400 hover:underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <label className="flex items-center gap-2 text-sm text-neutral-900 dark:text-neutral-100">
        <Checkbox
          checked={idCollected}
          onCheckedChange={(checked) => setIdCollected(checked === true)}
        />
        ID collected
      </label>

      <Input
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      {(formError || signOut.error) && (
        <p className="text-sm text-red-600 dark:text-red-400 text-center">
          {formError ?? signOut.error?.message}
        </p>
      )}

      <div className="flex gap-2 justify-end">
        <button
          onClick={onCancel}
          className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300"
        >
          Cancel
        </button>
        <button
          onClick={() => signOut.mutate({ userId, items, idCollected, notes })}
          disabled={items.length === 0 || !quantitiesValid || signOut.isPending}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-primary text-white disabled:opacity-50"
        >
          {signOut.isPending ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
};

const HardwareReturnForm: React.FC<{
  userId: string;
  outstanding: { name: string; quantity: number }[];
  idHeld: boolean;
  onDone: (message: string) => void;
  onCancel: () => void;
}> = ({ userId, outstanding, idHeld, onDone, onCancel }) => {
  const utils = trpc.useUtils();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");

  const returnHardware = trpc.equipment.returnHardware.useMutation({
    onSuccess: ({ allReturned }) => {
      utils.equipment.getHardwareStatus.invalidate({ userId });
      onDone(
        !allReturned
          ? "Return saved. Remaining hardware is still signed out."
          : idHeld
            ? "All hardware returned. The hacker's ID can be given back."
            : "All hardware returned.",
      );
    },
  });

  const returned = outstanding
    .map((item) => ({ name: item.name, quantity: quantities[item.name] ?? 0 }))
    .filter((item) => item.quantity > 0);
  const quantitiesValid = outstanding.every((item) => {
    const quantity = quantities[item.name] ?? 0;
    return (
      Number.isInteger(quantity) && quantity >= 0 && quantity <= item.quantity
    );
  });

  if (outstanding.length === 0) {
    return (
      <button
        onClick={onCancel}
        className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300"
      >
        Back
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
          Returning
        </span>
        <button
          onClick={() =>
            setQuantities(
              Object.fromEntries(
                outstanding.map((item) => [item.name, item.quantity]),
              ),
            )
          }
          className="text-sm text-primary hover:underline"
        >
          Return all
        </button>
      </div>
      <ul className="flex flex-col gap-2">
        {outstanding.map((item) => (
          <li key={item.name} className="flex items-center gap-2">
            <span className="flex-1 text-sm text-neutral-900 dark:text-neutral-100">
              {item.name}
            </span>
            <Input
              type="number"
              min={0}
              max={item.quantity}
              step={1}
              className="w-20"
              aria-label={`${item.name} quantity returned`}
              value={quantities[item.name] ?? 0}
              onChange={(e) =>
                setQuantities({
                  ...quantities,
                  [item.name]: Number(e.target.value),
                })
              }
            />
            <span className="text-sm text-neutral-500 dark:text-neutral-400">
              / {item.quantity}
            </span>
          </li>
        ))}
      </ul>

      <Input
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      {returnHardware.error && (
        <p className="text-sm text-red-600 dark:text-red-400 text-center">
          {returnHardware.error.message}
        </p>
      )}

      <div className="flex gap-2 justify-end">
        <button
          onClick={onCancel}
          className="px-4 py-2 rounded-lg text-sm font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300"
        >
          Cancel
        </button>
        <button
          onClick={() =>
            returnHardware.mutate({ userId, items: returned, notes })
          }
          disabled={
            returned.length === 0 ||
            !quantitiesValid ||
            returnHardware.isPending
          }
          className="px-4 py-2 rounded-lg text-sm font-medium bg-primary text-white disabled:opacity-50"
        >
          {returnHardware.isPending ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
};

const HardwarePanel: React.FC<{
  userId: string;
  action: "signOut" | "return";
  onDone: (message: string) => void;
  onCancel: () => void;
}> = ({ userId, action, onDone, onCancel }) => {
  const statusQuery = trpc.equipment.getHardwareStatus.useQuery({ userId });

  if (statusQuery.isPending) {
    return (
      <p className="text-center text-neutral-500 dark:text-neutral-400 text-sm">
        Loading...
      </p>
    );
  }

  if (statusQuery.isError) {
    return (
      <div className="flex flex-col items-center gap-3">
        <p className="text-red-600 dark:text-red-400 text-center font-medium">
          {statusQuery.error.message}
        </p>
        <button
          onClick={onCancel}
          className="text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300"
        >
          Back
        </button>
      </div>
    );
  }

  const status = statusQuery.data;

  return (
    <div className="w-full max-w-md flex flex-col gap-4">
      <div className="p-4 rounded-lg border border-neutral-300 dark:border-neutral-600">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <p className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
              {status.name}
            </p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 truncate">
              {status.email ?? "No email"}
            </p>
          </div>
          {status.idHeld && (
            <span className="shrink-0 px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
              ID held
            </span>
          )}
        </div>
        {status.items.length === 0 ? (
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            No hardware signed out
          </p>
        ) : (
          <ul className="text-sm text-neutral-700 dark:text-neutral-300">
            {status.items.map((item) => (
              <li key={item.name}>
                {item.quantity} x {item.name}
              </li>
            ))}
          </ul>
        )}
      </div>

      {action === "signOut" ? (
        <HardwareSignOutForm
          userId={userId}
          onDone={onDone}
          onCancel={onCancel}
        />
      ) : (
        <HardwareReturnForm
          userId={userId}
          outstanding={status.items}
          idHeld={status.idHeld}
          onDone={onDone}
          onCancel={onCancel}
        />
      )}
    </div>
  );
};

// Expected error codes from the backend that should not be retried, only network errors should be retried.
const EXPECTED_ERROR_CODES = new Set([
  "NOT_FOUND",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "BAD_REQUEST",
]);

const ScannerUI: React.FC<{
  station: SelectedStation;
  onReset: () => void;
}> = ({ station, onReset }) => {
  const lastScannedRef = useRef<string | null>(null);
  const [scanState, setScanState] = useState<ScanState>({ status: "idle" });
  const [mode, setMode] = useState<"camera" | "manual">("camera");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  // Hardware is form-based, so identifying a hacker opens a form instead of scanning immediately
  const [hardwareUserId, setHardwareUserId] = useState<string | null>(null);
  const isHardware = station.name === "hardware";

  // Reset state when switching modes
  useEffect(() => {
    setHardwareUserId(null);
    setSearchQuery("");
    setDebouncedSearchQuery("");
    setScanState({ status: "idle" });
    lastScannedRef.current = null;
  }, [mode]);

  // Debounce search input
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const { queuedItems, addToQueue, removeFromQueue } =
    useOfflineQueue<ScannerQueueItem>();

  // scanner persistence works by adding any scanned qr code to the offline queue and removing them
  // only when the mutaiton is succesful. This is because tanstack already retries failed mutation until success.
  // Saving in the local storage is only for persistence across page reloads.
  // Expected errors (like NOT_FOUND) should NOT be retried and should be removed from queue.
  const scannerMutation = trpc.scanner.scan.useMutation({
    onSuccess: (data) => {
      // remove succesfully mutated ids from offline queue
      if (data?.id) {
        removeFromQueue(data.id);
      }
    },
    onError: (error, variables) => {
      const code = error.data?.code;
      if (code && EXPECTED_ERROR_CODES.has(code)) {
        removeFromQueue(variables.id);
      }
      setScanState({
        status: "error",
        message: error.message,
        error: JSON.stringify(error.data),
      });
    },
  });

  // Need acccess to stable mutation function
  // @see https://github.com/TanStack/query/issues/1858
  const { mutate: mutateScannedId } = scannerMutation;

  const searchUsersQuery = trpc.scanner.searchUsers.useQuery(
    { query: debouncedSearchQuery },
    { enabled: debouncedSearchQuery.length > 0 && mode === "manual" },
  );

  const handleSelectUser = (userId: string) => {
    if (isHardware) {
      setScanState({ status: "idle" });
      setHardwareUserId(userId);
      setSearchQuery("");
      return;
    }
    const stationId = station.stationId!;
    addToQueue({ id: userId, stationId });
    mutateScannedId({ id: userId, stationId });
    setSearchQuery("");
  };

  // On mount, re-mutate any queued items from previous sessions
  useEffect(() => {
    if (queuedItems.length > 0) {
      queuedItems.forEach((item) => {
        mutateScannedId({ id: item.id, stationId: item.stationId });
      });
    }
    // we only want to run this once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (scanState.status === "success" || scanState.status === "error") {
      const timer = setTimeout(() => {
        setScanState({ status: "idle" });
      }, 15000);
      return () => clearTimeout(timer);
    }
  }, [scanState.status]);

  const handleScan = useCallback(
    (result: { rawValue: string }[]) => {
      const value = result[0]?.rawValue;
      // need to deduplicate scans since scanner keeps firing and would cause infinite re-scans
      if (!value || value === lastScannedRef.current) return;
      lastScannedRef.current = value;
      scannerMutation.reset();

      let userId: string | undefined;

      const urlPattern =
        process.env.NODE_ENV === "development"
          ? /^(https:\/\/portal\.deltahacks\.com|http:\/\/localhost:\d+)\/profile\/c[a-z0-9]{24}$/
          : /^https:\/\/portal\.deltahacks\.com\/profile\/c[a-z0-9]{24}$/;

      const urlSchema = z
        .string()
        .regex(urlPattern, "Must be a valid DeltaHacks profile URL with CUID");
      if (urlSchema.safeParse(value).success) {
        // null assertion since zod validation ensures url is correct format
        userId = value.split("/profile/")[1]!;
      }
      if (z.cuid().safeParse(value).success) {
        userId = value;
      }
      if (!userId) {
        setScanState({
          status: "error",
          message: "Invalid QR code format. Please scan a valid attendee pass.",
        });
        return;
      }

      if (isHardware) {
        setScanState({ status: "idle" });
        setHardwareUserId(userId);
        return;
      }

      const stationId = station.stationId!;
      setScanState({ status: "success" });

      addToQueue({ id: userId, stationId });
      mutateScannedId({ id: userId, stationId });
    },
    [
      station.stationId,
      isHardware,
      addToQueue,
      mutateScannedId,
      scannerMutation,
    ],
  );

  const handleError = useCallback((error: unknown) => {
    console.error(error);
    setScanState({
      status: "error",
      message: "Camera error. Please try again.",
      error:
        error instanceof Error ? (error.stack ?? error.message) : String(error),
    });
  }, []);

  const closeHardwarePanel = () => {
    setHardwareUserId(null);
    lastScannedRef.current = null;
  };

  return (
    <>
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 bg-neutral-200 dark:bg-neutral-700 rounded-lg p-1 w-fit mx-auto">
          <button
            onClick={() => setMode("camera")}
            className={clsx(
              "px-3 py-2 rounded text-sm font-medium transition-colors",
              mode === "camera"
                ? "bg-primary text-white"
                : "text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100",
            )}
          >
            Camera
          </button>
          <button
            onClick={() => setMode("manual")}
            className={clsx(
              "px-3 py-2 rounded text-sm font-medium transition-colors",
              mode === "manual"
                ? "bg-primary text-white"
                : "text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100",
            )}
          >
            Manual
          </button>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-black dark:text-white">
              Station:
            </span>
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-primary text-white">
              {stationLabels[station.name]}
            </span>
          </div>
          <button
            onClick={onReset}
            className="text-sm text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300"
          >
            Change Station
          </button>
        </div>
      </div>

      <div className="rounded-md p-6 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 bg-white border">
        <div className="flex flex-col items-center justify-center">
          {hardwareUserId ? (
            <HardwarePanel
              userId={hardwareUserId}
              action={
                station.stationId === "hardware:return" ? "return" : "signOut"
              }
              onDone={(message) => {
                closeHardwarePanel();
                setScanState({ status: "success", message });
              }}
              onCancel={closeHardwarePanel}
            />
          ) : mode === "camera" ? (
            <>
              <div
                className={clsx(
                  "relative w-full max-w-[320px] border-4 border-dashed rounded-md p-1",
                  scanState.status === "success"
                    ? "border-green-500"
                    : scanState.status === "error"
                      ? "border-red-500"
                      : "border-primary",
                )}
              >
                <Scanner
                  onScan={handleScan}
                  onError={handleError}
                  sound={false}
                  constraints={{
                    facingMode: "environment",
                    aspectRatio: 1,
                    width: { ideal: 1920 },
                    height: { ideal: 1080 },
                  }}
                  components={{
                    finder: false,
                  }}
                  classNames={{
                    container: "w-full h-full",
                    video: "w-full h-full object-cover rounded",
                  }}
                />
              </div>
              <p className="mt-4 text-neutral-500 dark:text-neutral-400 text-center">
                Position the QR code within the frame to scan
              </p>
            </>
          ) : (
            <>
              <div className="w-full max-w-md">
                <Input
                  placeholder="Search by name, email, or first/last name"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
                {searchUsersQuery.isLoading && (
                  <p className="mt-4 text-center text-neutral-500 dark:text-neutral-400 text-sm">
                    Searching...
                  </p>
                )}
                {searchUsersQuery.isError && (
                  <p className="mt-4 text-center text-red-600 dark:text-red-400 text-sm">
                    Error loading search results:{" "}
                    {searchUsersQuery.error.message}
                  </p>
                )}
                {debouncedSearchQuery &&
                  searchUsersQuery.data &&
                  searchUsersQuery.data.length > 0 && (
                    <div className="mt-4 border border-neutral-300 dark:border-neutral-600 rounded-md overflow-hidden">
                      <div className="max-h-64 overflow-y-auto">
                        {searchUsersQuery.data.map((user) => (
                          <button
                            key={user.id}
                            onClick={() => handleSelectUser(user.id)}
                            className="w-full px-4 py-3 text-left border-b border-neutral-200 dark:border-neutral-700 last:border-b-0 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors flex flex-col"
                          >
                            <span className="font-medium text-neutral-900 dark:text-neutral-100">
                              {user.firstName && user.lastName
                                ? `${user.firstName} ${user.lastName}`
                                : user.name}
                            </span>
                            <span className="text-sm text-neutral-500 dark:text-neutral-400">
                              {user.email}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                {debouncedSearchQuery &&
                  searchUsersQuery.data &&
                  searchUsersQuery.data.length === 0 && (
                    <p className="mt-4 text-center text-neutral-500 dark:text-neutral-400 text-sm">
                      No attendees found matching your search
                    </p>
                  )}
              </div>
              <p className="mt-4 text-neutral-500 dark:text-neutral-400 text-center text-sm">
                Search for an attendee to scan them in manually
              </p>
            </>
          )}

          {/* Errors from scanning */}
          <div className="mt-4 w-full min-h-[120px]">
            {scanState.status === "error" && scanState.message && (
              <p className="text-red-600 dark:text-red-400 text-center font-medium">
                {scanState.message}
              </p>
            )}

            {scanState.status === "success" && scanState.message && (
              <p className="text-green-600 dark:text-green-400 text-center font-medium">
                {scanState.message}
              </p>
            )}

            {scannerMutation.data && (
              <div className="w-full max-w-sm mx-auto p-4 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center text-white font-semibold text-lg">
                    {scannerMutation.data.name?.charAt(0).toUpperCase() ?? "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-green-900 dark:text-green-100 truncate">
                      {scannerMutation.data.name ?? "Unknown"}
                    </p>
                    <p className="text-sm text-green-700 dark:text-green-300 truncate">
                      {scannerMutation.data.email ?? "No email"}
                    </p>
                    {scannerMutation.data.metadata && (
                      <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                        {scannerMutation.data.metadata}
                      </p>
                    )}
                  </div>
                  <span className="text-green-600 dark:text-green-400 text-xl">
                    ✓
                  </span>
                </div>
                <p className="text-xs text-green-600 dark:text-green-400 text-center font-medium">
                  Successfully scanned
                </p>
              </div>
            )}

            {scanState.status === "error" && scanState.error && (
              <details className="w-full">
                <summary className="text-red-600 dark:text-red-400 text-center font-medium cursor-pointer text-xs">
                  Error details (For Tech Team Use)
                </summary>
                <pre className="mt-2 p-3 max-h-40 overflow-auto text-left text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-md whitespace-pre-wrap break-words">
                  {scanState.error}
                </pre>
              </details>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

interface ScannerPageProps {
  availableStations: {
    checkIn: boolean;
    food: boolean;
    events: boolean;
    sleepingBag: boolean;
    hardware: boolean;
    judges: boolean;
  };
}

const ScannerPage: NextPage<ScannerPageProps> = ({ availableStations }) => {
  const { data: stationOptions } = trpc.scanner.listStations.useQuery();

  const [wizard, dispatch] = useReducer(wizardReducer, initialWizardState);

  const renderWizardStep = () => {
    switch (wizard.step) {
      case "selectingStation":
        return (
          <StationSelection
            stations={availableStations}
            changeStation={(stationName) =>
              dispatch({ type: "SELECT_STATION", stationName })
            }
          />
        );
      case "selectingOption":
        return wizard.station ? (
          <StationConfigSelection
            stationName={wizard.station.name}
            options={
              wizard.station.name === "hardware"
                ? [
                    {
                      id: "hardware:signOut",
                      option: "Sign out",
                      name: "hardware",
                      dhYear: "",
                    },
                    {
                      id: "hardware:return",
                      option: "Return",
                      name: "hardware",
                      dhYear: "",
                    },
                  ]
                : wizard.station.name === "sleepingBag"
                  ? [
                      {
                        id: "sleepingBag:borrow",
                        option: "Borrow",
                        name: "sleepingBag",
                        dhYear: "",
                      },
                      {
                        id: "sleepingBag:return",
                        option: "Return",
                        name: "sleepingBag",
                        dhYear: "",
                      },
                    ]
                  : stationOptions?.[wizard.station.name] || []
            }
            changeStationOption={(stationId, optionLabel) =>
              dispatch({ type: "SELECT_OPTION", stationId, optionLabel })
            }
            onBack={() => dispatch({ type: "RESET" })}
          />
        ) : null;
      case "ready":
        return wizard.station ? (
          <ScannerUI
            station={wizard.station}
            onReset={() => dispatch({ type: "RESET" })}
          />
        ) : null;
    }
  };

  return (
    <>
      <Head>
        <title>QR Scanner - Deltahacks 13</title>
      </Head>

      <Drawer
        pageTabs={[
          { pageName: "Dashboard", link: "/dashboard" },
          { pageName: "Scanner", link: "/scanner" },
        ]}
      >
        <main className="px-7 py-16 sm:px-14 lg:pl-20 2xl:pt-20">
          <div className="max-w-4xl">
            <h1 className="text-2xl font-bold mb-8 text-black dark:text-white">
              QR Code Scanner
            </h1>
            {renderWizardStep()}
          </div>
        </main>
      </Drawer>
    </>
  );
};

export const getServerSideProps = async (
  context: GetServerSidePropsContext,
): Promise<GetServerSidePropsResult<ScannerPageProps>> => {
  const session = await getServerAuthSession(context);

  if (!session || !session.user) {
    return { redirect: { destination: "/login", permanent: false } };
  }

  const userRoles = session.user.role || [];
  const requiredRoles = [
    Role.ADMIN,
    Role.GENERAL_SCANNER,
    Role.FOOD_MANAGER,
    Role.EVENT_MANAGER,
  ];
  const authorized = requiredRoles.some((role) => userRoles.includes(role));

  if (!authorized) {
    return { redirect: { destination: "/dashboard", permanent: false } };
  }

  const availableStations = {
    checkIn:
      userRoles.includes(Role.ADMIN) ||
      userRoles.includes(Role.GENERAL_SCANNER),
    food:
      userRoles.includes(Role.ADMIN) || userRoles.includes(Role.FOOD_MANAGER),
    events:
      userRoles.includes(Role.ADMIN) || userRoles.includes(Role.EVENT_MANAGER),
    sleepingBag:
      userRoles.includes(Role.ADMIN) ||
      userRoles.includes(Role.GENERAL_SCANNER),
    hardware:
      userRoles.includes(Role.ADMIN) ||
      userRoles.includes(Role.GENERAL_SCANNER),
    judges: userRoles.includes(Role.ADMIN),
  };

  return {
    props: {
      availableStations,
    },
  };
};

export default ScannerPage;
