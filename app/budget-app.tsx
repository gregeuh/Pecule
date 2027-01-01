"use client";
import type { Modal } from "./budget-modal";
import CatchUpSheet from "./catch-up";
import { pause } from "../lib/catch-up";
import { opensWithLast } from "../lib/open-last";
import OperationEditor from "./operation-editor";
import AccountEditor from "./account-editor";
import TransferEditor from "./transfer-editor";

import { confirmedTransfer, operationToJournal } from "./save-continuity";
import LaunchScreen from "./launch-screen";
import LaunchTransition from "./launch-transition";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useEffectEvent,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ArrowLeft,
  ArrowRight,
  Plus,
  LayoutGrid,
  Wallet,
  Repeat2,
  ChartNoAxesCombined,
  ChevronRight,
  ChevronDown,
  X,
  Cloud,
  CloudOff,
  Settings2,
  Search,
  Download,
  Upload,
  Sparkles,
  Pencil,
  Trash2,
  LoaderCircle,
  CircleAlert,
  LockKeyhole,
  Keyboard,
  ChartPie,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import {
  accountBalance,
  colors,
  demoBudget,
  emptyBudget,
  materialize,
  money,
  overview,
  shortDate,
  parseDate,
  dateISO,
  shiftDate,
  todayISO,
  type Account,
  type Goal,
  type Budget,
  type Rule,
  type Transaction,
} from "../lib/budget";
import {
  transactionRecurrence,
  convertTransactionToRecurring,
  recurrenceFromNewOperation,
} from "../lib/transaction-recurrence";
import { intervalOf, rhythmLabel } from "../lib/rhythm";
import { repeatFromForm, whenNext } from "./repeat-picker";
import { reserveLines } from "../lib/budget-presentation";
import { getAvailableSignal } from "../lib/available-signal";
import { pendingCaptureIntent } from "../lib/offline-reconcile";
import { useOfflineQueue } from "./use-offline-queue";
import {
  queueOperation,
  removePendingOperations,
  deactivateOfflineProfile,
  offlinePreparationToken,
  forgetBudgetSnapshot,
  readBudgetSnapshot,
} from "../lib/offline-store";
import PendingOperations from "./pending-operations";
import { useModalViewport } from "./use-modal-viewport";
import { BudgetSync, BudgetRequestError } from "../lib/budget-sync";
import { categoryIdentity, classifyAlways, rememberCategory } from "../lib/category-rules";
import ReadableNamesSheet from "./readable-names-sheet";
import HomeLayoutEditor from "./home-layout-editor";
import NotOnStatementSheet from "./not-on-statement-sheet";
import RuleActions from "./rule-actions";
import GoalActions from "./goal-actions";
import PastRecurrencesSetting from "./past-recurrences-setting";
import CalculationSheet from "./calculation-sheet";
import BudgetChecks from "./budget-checks";
import { dismissCheck } from "../lib/budget-checks";
import { acceptPriceChange, withPrice, type PriceChange } from "../lib/price-change";
import SavingsSetup from "./savings-setup";
import { keepBankLabel } from "../lib/readable-names";
import ConflictValue from "./conflict-value";
import BudgetSetup from "./budget-setup";
import BankReconciliation, { type ReconciliationDraft } from "./bank-reconciliation";
import BulkEdit from "./bulk-edit";
import TransferMatching from "./transfer-matching";

import BankImport, { type ImportDraft } from "./bank-import";
import { mergeBudgets, sameBudgetValue, type MergeConflict } from "../lib/budget-merge";
import { importBatches, removeImportBatch } from "../lib/import-batches";
import { budgetSchema } from "../lib/validation";
import SettingsPage, { type SettingsView } from "./settings-page";
import TransactionsPage from "./transactions-page";
import AccountsPage from "./accounts-page";
import GoalsPage from "./goals-page";
import GlobalSearch from "./global-search";
import { postponeExpense, recordPaydaySavings } from "../lib/month-assist";
import { recordBridgeRepay, recordSavingsBridge } from "../lib/savings-bridge";
import SavingsBridgeSheet from "./savings-bridge-sheet";
import PurchaseSheet from "./purchase-sheet";
import { AppLock, FaceIdOffer } from "./face-id-ui";
import { PrivacyShade } from "./account-security-ui";
import { faceIdOffered, platformBiometricsAvailable, takePasswordSignIn } from "./face-id";
import { authClient } from "../lib/auth-client";
import MonthReviewSheet from "./month-review-sheet";
import MonthPointSheet, { ofMonth } from "./month-point";
import { nextPoint, pointKey } from "../lib/month-point";
import { monthName, monthReview } from "../lib/month-review";
import RecurringPage from "./recurring-page";
import GoalEditor from "./goal-editor";
import RuleEditor from "./rule-editor";
import { downloadFile } from "./download-file";
import { usePrivacyPreference, useNetworkOnline, useGoogleReturn, useCompactViewport } from "./browser-preferences";
import { FormDraftProvider, useFormDraftStore } from "./form-drafts";
import { CaptureRoutine, DailyReview, catchupDate } from "./capture-routine";
import { CaptureFavorites, FavoriteEditor } from "./capture-favorites";
import { captureAccount, favoriteFromTransaction, type Favorite } from "../lib/capture";
import AccountBalanceAdjustment from "./account-balance-adjustment";
import TransactionFilters, { type OperationFilterValues } from "./operation-filters";
import EmptyState from "./empty-state";
import { ErrorMessage } from "./interface-feedback";
import CategoryIcon from "./category-icon";
import ForecastOutlook from "./forecast-outlook";
import FormOptions from "./form-options";
import WalletAccounts from "./wallet-accounts";
import ClarteDashboard from "./clarte-dashboard";
import SpendingPlan from "./spending-plan";
import MobileDock from "./mobile-dock";
import { GestureActions } from "./operation-gesture";
import QuickAddGesture from "./quick-add-gesture";
import { usePreviewDepth } from "./use-preview-depth";
import { useWalletGesture } from "./use-wallet-gesture";
import WalletAccountDetail from "./wallet-account-detail";
import { walletSurfaceStyles } from "../lib/wallet-presentation";
import { useViewMotion } from "./use-view-motion";
import { blurSwap, hasExpandOrigin, unveilAmounts } from "./ux-motion";
import BudgetNotice from "./budget-notice";
import { useModalMotion } from "./use-modal-motion";
import {
  WalletActionIcon,
  PrivacyShutter,
  NavigationIndicator,
  type OccurrenceReceipt,
} from "./signature-interactions";
import { occurrenceFeedback } from "../lib/occurrence-feedback";
import { confirmationKind, type ConfirmationKind } from "../lib/confirmation-kind";
import { MerchantIcon } from "./merchant-fields";
import { revealFormControl } from "./validated-form";
import { csvCell, parseAmount } from "../lib/csv";

/** The button that opened the current sheet, noted when it is tapped (the page behind becomes inert right after). */
const opener: { element: HTMLElement | null } = { element: null };
type Page = "plan" | "overview" | "transactions" | "recurring" | "accounts" | "goals" | "settings";

const nav: { id: Page; label: string; short: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Vue d’ensemble", short: "Accueil", icon: LayoutGrid },
  { id: "transactions", label: "Opérations", short: "Opérations", icon: ArrowLeftRight },
  { id: "recurring", label: "Récurrences", short: "Récurrences", icon: Repeat2 },
  { id: "accounts", label: "Mes comptes", short: "Comptes", icon: Wallet },
  { id: "goals", label: "Mon épargne", short: "Épargne", icon: ChartNoAxesCombined },
];
/** Titles of the windows whose title does not depend on their content. */
const modalTitles: Record<
  Exclude<
    Modal["type"],
    | "wallet-account"
    | "reconcile"
    | "favorite"
    | "transaction"
    | "account"
    | "rule"
    | "goal"
    | "confirm"
    | "rule-actions"
    | "goal-actions"
  >,
  string
> = {
  "operation-actions": "Actions de l’opération",
  "account-actions": "Raccourcis du compte",
  review: "Faire le point sur ma saisie",
  favorites: "Vos favoris",
  balance: "Ajuster le solde",
  "account-forecast": "Solde prévisionnel",
  filters: "Filtrer les opérations",
  search: "Rechercher",
  bulk: "Modifier plusieurs opérations",
  "match-transfers": "Associer des virements internes",
  imports: "Vos imports bancaires",
  "readable-names": "Des noms plus lisibles",
  "home-layout": "Mon accueil",
  "not-on-statement": "Pas sur votre relevé",
  "past-recurrences": "Quand compter une récurrence ?",
  "savings-setup": "Ranger dans le livret",
  "savings-bridge": "Combler le mois",
  purchase: "Et si j’achète… ?",
  "catch-up": "Repartir de mon vrai solde",
  "face-id": "La prochaine fois, entrez avec Face ID ?",
  "month-review": "Bilan",
  "month-point": "Votre point du mois",
  actions: "Ajouter",
  transfer: "Enregistrer un virement",
  contribution: "Faire grandir votre projet",
  import: "Importer vos opérations",
  start: "Bienvenue chez vous.",
  calculation: "Pourquoi ce montant ?",
  install: "Pécule, à portée de main.",
};
function windowTitle(modal: Modal, accounts: Account[], rules: Rule[], goals: Goal[]) {
  const name = (id: string) => accounts.find((a) => a.id === id)?.name;
  switch (modal.type) {
    case "wallet-account":
      return name(modal.accountId) ?? "Le compte";
    case "reconcile":
      return `Rapprocher ${name(modal.accountId) ?? "le compte"}`;
    case "favorite":
      return modal.item ? "Modifier le favori" : "Créer un favori";
    case "transaction":
      return modal.item
        ? "Le détail de l’opération"
        : modal.favoriteId && modal.initialLabel
          ? modal.initialLabel
          : "Ajouter une opération";
    case "account":
      return modal.item ? "Modifier le compte" : "Un nouveau compte";
    case "rule":
      return modal.item
        ? "Modifier la récurrence"
        : modal.proposal
          ? "Vérifier cette récurrence"
          : "Prévoir une récurrence";
    case "goal":
      if (modal.item) return modal.item.accountId ? "Modifier l’enveloppe" : "Modifier votre objectif";
      return modal.accountId ? "Nouvelle enveloppe" : "Un projet à concrétiser";
    case "goal-actions":
      return goals.find((g) => g.id === modal.goalId)?.name ?? "L’objectif";
    case "rule-actions":
      return rules.find((r) => r.id === modal.ruleId)?.label ?? "La récurrence";
    case "month-point":
      return `Point ${ofMonth(modal.month)}`;
    case "confirm":
      return modal.title;
    default:
      return modalTitles[modal.type];
  }
}
const pageTitles: Record<Page, string> = {
  plan: "Équilibre",
  overview: "Vue d’ensemble",
  transactions: "Opérations",
  recurring: "Récurrences",
  accounts: "Comptes",
  goals: "Épargne",
  settings: "Réglages",
};
nav.push({ id: "plan", label: "Mon équilibre 50/30/20", short: "Équilibre", icon: LayoutGrid });
const uid = () => crypto.randomUUID();
/** « Samedi 28 novembre », above each page title. */
const longDate = (date: string) => {
  const text = parseDate(date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return text.charAt(0).toUpperCase() + text.slice(1);
};

type BudgetAppProps = { user: { id?: string; name: string | null; email: string } | null };
export default function BudgetApp(props: BudgetAppProps) {
  return (
    <FormDraftProvider>
      <BudgetAppContent {...props} />
    </FormDraftProvider>
  );
}
function BudgetAppContent({ user }: BudgetAppProps) {
  const drafts = useFormDraftStore();
  const compact = useCompactViewport();
  const modalKey = (value: Modal) =>
    [
      value.type,
      "item" in value ? (value.item?.id ?? "new") : value.type === "balance" ? value.accountId : "new",
      value.type === "transaction" ? (value.direction ?? "expense") : "",
      value.type === "transaction" ? (value.accountId ?? "") : "",
      value.type === "rule" ? (value.sourceTransactionId ?? value.proposal?.label ?? "") : "",
      "goal" in value ? (value.goal?.id ?? "") : "",
      value.type === "transaction" ? (value.sequence ?? 0) : "",
      value.type === "transaction" ? (value.favoriteId ?? "") : "",
      value.type === "transaction" ? (value.initialDate ?? "current") : "",
    ].join(":");
  const [today, setToday] = useState(todayISO);
  const pendingCapture = useRef<Extract<Modal, { type: "transaction" }> | null>(null);
  const [merchantDirection, setMerchantDirection] = useState("expense");
  const [budget, setBudget] = useState<Budget>(() => demoBudget(todayISO()));
  const [demo, setDemoState] = useState(true),
    [hasBudget, setHasBudget] = useState(false),
    [loaded, setLoaded] = useState(!user);
  /** When the figures on screen were last confirmed, while they come from this device and not from the server yet. */
  const [staleSince, setStaleSince] = useState<string | null>(null);
  const staleRef = useRef(false);
  const markStale = useCallback((savedAt: string | null) => {
    staleRef.current = !!savedAt;
    setStaleSince(savedAt);
  }, []);
  const [launchFromBoot] = useState(!loaded);
  const demoScope = useRef(true);
  const setDemo = useCallback(
    (value: boolean) => {
      if (demoScope.current !== value) drafts?.clearAll();
      demoScope.current = value;
      setDemoState(value);
    },
    [drafts],
  );
  const googleReturn = useGoogleReturn();
  const [selectedPage, setPage] = useState<Page | null>(null),
    [saving, setSaving] = useState(false);
  const page = selectedPage ?? (googleReturn ? "settings" : "overview");
  const [chosenSettingsView, setSettingsView] = useState<SettingsView>("list");
  // Back from Google: straight to « Mon compte », where the connection is shown.
  const settingsView = selectedPage ? chosenSettingsView : googleReturn ? "account" : chosenSettingsView;
  const { modal, setModal: transitionModal, dialogRef, backdropRef, shadeRef, closingRef } = useModalMotion<Modal>();
  useModalViewport(!!modal, backdropRef);
  const modalSession = useRef(false);
  const headingAfterClose = useRef(false);
  const online = useNetworkOnline();
  const [loadError, setLoadError] = useState(false),
    [error, setError] = useState(""),
    [toast, setToastText] = useState("");
  const [toastSuccess, setToastSuccess] = useState(false),
    [toastSequence, setToastSequence] = useState(0);
  const [toastKind, setToastKind] = useState<ConfirmationKind>("confirmation");
  const [toastReceipt, setToastReceipt] = useState<OccurrenceReceipt | undefined>();
  const [undoTransaction, setUndoTransaction] = useState<Transaction>();
  const setToast = useCallback(
    (
      message: string,
      success = false,
      kind: ConfirmationKind = "confirmation",
      receipt?: OccurrenceReceipt,
      undo?: Transaction,
    ) => {
      setUndoTransaction(undo);
      setToastText(message);
      setToastSuccess(success);
      setToastKind(kind);
      setToastReceipt(receipt);
      setToastSequence((n) => n + 1);
    },
    [],
  );
  const [hidden, setHidden] = usePrivacyPreference();
  const setModal = useCallback(
    (value: Modal | null) => {
      if (value === null) setError("");
      transitionModal(value);
    },
    [transitionModal, setError],
  );
  const [query, setQuery] = useState(""),
    [typeFilter, setTypeFilter] = useState("all"),
    [accountFilter, setAccountFilter] = useState("all"),
    [categoryFilter, setCategoryFilter] = useState<string[]>([]),
    [amountFilter, setAmountFilter] = useState({ min: "", max: "" }),
    /** Micro-interactions after a capture: the button turns into « Enregistrée », the new row glows, the amount says by how much it moved. */
    [savedFlash, setSavedFlash] = useState(false),
    [freshSave, setFreshSave] = useState<{ id: string; amount: number; at: number } | null>(null),
    [month, setMonth] = useState(todayISO().slice(0, 7));
  const [sync] = useState(() => new BudgetSync(undefined, 20_000, user?.id));
  const [sessionExpired, setSessionExpired] = useState(false);
  const [reconciliationDrafts, setReconciliationDrafts] = useState<Record<string, ReconciliationDraft>>({});
  const [transactionEpoch, setTransactionEpoch] = useState(0);
  const retainReconciliationDraft = useCallback(
    (id: string, draft: ReconciliationDraft) => setReconciliationDrafts((previous) => ({ ...previous, [id]: draft })),
    [setReconciliationDrafts],
  );
  const [importDraft, setImportDraft] = useState<ImportDraft | null>(null);
  const [comparisonImports, setComparisonImports] = useState<Record<string, ImportDraft>>({});
  const importContextAccount = modal?.type === "import" && modal.returnTo ? modal.accountId : undefined;
  const importReturn =
    modal?.type === "import" && modal.returnTo && importContextAccount
      ? ({ type: modal.returnTo, accountId: importContextAccount } as const)
      : modal?.type === "import" && modal.pointMonth
        ? ({ type: "month-point", month: modal.pointMonth, step: 2 } as const)
        : null;
  const retainActiveImportDraft = useCallback(
    (draft: ImportDraft | null) => {
      if (!importContextAccount) {
        setImportDraft(draft);
        return;
      }
      setComparisonImports((previous) => {
        if (draft) return { ...previous, [importContextAccount]: draft };
        if (!previous[importContextAccount]) return previous;
        const next = { ...previous };
        delete next[importContextAccount];
        return next;
      });
    },
    [importContextAccount],
  );
  const [conflict, setConflict] = useState<{
    base: Budget;
    local: Budget;
    remote: Budget;
    items: MergeConflict[];
    message: string;
    undoId?: string;
  } | null>(null);
  const [conflictChoices, setConflictChoices] = useState<Record<string, "local" | "remote">>({});
  const conflictRef = useRef(false);
  const modalOpen = useRef(false);
  useEffect(() => {
    modalOpen.current = !!modal;
    if (modal) sync.invalidateReads();
  }, [modal, sync]);
  useEffect(() => {
    if (
      !importDraft &&
      !Object.keys(comparisonImports).length &&
      !conflict &&
      !Object.values(reconciliationDrafts).some((draft) => draft.balance.trim())
    )
      return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [importDraft, comparisonImports, conflict, reconciliationDrafts]);
  const pendingDraftKey = useRef<string | undefined>(undefined);
  const saveLock = useRef(false),
    previousFocus = useRef<HTMLElement | null>(null);
  /** A write still finishing in the background after its sheet closed. */
  const pendingWrite = useRef<Promise<void> | null>(null);
  const [installPrompt, setInstallPrompt] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: string }>;
  } | null>(null);
  const [pendingEditing, setPendingEditing] = useState(false);
  const offlineSynced = useCallback(
    (next: Budget) => {
      setBudget(next);
      setDemo(false);
      setHasBudget(true);
      setLoadError(false);
      markStale(null);
    },
    [setDemo, markStale],
  );
  const offlineSessionError = useCallback(() => {
    setSessionExpired(true);
    setLoadError(true);
  }, []);
  const offline = useOfflineQueue({
    userId: user?.id,
    enabled: !!user?.id && hasBudget && !demo && !sessionExpired,
    online,
    today,
    sync,
    lockRef: saveLock,
    canFlush: !modal && !saving && !conflict && !pendingEditing,
    onSynced: offlineSynced,
    onSessionError: offlineSessionError,
  });
  useEffect(() => {
    if (!user) void deactivateOfflineProfile().catch(() => {});
  }, [user]);
  const busy = saving || offline.working,
    prepareOffline = offline.prepare;
  const load = useCallback(
    async (quiet = false) => {
      if (!user) return;
      /** The budget no longer exists, or the session was refused: the last figures must go. */
      const dropStale = () => {
        if (!staleRef.current) return;
        void forgetBudgetSnapshot().catch(() => {});
        setBudget(demoBudget(todayISO()));
        setDemo(true);
        setHasBudget(false);
      };
      if (conflictRef.current || (quiet && modalOpen.current)) return;
      try {
        const token = offlinePreparationToken(),
          result = await sync.load();
        if (!result) return;
        if (result.budget) {
          setBudget(materialize(result.budget));
          setDemo(false);
          setHasBudget(true);
          void prepareOffline(result.budget, token);
        } else dropStale();
        markStale(null);
        setSessionExpired(false);
        setLoadError(false);
      } catch (e) {
        setLoadError(true);
        if (e instanceof BudgetRequestError && e.status === 401) {
          setSessionExpired(true);
          dropStale();
          markStale(null);
          await deactivateOfflineProfile().catch(() => {});
        }
        if (!quiet) setToast(e instanceof Error ? e.message : "Impossible de charger les données.");
      } finally {
        setLoaded(true);
      }
    },
    [
      user,
      sync,
      setToast,
      setDemo,
      setBudget,
      setHasBudget,
      setSessionExpired,
      setLoadError,
      setLoaded,
      prepareOffline,
      markStale,
    ],
  );
  /** « Ouvrir avec mes derniers chiffres »: shown at once, while the first answer of the server is on its way. */
  const openWithLast = useCallback(async () => {
    if (!user?.id || !opensWithLast()) return;
    const last = await readBudgetSnapshot(user.id).catch(() => undefined);
    const checked = last && budgetSchema.safeParse(last.budget);
    if (!checked?.success || !sync.seed(checked.data, last!.revision)) return;
    setBudget(materialize(checked.data));
    setDemo(false);
    setHasBudget(true);
    markStale(last!.savedAt);
    setLoaded(true);
  }, [user, sync, setDemo, markStale]);
  useEffect(() => {
    const initialLoad = requestAnimationFrame(() => {
      void openWithLast();
      void load();
    });
    const on = () => {
      if (!saveLock.current) void load(true);
    };
    window.addEventListener("online", on);
    const tick = setInterval(() => setToday(todayISO()), 60000);
    if ("serviceWorker" in navigator)
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
    const prompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as unknown as typeof installPrompt);
    };
    window.addEventListener("beforeinstallprompt", prompt);
    return () => {
      cancelAnimationFrame(initialLoad);
      clearInterval(tick);
      window.removeEventListener("online", on);
      window.removeEventListener("beforeinstallprompt", prompt);
    };
  }, [load, openWithLast]);
  // Opening a sheet sets aside the answer on its way: ask again as soon as it closes.
  const sheetWasOpen = useRef(false);
  useEffect(() => {
    const closed = sheetWasOpen.current && !modal;
    sheetWasOpen.current = !!modal;
    if (closed && staleRef.current && online && !saveLock.current) void load(true);
  }, [modal, online, load]);
  useEffect(() => {
    if (demo || modal || !online) return;
    const refresh = () => {
      if (document.visibilityState === "visible" && !saveLock.current) void load(true);
    };
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [demo, modal, online, load]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), undoTransaction ? 12000 : 6500);
    return () => clearTimeout(t);
  }, [toast, toastSequence, undoTransaction, setToast]);
  useEffect(() => {
    if (!modal) {
      if (modalSession.current) {
        const heading = headingAfterClose.current ? document.querySelector<HTMLElement>("#main-content h1") : null;
        if (heading) {
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        } else if (previousFocus.current?.isConnected) previousFocus.current.focus({ preventScroll: true });
        previousFocus.current = null;
      }
      headingAfterClose.current = false;
      modalSession.current = false;
      return;
    }
    if (!modalSession.current) {
      // open() notes the button that was used; by now the page behind may already be inert and have lost it.
      previousFocus.current = opener.element ?? (document.activeElement as HTMLElement);
      opener.element = null;
      modalSession.current = true;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      // This effect also runs when the open dialog updates: never pull the caret back to the first field
      // once someone is already typing in another field of the same dialog.
      const active = document.activeElement;
      if (dialog && active && dialog.contains(active) && active.matches("input,select,textarea")) return;
      // Habits come first on a phone: no keyboard until an amount is needed.
      const habit = dialog?.querySelector<HTMLElement>(".quick-habits button");
      if (habit && matchMedia("(max-width: 760px)").matches && habit.getClientRects().length) {
        if (!dialog?.contains(active)) habit.focus({ preventScroll: true });
        return;
      }
      (
        dialog?.querySelector<HTMLElement>(
          ".capture-amount input,input:not([type=radio]):not([type=checkbox]),select,textarea",
        ) ?? dialog?.querySelector<HTMLElement>("button")
      )?.focus({ preventScroll: true });
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saveLock.current) setModal(null);
      if (e.key === "Tab") {
        const allItems = dialogRef.current?.querySelectorAll<HTMLElement>(
          "button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]",
        );
        const items = Array.from(allItems ?? []).filter(
          (item) => !item.closest("[inert]") && item.getClientRects().length > 0,
        );
        if (!items.length) return;
        const first = items[0],
          last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [modal, setModal, dialogRef]);
  const b = useMemo(() => materialize(budget, today), [budget, today]);
  const o = useMemo(() => overview(b, today), [b, today]);
  const m = (n: number, decimals = true, signed = false) => (hidden ? "•••• €" : money(n, decimals, signed));
  const depthSurface = useRef<HTMLDivElement>(null);
  const previewOpen = modal?.type === "operation-actions" || modal?.type === "account-actions";
  usePreviewDepth(previewOpen, depthSurface);
  const viewMotion = useViewMotion(page, true);
  const sheetGesture = useWalletGesture(dialogRef, () => {
    if (!saving && !conflict) setModal(null);
  });
  const activeNavTap = useRef({ page: "", time: 0 });
  const scrollToTop = () =>
    window.scrollTo({
      top: 0,
      // A page growing from a card starts at the top right away, so it grows from where the card was.
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches || hasExpandOrigin() ? "instant" : "smooth",
    });
  const mobileNavigate = (target: Page, now: number) => {
    if (target !== page) {
      activeNavTap.current = { page: target, time: 0 };
      navigate(target);
      return;
    }
    if (target === "transactions" && activeNavTap.current.page === target && now - activeNavTap.current.time < 900) {
      document.querySelector<HTMLInputElement>('[aria-label="Rechercher une opération"]')?.focus();
    } else scrollToTop();
    activeNavTap.current = { page: target, time: now };
  };
  const operationMotion = useViewMotion<HTMLElement>(`${month}:${typeFilter}:${accountFilter}`);
  const recurrenceMotion = useViewMotion<HTMLUListElement>("rules");
  const navigate = (p: Page, view: SettingsView = "list") => {
    setPage(p);
    setSettingsView(view);
    setQuery("");
    scrollToTop();
  };
  /** The eye: its icon changes with a short blur, and amounts shown again are unveiled from the left. */
  const toggleHidden = (button?: Element | null) => {
    blurSwap(button?.querySelector("svg"));
    setHidden(!hidden);
    if (hidden) unveilAmounts();
  };
  const resetDirection = (value: Modal) => {
    if (value.type === "transaction")
      setMerchantDirection(
        value.item ? (value.item.amount > 0 ? "income" : "expense") : (value.direction ?? "expense"),
      );
    else if (value.type === "rule")
      setMerchantDirection(((value.item ?? value.proposal)?.amount ?? 0) > 0 ? "income" : "expense");
  };
  const open = (value: Modal) => {
    if (offline.working) {
      setToast("La synchronisation des saisies locales est en cours.");
      return;
    }
    if (value.type === "transaction" && !value.item && !value.accountId)
      value = {
        ...value,
        accountId:
          page === "transactions" && b.accounts.some((a) => a.id === accountFilter) ? accountFilter : captureAccount(b),
      };
    if (!modal && document.activeElement instanceof HTMLElement && document.activeElement !== document.body)
      opener.element = document.activeElement;
    setError("");
    resetDirection(value);
    if (value.type === "transaction" || value.type === "rule") {
      const direction = drafts?.get(modalKey(value))?.direction?.[0];
      if (direction) setMerchantDirection(direction);
    }
    setModal(value);
  };
  // Right after a password sign-in, offer Face ID once on a device that has it.
  const faceIdChecked = useRef(false);
  useEffect(() => {
    if (faceIdChecked.current || !loaded || demo || !hasBudget || !user?.id || modal) return;
    faceIdChecked.current = true;
    if (!takePasswordSignIn() || faceIdOffered()) return;
    void (async () => {
      if (!(await platformBiometricsAvailable())) return;
      const keys = await authClient.passkey.listUserPasskeys().catch(() => null);
      if (keys && !keys.error && !keys.data?.length) open({ type: "face-id" });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, demo, hasBudget, user?.id, modal]);
  const captureAction = useEffectEvent((action: "add" | "review" | "income" | "search") => {
    if (!loaded) return;
    if (action === "review") open({ type: "review" });
    else if (action === "search") open({ type: "search" });
    else if (!b.accounts.length) open({ type: "account" });
    else if (action === "income") open({ type: "transaction", direction: "income" });
    else open({ type: "transaction" });
  });
  /** Shortcuts from the app icon (manifest `shortcuts`, Android and desktop): `/?raccourci=…`. */
  const iconShortcut = useEffectEvent((name: string) => {
    if (name === "depense") captureAction("add");
    else if (name === "revenu") captureAction("income");
    else if (name === "operations") navigate("transactions");
    else if (name === "epargne") navigate("goals");
  });
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const search = event.key === "/";
      if (
        (event.key.toLowerCase() !== "n" && !search) ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.isComposing ||
        document.querySelector('[role="dialog"]') ||
        (event.target as HTMLElement)?.closest('input,textarea,select,[contenteditable="true"]')
      )
        return;
      event.preventDefault();
      captureAction(search ? "search" : "add");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  // Only once the budget is there: a sheet opened earlier set aside the first answer, and the demonstration stayed.
  useEffect(() => {
    if (!loaded) return;
    const initial = requestAnimationFrame(() => {
      const params = new URLSearchParams(location.search);
      const shortcut = params.get("raccourci");
      if (params.get("daily-review") === "1") captureAction("review");
      else if (shortcut) iconShortcut(shortcut);
      if (params.has("daily-review") || shortcut !== null) {
        const url = new URL(location.href);
        url.searchParams.delete("daily-review");
        url.searchParams.delete("raccourci");
        history.replaceState(null, "", url.pathname + url.search + url.hash);
      }
    });
    return () => cancelAnimationFrame(initial);
  }, [loaded]);
  function openFavorite(favorite: Favorite, context?: { accountId: string; date: string }) {
    const source = modal?.type === "transaction" ? modal : undefined;
    const preferred = b.accounts.some((a) => a.id === favorite.accountId)
      ? favorite.accountId
      : (context?.accountId ??
        (page === "transactions" && b.accounts.some((a) => a.id === accountFilter) ? accountFilter : undefined));
    open({
      type: "transaction",
      direction: favorite.direction,
      accountId: captureAccount(b, preferred),
      initialDate: context?.date,
      returnReviewDate: context ? source?.returnReviewDate : undefined,
      returnAccountId: context ? source?.returnAccountId : undefined,
      returnToBalance: context ? source?.returnToBalance : undefined,
      initialAmount: favorite.amount,
      favoriteId: favorite.id,
      initialLabel: favorite.label,
      initialCategory: favorite.category,
      initialMerchantId: favorite.merchantId,
      initialCustomIconUrl: favorite.customIconUrl,
    });
  }
  function savedFeedback(next: Budget, before: Budget = b) {
    const occurrence =
      modal?.type === "transaction" && modal.item?.ruleId
        ? next.transactions.find((item) => item.id === modal.item?.id)
        : undefined;
    const kind = confirmationKind(occurrence?.ruleId ? "occurrence" : modal?.type, before, next);
    const receipt = occurrence?.ruleId
      ? occurrenceFeedback(next, occurrence.ruleId, occurrence.date, today)
      : undefined;
    return { kind, receipt };
  }
  async function save(next: Budget, message = "C’est enregistré.", real = false, undoId?: string): Promise<boolean> {
    // A save still finishing in the background (see below) goes first: the next one builds on it.
    if (pendingWrite.current) await pendingWrite.current;
    if (saveLock.current || conflictRef.current || closingRef.current) return false;
    const draftKey = undoId
      ? undefined
      : modal
        ? modalKey(modal)
        : document.activeElement?.closest("form")?.dataset.draftKey;
    pendingDraftKey.current = draftKey;
    const { kind, receipt } = undoId ? { kind: "confirmation" as const, receipt: undefined } : savedFeedback(next);
    const inlineResult = modal?.type === "import";
    const added =
      modal?.type === "transaction" && !modal.item
        ? next.transactions.find((t) => !b.transactions.some((old) => old.id === t.id))
        : undefined;
    const origin = dialogRef.current?.querySelector(".capture-amount")?.getBoundingClientRect();
    const continuity = async () => {
      try {
        if (modal?.type === "transfer") await confirmedTransfer();
        if (
          added &&
          modal?.type === "transaction" &&
          !pendingCapture.current &&
          !modal.returnReviewDate &&
          !modal.returnAccountId
        )
          operationToJournal(added.id, origin);
      } catch {
        /* Visual feedback must never turn a committed write into a retry. */
      }
    };
    const successMessage = kind === "goal" ? message + " Bravo, votre objectif est atteint !" : message;
    if (demo && !real) {
      if (draftKey) drafts?.clear(draftKey);
      setBudget(materialize(next, today));
      if (inlineResult) setToast("");
      else setToast(successMessage + " · Démonstration", true, kind, receipt, added);
      saveLock.current = true;
      setSaving(true);
      try {
        await continuity();
      } finally {
        saveLock.current = false;
        setSaving(false);
      }
      return true;
    }
    if (!online || offline.connectionUnavailable || (loadError && !sessionExpired)) {
      if (!undoId && user?.id && hasBudget && !sessionExpired && modal?.type === "transaction" && !modal.item) {
        const rows = next.transactions.filter(
          (t) => !budget.transactions.some((old) => old.id === t.id) && !t.ruleId && !t.transferId,
        );
        const checked = budgetSchema.safeParse(next);
        if (rows.length !== 1 || !checked.success) {
          setError("Vérifiez cette opération avant de la conserver.");
          return false;
        }
        saveLock.current = true;
        setSaving(true);
        try {
          const transaction = checked.data.transactions.find((t) => t.id === rows[0].id)!;
          await queueOperation({
            id: transaction.id,
            userId: user.id,
            transaction,
            createdAt: new Date().toISOString(),
          });
          if (draftKey) drafts?.clear(draftKey);
          await offline.refresh();
          setToast("Opération conservée sur cet appareil · en attente de synchronisation.");
          return true;
        } catch (cause) {
          setError(
            cause instanceof Error
              ? cause.message
              : "La conservation locale a échoué. Votre saisie reste dans le formulaire.",
          );
          return false;
        } finally {
          saveLock.current = false;
          setSaving(false);
        }
      }
      if (undoId) {
        setToast("Reconnectez-vous pour annuler l’opération.", false, "confirmation", undefined, undoTransaction);
        return false;
      }
      setError("La saisie locale est disponible pour une nouvelle opération. Cette autre action nécessite Internet.");
      return false;
    }
    if (!user) {
      window.location.assign(new URL("/sign-in", window.location.origin).href);
      return false;
    }
    if (loadError) {
      setError("Rechargez d’abord votre budget pour éviter de remplacer vos données.");
      setToast("Rechargez votre budget avant de le modifier.");
      return false;
    }
    saveLock.current = true;
    setSaving(true);
    setError("");
    const saved = materialize(next, today);
    const base = sync.getBaseline() ?? emptyBudget(),
      preparationToken = offlinePreparationToken();
    // Seuil de Doherty: the change shows at once. When the server answers quickly nothing else changes; when it is
    // slow, the sheet closes after ~350 ms and the write finishes in the background (« Synchronisation… » up top).
    // A failure then brings the previous budget back with a message, or the usual recovery panel.
    const shown = budget;
    let slow = false;
    setBudget(saved);
    const write = writeBudget();
    pendingWrite.current = write.then(() => undefined);
    const outcome = await Promise.race([
      write,
      new Promise<"slow">((resolve) => setTimeout(() => resolve("slow"), 350)),
    ]);
    if (outcome !== "slow") return outcome;
    slow = true;
    return true;
    async function writeBudget(): Promise<boolean> {
      try {
        try {
          await sync.save(saved);
        } catch (cause) {
          if (!(cause instanceof BudgetRequestError) || cause.status !== 409) throw cause;
          const latest = await sync.load();
          if (!latest?.budget) throw cause;
          const merged = mergeBudgets(materialize(base, today), saved, materialize(latest.budget, today));
          {
            conflictRef.current = true;
            setConflictChoices({});
            setConflict({
              base: materialize(base, today),
              local: saved,
              remote: materialize(latest.budget, today),
              items: merged.conflicts,
              message,
              undoId,
            });
            setError(
              merged.conflicts.length
                ? "Des modifications concernent les mêmes éléments. Choisissez la version à conserver."
                : "",
            );
            return false;
          }
        }
        if (draftKey) drafts?.clear(draftKey);
        void prepareOffline(saved, preparationToken);
        markStale(null);
        setBudget(saved);
        setDemo(false);
        setHasBudget(true);
        if (inlineResult) setToast("");
        else setToast(successMessage, true, kind, receipt, added);
        // The sheet is already closed when the server was slow: no flight from it to the list.
        if (!slow) await continuity();
        return true;
      } catch (e) {
        if (!(e instanceof BudgetRequestError) || e.status >= 500) {
          if (!undoId && user?.id && modal?.type === "transaction" && !modal.item) {
            const entry = pendingCaptureIntent(base, saved, user.id);
            if (entry) {
              try {
                await queueOperation(entry);
                if (draftKey) drafts?.clear(draftKey);
                await offline.refresh();
                setToast("Connexion interrompue : opération conservée sur cet appareil, en attente de confirmation.");
                return true;
              } catch {
                /* Keep the existing in-memory conflict recovery if local storage fails. */
              }
            }
          }
          // A lost response can follow a committed write. Retain the exact IDs for a safe retry.
          const before = materialize(base, today);
          conflictRef.current = true;
          setConflictChoices({});
          setConflict({ base: before, local: saved, remote: before, items: [], message, undoId });
          setError(
            "La sauvegarde n’a pas pu être confirmée. Votre saisie est conservée ; réessayez ici pour éviter un doublon.",
          );
          return false;
        }
        if (e.status === 401 || e.status === 409) {
          setLoadError(true);
          if (e.status === 401) {
            setSessionExpired(true);
            await deactivateOfflineProfile().catch(() => {});
          }
        }
        const detail = e.message;
        setBudget(shown);
        setError(detail);
        setToast(detail);
        return false;
      } finally {
        saveLock.current = false;
        pendingWrite.current = null;
        setSaving(false);
      }
    }
  }
  async function undoLastOperation() {
    if (!undoTransaction || saveLock.current || conflictRef.current || closingRef.current) return;
    if (!demo && (!online || offline.connectionUnavailable || loadError)) {
      setToast("Reconnectez-vous pour annuler l’opération.", false, "confirmation", undefined, undoTransaction);
      return;
    }
    const current = b.transactions.find((item) => item.id === undoTransaction.id);
    if (!sameBudgetValue(current, undoTransaction)) {
      setToast("L’opération a changé. Ouvrez-la dans le journal pour la vérifier.");
      return;
    }
    await save(
      { ...b, transactions: b.transactions.filter((item) => item.id !== undoTransaction.id) },
      "Opération annulée.",
      false,
      undoTransaction.id,
    );
  }
  async function resolveConflict() {
    if (!conflict || saveLock.current || closingRef.current) return;
    const result = mergeBudgets(conflict.base, conflict.local, conflict.remote, conflictChoices);
    if (result.conflicts.length) return;
    const validated = budgetSchema.safeParse(result.budget);
    if (!validated.success) {
      setError(
        "Ces choix ne sont pas compatibles : " +
          validated.error.issues[0].message +
          ". Ajustez les versions à conserver.",
      );
      return;
    }
    saveLock.current = true;
    setSaving(true);
    setError("");
    try {
      const token = offlinePreparationToken();
      await sync.save(materialize(validated.data, today));
      void prepareOffline(materialize(validated.data, today), token);
      setBudget(materialize(validated.data, today));
      setDemo(false);
      setHasBudget(true);
      if (conflict.undoId) {
        const retained = validated.data.transactions.some((item) => item.id === conflict.undoId);
        setToast(retained ? "L’opération a été conservée." : conflict.message, !retained);
      } else {
        const feedback = savedFeedback(validated.data, conflict.remote);
        setToast(conflict.message, true, feedback.kind, feedback.receipt);
      }
      setLoadError(false);
      markStale(null);
      if (pendingDraftKey.current) drafts?.clear(pendingDraftKey.current);
      pendingDraftKey.current = undefined;
      conflictRef.current = false;
      setConflict(null);
      setTransactionEpoch((previous) => previous + 1);
      if (conflict.undoId) return;
      if (modal?.type === "import") {
        retainActiveImportDraft(null);
        if (importReturn) {
          open(importReturn);
          return;
        }
      }
      if (modal?.type === "reconcile")
        setReconciliationDrafts((previous) => {
          const next = { ...previous };
          delete next[modal.accountId];
          return next;
        });
      if (pendingCapture.current) {
        const capture = pendingCapture.current;
        pendingCapture.current = null;
        open(capture);
      } else if (modal?.type === "transaction" && modal.returnReviewDate)
        open({ type: "review", date: modal.returnReviewDate });
      else if (
        (modal?.type === "transaction" || modal?.type === "account" || modal?.type === "match-transfers") &&
        modal.returnAccountId
      )
        open({
          type: modal.type === "transaction" && modal.returnToBalance ? "balance" : "reconcile",
          accountId: modal.returnAccountId,
        });
      else if (modal?.type === "confirm" && modal.onDone) modal.onDone();
      else setModal(null);
    } catch (cause) {
      if (cause instanceof BudgetRequestError && cause.status === 409) {
        try {
          const latest = await sync.load();
          if (latest?.budget) {
            const next = mergeBudgets(conflict.remote, validated.data, latest.budget);
            setConflict({
              base: conflict.remote,
              local: validated.data,
              remote: latest.budget,
              items: next.conflicts,
              message: conflict.message,
              undoId: conflict.undoId,
            });
            setConflictChoices({});
          }
        } catch {
          setError("Impossible de relire le budget. Vos choix sont conservés. Réessayez.");
        }
      } else setError(cause instanceof Error ? cause.message : "Impossible d’enregistrer. Vos choix sont conservés.");
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }
  useEffect(() => {
    if (conflict) requestAnimationFrame(() => document.querySelector<HTMLElement>(".conflict-panel h3")?.focus());
  }, [conflict]);
  const conflictPanel = conflict && (
    <section className="card conflict-panel" aria-label="Résoudre les modifications concurrentes">
      <h3 tabIndex={-1}>Deux versions à rapprocher</h3>
      <p>
        Votre saisie est conservée. Les changements sur des éléments différents sont réunis ; choisissez pour chaque
        élément modifié des deux côtés.
      </p>
      {conflict.items.map((item) => (
        <fieldset key={item.key}>
          <legend>{item.label}</legend>
          {(["remote", "local"] as const).map((side) => (
            <label className="field" key={side}>
              <span>
                <input
                  type="radio"
                  name={`conflict-${item.key}`}
                  disabled={busy}
                  checked={conflictChoices[item.key] === side}
                  onChange={() => setConflictChoices({ ...conflictChoices, [item.key]: side })}
                />
                {side === "local" ? "Ma modification" : "Version de l’autre appareil"}
              </span>
              <ConflictValue value={item[side]} budget={side === "local" ? conflict.local : conflict.remote} />
            </label>
          ))}
        </fieldset>
      ))}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className="primary"
        disabled={saving || conflict.items.some((x) => !conflictChoices[x.key])}
        onClick={() => void resolveConflict()}
      >
        Enregistrer les versions choisies
      </button>
    </section>
  );
  const editItem = <T extends { id: string }>(list: T[], item: T) =>
    list.some((r) => r.id === item.id) ? list.map((r) => (r.id === item.id ? item : r)) : [...list, item];
  function remove(kind: "account" | "transaction" | "rule" | "goal", id: string) {
    if (
      kind === "account" &&
      (b.transactions.some((t) => t.accountId === id) ||
        b.rules.some((t) => t.accountId === id || t.toAccountId === id))
    ) {
      setToast("Ce compte contient des opérations ou des récurrences. Supprimez-les d’abord.");
      return;
    }
    const returnAccountId = modal?.type === "transaction" ? modal.returnAccountId : undefined;
    open({
      type: "confirm",
      onDone: returnAccountId
        ? () =>
            open({
              type: modal?.type === "transaction" && modal.returnToBalance ? "balance" : "reconcile",
              accountId: returnAccountId,
            })
        : undefined,
      title:
        kind === "transaction"
          ? "Supprimer cette opération ?"
          : kind === "rule"
            ? `Supprimer « ${b.rules.find((r) => r.id === id)?.label ?? "cette récurrence"} » ?`
            : kind === "goal"
              ? `Supprimer « ${b.goals.find((g) => g.id === id)?.name ?? "cet objectif"} » ?`
              : "Supprimer ce compte ?",
      message:
        kind === "rule"
          ? "Les opérations déjà enregistrées seront conservées. Les prochaines échéances seront supprimées."
          : kind === "goal"
            ? "Les virements déjà enregistrés seront conservés. L’objectif et sa réserve seront supprimés."
            : "Cette action est définitive. Les soldes et les prévisions seront recalculés.",
      action: async () => {
        const next = structuredClone(b);
        if (kind === "account") {
          next.accounts = next.accounts.filter((a) => a.id !== id);
          // Its envelopes become goals followed apart again.
          next.goals = next.goals.map((g) => (g.accountId === id ? { ...g, accountId: undefined } : g));
          for (const g of next.goals) if (!g.accountId) delete g.accountId;
          next.goals = next.goals.map((g) => (g.target > 0 ? g : { ...g, target: Math.max(g.saved, 100) }));
        }
        if (kind === "rule") next.rules = next.rules.filter((a) => a.id !== id);
        if (kind === "goal") next.goals = next.goals.filter((a) => a.id !== id);
        if (kind === "transaction") {
          const t = next.transactions.find((a) => a.id === id);
          const removed = next.transactions.filter(
            (a) => a.id === id || (t?.transferId && a.transferId === t.transferId),
          );
          next.transactions = next.transactions.filter((a) => !removed.includes(a));
          for (const item of removed) {
            if (item.ruleId) {
              const r = next.rules.find((r) => r.id === item.ruleId);
              if (r && !r.excludedDates.includes(item.date)) r.excludedDates.push(item.date);
            }
            if (item.goalId && item.amount > 0) {
              const g = next.goals.find((g) => g.id === item.goalId);
              if (g) g.saved = Math.max(0, g.saved - item.amount);
            }
          }
        }
        return save(next, "Suppression enregistrée.");
      },
    });
  }
  const filterValues: OperationFilterValues = {
    type: typeFilter,
    account: accountFilter,
    month,
    categories: categoryFilter,
    ...amountFilter,
  };
  const updateFilters = (value: OperationFilterValues) => {
    setTypeFilter(value.type);
    setAccountFilter(value.account);
    setMonth(value.month);
    setCategoryFilter(value.categories);
    setAmountFilter({ min: value.min, max: value.max });
  };
  function exportCSV() {
    const rows = [
      ["Date", "Libellé", "Montant", "Catégorie", "Compte", "Note"],
      ...b.transactions.map((t) => [
        t.date,
        csvCell(t.label),
        (t.amount / 100).toFixed(2).replace(".", ","),
        csvCell(t.category),
        csvCell(b.accounts.find((a) => a.id === t.accountId)?.name ?? ""),
        csvCell(t.note),
      ]),
    ];
    downloadFile(
      "\uFEFF" + rows.map((r) => r.join(";")).join("\r\n"),
      `pecule-operations-${today}.csv`,
      "text/csv;charset=utf-8",
    );
  }
  const livret = b.accounts.find((a) => a.type === "savings");
  const transferSource =
    modal?.type === "transfer" && b.accounts.some((a) => a.id === modal.accountId)
      ? modal.accountId
      : (b.accounts.find((a) => a.type !== "savings")?.id ?? b.accounts[0]?.id);
  const transferTarget =
    b.accounts.find((a) => a.type === "savings" && a.id !== transferSource)?.id ??
    b.accounts.find((a) => a.id !== transferSource)?.id;
  const modalTitle = modal ? windowTitle(modal, b.accounts, b.rules, b.goals) : "";
  const actionGoal = modal?.type === "goal-actions" ? b.goals.find((g) => g.id === modal.goalId) : undefined;
  const actionRule = modal?.type === "rule-actions" ? b.rules.find((r) => r.id === modal.ruleId) : undefined;
  const batches = modal?.type === "imports" ? importBatches(b, today) : [];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!modal) return;
    setError("");
    const f = new FormData(e.currentTarget),
      v = (key: string) => String(f.get(key) ?? "").trim(),
      amount = (key: string) => parseAmount(v(key));
    const next = structuredClone(b);
    let success = false;
    if (modal.type === "start") {
      const nextBudget = emptyBudget(v("name"));
      const initial = amount("balance");
      if (initial === null) {
        setError("Indiquez un solde valide.");
        return;
      }
      nextBudget.accounts = [
        {
          id: uid(),
          name: v("accountName"),
          bank: "",
          type: "current",
          openingBalance: initial,
          openingDate: today,
          color: colors[0],
        },
      ];
      success = await save(nextBudget, "Votre budget est prêt. Bienvenue dans Pécule !", true);
      if (success) {
        setMonth(today.slice(0, 7));
        setPage("overview");
      }
    }
    if (modal.type === "account") {
      const balance = amount("balance");
      if (balance === null) {
        setError("Indiquez un solde valide.");
        return;
      }
      const item: Account = {
        ...modal.item,
        id: modal.item?.id ?? uid(),
        name: v("name"),
        bank: v("bank"),
        type: v("type") as Account["type"],
        openingBalance: balance,
        openingDate: v("date"),
        color: v("color"),
      };
      next.accounts = editItem(next.accounts, item);
      success = await save(next);
    }
    if (modal.type === "transaction") {
      let repeatMessage: string | undefined;
      const n = amount("amount");
      if (n === null || n <= 0) {
        setError("Le montant doit être supérieur à zéro.");
        return;
      }
      const old = modal.item;
      const item: Transaction = {
        ...old,
        id: old?.id ?? uid(),
        label: v("label"),
        amount: n * (v("direction") === "expense" ? -1 : 1),
        date: v("date"),
        accountId: v("account"),
        category: v("category"),
        note: v("note"),
        ...(v("merchantId") ? { merchantId: v("merchantId") } : {}),
        ...(v("customIconUrl") ? { customIconUrl: v("customIconUrl") } : {}),
        ...(old?.ruleId ? { ruleId: old.ruleId } : {}),
      };
      if (old?.ruleId && old.date !== item.date) {
        const r = next.rules.find((r) => r.id === old.ruleId);
        if (r && !r.excludedDates.includes(old.date)) r.excludedDates.push(old.date);
      }
      const acc = next.accounts.find((a) => a.id === item.accountId);
      if (acc && item.balanceIncluded && item.date > acc.openingDate) {
        setError("Une opération historique doit rester comprise dans la date du solde de référence.");
        return;
      }
      if (acc && !item.balanceIncluded && item.date < acc.openingDate) {
        setError("Cette date précède le solde de référence du compte. Modifiez d’abord sa date de référence.");
        return;
      }
      if (!v("customIconUrl")) delete item.customIconUrl;
      if (!v("merchantId")) delete item.merchantId;
      try {
        keepBankLabel(item, v("bankLabel"), !!f.get("rememberName"), next);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Impossible de mémoriser ce nom.");
        return;
      }
      // « Répéter » on a new operation: it also starts a recurrence from its next payment.
      const repeat = !modal.item ? repeatFromForm(f) : null;
      const repeatRule = repeat ? recurrenceFromNewOperation(item, repeat, next, today, uid()) : null;
      if (repeat && !repeatRule) {
        setError("Cette opération ne peut pas être répétée à cette date.");
        return;
      }
      if (repeatRule) {
        next.rules = [...next.rules, repeatRule];
        item.ruleId = repeatRule.id;
        repeatMessage = `Opération enregistrée. Elle revient ${rhythmLabel(repeatRule).toLowerCase()}, prochaine le ${whenNext(repeatRule.startDate, today)}.`;
      }
      next.transactions = editItem(next.transactions, item);
      next.settings.capture = { ...next.settings.capture, lastAccountId: item.accountId };
      if (f.get("saveFavorite")) {
        const favorites = next.settings.capture.favorites ?? [];
        if (favorites.length >= 20) {
          setError("La limite de vingt favoris est atteinte. Gérez vos favoris avant d’en ajouter un.");
          return;
        }
        next.settings.capture.favorites = [...favorites, favoriteFromTransaction(item, uid())];
      }
      if (f.get("rememberCategory")) {
        try {
          next.settings.categoryRules = rememberCategory(
            next.settings.categoryRules,
            item.label,
            item.merchantId,
            item.amount > 0,
            item.category,
          );
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "Impossible de mémoriser cette catégorie.");
          return;
        }
      }
      pendingCapture.current =
        !modal.item &&
        (e.nativeEvent as SubmitEvent).submitter instanceof HTMLButtonElement &&
        ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement).value === "continue"
          ? {
              type: "transaction",
              accountId: item.accountId,
              initialDate: item.date,
              direction: item.amount > 0 ? "income" : "expense",
              sequence: (modal.sequence ?? 0) + 1,
              returnReviewDate: modal.returnReviewDate,
              returnAccountId: modal.returnAccountId,
              returnToBalance: modal.returnToBalance,
            }
          : null;
      success = await save(next, repeatMessage);
      if (success && !old) {
        const at = Date.now();
        setFreshSave({ id: item.id, amount: item.amount, at });
        setTimeout(() => setFreshSave((current) => (current?.at === at ? null : current)), 6000);
      }
    }
    if (modal.type === "rule") {
      const n = amount("amount");
      if (n === null || n <= 0) {
        setError("Indiquez un montant supérieur à zéro.");
        const control = e.currentTarget.querySelector<HTMLInputElement>('input[name="amount"]');
        if (control) revealFormControl(control);
        return;
      }
      if (v("end") && v("end") < v("date")) {
        setError("La date de fin doit suivre la date de début.");
        const control = e.currentTarget.querySelector<HTMLInputElement>('input[name="end"]');
        if (control) revealFormControl(control);
        return;
      }
      const toAccountId = v("toAccount");
      if (toAccountId && toAccountId === v("account")) {
        setError("Choisissez deux comptes différents pour ce virement.");
        return;
      }
      const rhythm = repeatFromForm(f) ?? { frequency: "monthly" as const };
      const item: Rule = {
        id: modal.item?.id ?? uid(),
        label: v("label"),
        // A transfer always leaves the first account.
        amount: n * (toAccountId || v("direction") === "expense" ? -1 : 1),
        accountId: v("account"),
        ...(toAccountId ? { toAccountId } : {}),
        category: v("category"),
        startDate: v("date"),
        endDate: v("end"),
        frequency: rhythm.frequency,
        ...(intervalOf(rhythm) > 1 ? { interval: intervalOf(rhythm) } : {}),
        timing: v("timing") as Rule["timing"],
        day: Number(v("day")),
        active: modal.item?.active ?? true,
        holidays: v("holidays") as Rule["holidays"],
        excludedDates: modal.item?.excludedDates ?? [],
        ...(modal.item?.priceHistory ? { priceHistory: modal.item.priceHistory } : {}),
        ...(v("merchantId") ? { merchantId: v("merchantId") } : {}),
        ...(v("customIconUrl") ? { customIconUrl: v("customIconUrl") } : {}),
      };
      try {
        keepBankLabel(item, v("bankLabel"), !!f.get("rememberName"), next);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Impossible de mémoriser ce nom.");
        return;
      }
      if (modal.sourceTransactionId) {
        try {
          const converted = convertTransactionToRecurring(next, modal.sourceTransactionId, item, today);
          next.rules = converted.rules;
          next.transactions = converted.transactions;
        } catch (error) {
          setError(error instanceof Error ? error.message : "Impossible de créer cette récurrence.");
          return;
        }
      } else
        next.rules = editItem(
          next.rules,
          // A new amount for an existing recurrence is kept in its history (« Hausses de l’année »).
          modal.item ? withPrice({ ...item, amount: modal.item.amount }, item.amount, today) : item,
        );
      success = await save(
        next,
        modal.sourceTransactionId ? "Récurrence créée. L’opération d’origine est conservée." : undefined,
      );
    }
    if (modal.type === "goal") {
      const goalAccount = v("goalAccount");
      const target = v("target") || !goalAccount ? amount("target") : 0,
        saved = amount("saved"),
        monthly = amount("monthly");
      if (
        target === null ||
        target < 0 ||
        (target === 0 && !goalAccount) ||
        saved === null ||
        saved < 0 ||
        monthly === null ||
        monthly < 0
      ) {
        setError("Vérifiez les montants de votre objectif.");
        return;
      }
      next.goals = editItem(next.goals, {
        ...(goalAccount ? { accountId: goalAccount } : {}),
        id: modal.item?.id ?? uid(),
        name: v("name"),
        target,
        saved,
        monthly,
        color: v("color"),
        icon: v("icon"),
        deadline: v("deadline"),
      });
      success = await save(next);
    }
    if (modal.type === "transfer" || modal.type === "contribution") {
      const n = amount("amount");
      if (n === null || n <= 0) {
        setError("Indiquez un montant supérieur à zéro.");
        return;
      }
      const goal = modal.type === "contribution" ? modal.goal : modal.goal;
      const from = v("from"),
        to = v("to");
      if (from === to || !from || !to) {
        setError("Choisissez deux comptes différents.");
        return;
      }
      const fromAcc = b.accounts.find((a) => a.id === from),
        toAcc = b.accounts.find((a) => a.id === to);
      if (goal && toAcc?.type !== "savings") {
        setError("Choisissez un compte d’épargne comme destination.");
        return;
      }
      if (goal && fromAcc?.type === "savings") {
        setError("Choisissez un compte courant comme source pour réserver votre épargne.");
        return;
      }
      const date = v("date");
      if (goal && date > today) {
        setError("Un versement vers un objectif doit être daté d’aujourd’hui ou d’avant.");
        return;
      }
      if ([fromAcc, toAcc].some((a) => a && date < a.openingDate)) {
        setError("La date doit suivre les soldes de référence des deux comptes.");
        return;
      }
      const transferId = uid();
      next.transactions.push(
        {
          id: uid(),
          label: goal ? `Épargne · ${goal.name}` : "Virement entre comptes",
          amount: -n,
          date,
          accountId: from,
          category: "Virement",
          note: v("note"),
          transferId,
        },
        {
          id: uid(),
          label: goal ? `Épargne · ${goal.name}` : "Virement entre comptes",
          amount: n,
          date,
          accountId: to,
          category: "Virement",
          note: v("note"),
          transferId,
          ...(goal ? { goalId: goal.id } : {}),
        },
      );
      if (goal) next.goals = next.goals.map((g) => (g.id === goal.id ? { ...g, saved: g.saved + n } : g));
      success = await save(next, "Virement enregistré dans Pécule.");
    }
    if (success) {
      drafts?.clear(modalKey(modal));
      if (modal.type === "rule" && modal.sourceTransactionId) {
        open({ type: "transaction", item: next.transactions.find((t) => t.id === modal.sourceTransactionId) });
        return;
      }
      if (modal.type === "transaction" && pendingCapture.current) {
        const capture = pendingCapture.current;
        pendingCapture.current = null;
        open(capture);
        requestAnimationFrame(() =>
          dialogRef.current?.querySelector<HTMLInputElement>('input[name="amount"]')?.focus(),
        );
        return;
      }
      if (modal.type === "transaction" && modal.returnReviewDate) {
        open({ type: "review", date: modal.returnReviewDate });
        return;
      }
      if ((modal.type === "transaction" || modal.type === "account") && modal.returnAccountId)
        open({
          type: modal.type === "transaction" && modal.returnToBalance ? "balance" : "reconcile",
          accountId: modal.returnAccountId,
        });
      else if (modal.type === "transaction" && !modal.item && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // The check stays on the button for a beat before the sheet goes, so the save is seen, not guessed.
        setSavedFlash(true);
        setTimeout(() => {
          setSavedFlash(false);
          setModal(null);
        }, 520);
      } else setModal(null);
    }
  }
  if (!loaded) return <LaunchScreen />;
  // Shown in Opérations, and on the home of who put it back there.
  const capture = (
    <CaptureRoutine
      budget={b}
      today={today}
      hidden={hidden}
      saving={busy}
      onAdd={() => (b.accounts.length ? open({ type: "transaction" }) : open({ type: "account" }))}
      onFavorite={openFavorite}
      onFavorites={() => open({ type: "favorites" })}
      onReview={() => open({ type: "review" })}
      onCatchup={() => open({ type: "review", date: catchupDate(b, today) })}
      onReminders={() => navigate("settings", "reminder")}
    />
  );
  const updatePrice = (change: PriceChange) =>
    void save(
      acceptPriceChange(b, change, today),
      `${change.rule.label} passe à ${money(-change.to)} pour les prochaines dates.`,
    );
  const dismissPrice = (change: PriceChange) =>
    void save(dismissCheck(b, change.key), "C’est noté, cette carte ne reviendra pas.");
  const capturing = modal?.type === "transaction" && !modal.item;
  const notice = toast ? (
    <BudgetNotice
      key={toastSequence}
      message={toast}
      success={toastSuccess}
      variant={toastKind}
      receipt={toastReceipt}
      onUndo={undoTransaction && (!modal || capturing) ? () => void undoLastOperation() : undefined}
      undoDisabled={busy}
      onClose={() => setToast("")}
    />
  ) : null;
  return (
    <GestureActions.Provider
      value={{
        operation: (transactionId) => open({ type: "operation-actions", transactionId }),
        account: (accountId) => open({ type: "account-actions", accountId }),
      }}
    >
      <div
        className={`app-shell page-${page}`}
        data-offline-ready={offline.prepared}
        data-private={hidden}
        data-depth-preview={previewOpen || undefined}
      >
        <LaunchTransition fromBoot={launchFromBoot} />
        <AppLock userId={!demo && user?.id ? user.id : null} />
        <PrivacyShade />
        <aside aria-label="Navigation et espace personnel" className="sidebar" inert={!!modal}>
          <Link
            className="brand"
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate("overview");
            }}
            aria-label="Pécule, accueil"
          >
            <Image unoptimized width={32} height={32} src="/favicon.svg" alt="" />
            <span>
              pecule<span className="brand-dot">.</span>
            </span>
          </Link>
          <div className="workspace-label">
            MON ESPACE PERSONNEL <LockKeyhole size={11} />
          </div>
          <nav aria-label="Navigation principale">
            <NavigationIndicator active={page} />
            {nav.map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                onClick={() => navigate(id)}
                className={`nav-item ${page === id ? "active" : ""}`}
                aria-current={page === id ? "page" : undefined}
                title={label}
              >
                <Icon size={19} strokeWidth={1.7} />
                <span>{label}</span>
                {id === "goals" && b.goals.length > 0 && <span className="nav-count">{b.goals.length}</span>}
              </button>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <button
              type="button"
              className={`nav-item ${page === "settings" ? "active" : ""}`}
              onClick={() => navigate("settings")}
              title="Réglages"
            >
              <Settings2 size={19} />
              <span>Réglages</span>
            </button>
            <div className="profile">
              <span className="avatar">{(b.name || user?.name || "M").charAt(0).toUpperCase()}</span>
              <span>
                <strong>{demo ? "Mon espace démo" : b.name || "Mon espace"}</strong>
                <small>
                  <span className={`status-dot ${!online ? "offline" : ""}`} />
                  {demo ? "Pour découvrir Pécule" : !online ? "Hors connexion" : "Espace personnel"}
                </small>
              </span>
              <LockKeyhole size={14} />
            </div>
          </div>
        </aside>
        <div className="main-wrap" ref={depthSurface} inert={!!modal}>
          <header className="topbar">
            <div className="breadcrumb">
              <span>Mon espace</span>
              <ChevronRight size={12} />
              <strong>{nav.find((n) => n.id === page)?.label ?? "Réglages"}</strong>
            </div>
            <Link
              href="/"
              className="mobile-brand"
              onClick={(e) => {
                e.preventDefault();
                navigate("overview");
              }}
            >
              pecule<span>.</span>
            </Link>
            <div className="topbar-actions">
              <span
                className={`sync-state ${!online || loadError ? "warning" : ""}`}
                role="status"
                data-quiet={online && !busy && !loadError && !offline.entries.length && loaded}
              >
                {busy ? (
                  <LoaderCircle size={13} className="spin" />
                ) : !online ? (
                  <CloudOff size={14} />
                ) : (
                  <Cloud size={14} />
                )}
                <span>
                  {!online
                    ? "Hors connexion"
                    : busy
                      ? "Synchronisation…"
                      : loadError
                        ? "Connexion à vérifier"
                        : offline.entries.length
                          ? `${offline.entries.length} en attente`
                          : !loaded
                            ? "Chargement…"
                            : demo
                              ? "Démonstration"
                              : "Synchronisé"}
                </span>
              </span>
              <button
                className="icon-button global-search-trigger"
                type="button"
                title="Rechercher (touche /)"
                aria-label="Rechercher dans Pécule"
                aria-keyshortcuts="/"
                disabled={!loaded}
                onClick={() => open({ type: "search" })}
              >
                <Search size={19} />
              </button>
              <button
                className="icon-button"
                type="button"
                title={hidden ? "Afficher les montants" : "Masquer les montants"}
                aria-label={hidden ? "Afficher les montants" : "Masquer les montants"}
                aria-pressed={hidden}
                onClick={(e) => toggleHidden(e.currentTarget)}
              >
                <PrivacyShutter hidden={hidden} />
              </button>
              <button
                type="button"
                className="mobile-settings icon-button"
                aria-label="Réglages"
                onClick={() => navigate("settings")}
              >
                <Settings2 size={19} />
              </button>
            </div>
          </header>
          {!modal && conflictPanel}
          <main ref={viewMotion} id="main-content" inert={!!conflict}>
            {demo && (
              <div className="demo-banner">
                <span>
                  <Sparkles size={14} />
                  <span>
                    Un aperçu de votre futur budget.<strong> Les données sont fictives.</strong>
                  </span>
                </span>
                <button
                  type="button"
                  disabled={!loaded}
                  onClick={() => (hasBudget ? void load() : open({ type: "start" }))}
                >
                  {hasBudget ? "Retrouver mon budget" : "Créer mon budget"}
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
            {loadError && (
              <div className="error-banner">
                <CircleAlert size={17} />
                <span>
                  {sessionExpired
                    ? "Votre session a expiré. Reconnectez-vous pour retrouver votre budget."
                    : "Connexion à vérifier. Une nouvelle opération peut être conservée localement ; les autres modifications attendront une relecture du budget."}
                </span>
                {sessionExpired ? (
                  <a href="/sign-in">Me reconnecter</a>
                ) : (
                  <button type="button" onClick={() => void load()}>
                    Réessayer
                  </button>
                )}
              </div>
            )}
            {!online && (
              <div className="error-banner">
                <CloudOff size={17} />
                <span>
                  Vous êtes hors connexion. Une nouvelle opération peut être conservée sur cet appareil ; les autres
                  modifications nécessitent Internet.
                </span>
              </div>
            )}
            {(page === "plan" || page === "recurring") && (
              <nav className="budget-switch" aria-label="Budget">
                {(
                  [
                    ["plan", "Équilibre"],
                    ["recurring", "Récurrences"],
                  ] as [Page, string][]
                ).map(([id, label]) => (
                  <button
                    type="button"
                    key={id}
                    aria-current={page === id ? "page" : undefined}
                    onClick={() => navigate(id)}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            )}
            {page !== "overview" && (page !== "settings" || settingsView === "list") && (
              <div className="page-heading">
                <div>
                  <p className="page-date">{longDate(today)}</p>
                  <h1>{pageTitles[page]}</h1>
                </div>
                {page !== "settings" && page !== "plan" && (
                  <button
                    type="button"
                    className="primary"
                    onClick={() =>
                      open({
                        type:
                          page === "accounts"
                            ? "account"
                            : page === "goals"
                              ? "goal"
                              : page === "recurring"
                                ? "rule"
                                : "transaction",
                        ...(page === "goals" && livret ? { accountId: livret.id } : {}),
                      } as Modal)
                    }
                  >
                    <Plus size={16} />
                    {page === "accounts"
                      ? "Ajouter un compte"
                      : page === "goals"
                        ? livret
                          ? "Nouvelle enveloppe"
                          : "Créer un objectif"
                        : page === "recurring"
                          ? "Ajouter une récurrence"
                          : "Nouvelle opération"}
                  </button>
                )}
              </div>
            )}
            <PendingOperations
              onEditingChange={setPendingEditing}
              onInspect={(item) => open({ type: "transaction", item })}
              entries={offline.entries}
              errors={offline.errors}
              error={offline.error}
              budget={b}
              hidden={hidden}
              working={offline.working}
              onRetry={() => void offline.flush()}
              onChanged={() => void offline.refresh()}
              onRemove={(entry) =>
                open({
                  type: "confirm",
                  title: "Retirer cette saisie locale ?",
                  message:
                    "Cette opération en attente sera retirée de cet appareil. Aucune opération du serveur ne sera supprimée.",
                  action: async () => {
                    if (!(await removePendingOperations(entry.userId, [entry.id], [entry])))
                      throw new Error("Cette saisie a changé dans un autre onglet. Relisez-la avant de la retirer.");
                    await offline.refresh();
                    return true;
                  },
                })
              }
            />
            {page === "overview" && (
              <ClarteDashboard
                freshSave={freshSave}
                onSearch={() => open({ type: "search" })}
                onPaydaySavings={(plan, owed) => {
                  let next = b;
                  if (owed) next = recordBridgeRepay(next, owed, owed.to, today, uid);
                  if (plan) next = recordPaydaySavings(next, plan, today, uid);
                  void save(
                    next,
                    `${money((plan?.total ?? 0) + (owed?.amount ?? 0))} mis de côté${owed ? `, dont ${money(owed.amount)} remis sur le ${owed.source.name}` : " pour vos objectifs"}.`,
                  );
                }}
                onBridge={() => open({ type: "savings-bridge" })}
                onPurchase={() => open({ type: "purchase" })}
                onCatchUp={() => open({ type: "catch-up" })}
                onPoint={(month) => open({ type: "month-point", month, step: 1 })}
                onPriceUpdate={updatePrice}
                onPriceDismiss={dismissPrice}
                onPostpone={(item, date) =>
                  void save(
                    postponeExpense(b, item, date),
                    `${item.label} prévu le ${parseDate(date).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.`,
                  )
                }
                pending={offline.entries.length}
                budget={b}
                today={today}
                hidden={hidden}
                demo={demo}
                online={online}
                saving={busy}
                loadError={loadError}
                staleSince={demo ? null : staleSince}
                onWalletAccount={(a) => open({ type: "wallet-account", accountId: a.id })}
                onAccountForecast={(a) => open({ type: "account-forecast", accountId: a.id })}
                onTransfer={() => open({ type: "transfer" })}
                onImport={() => open({ type: "import" })}
                onToggleHidden={(button) => toggleHidden(button)}
                onSettings={() => navigate("settings")}
                onAdd={() => (b.accounts.length ? open({ type: "transaction" }) : open({ type: "account" }))}
                onCalculate={() => open({ type: "calculation" })}
                onAccounts={() => navigate("accounts")}
                onAccount={(a) => {
                  setAccountFilter(a.id);
                  setTypeFilter("all");
                  setMonth(today.slice(0, 7));
                  navigate("transactions");
                }}
                onAdjustAccount={(a) => open({ type: "balance", accountId: a.id })}
                onTransaction={(t) => open({ type: "transaction", item: t })}
                onUpcoming={(t) => {
                  const rule = b.rules.find((r) => r.id === t.ruleId);
                  open(rule ? { type: "rule", item: rule } : { type: "transaction", item: t });
                }}
                onTransactions={() => {
                  setMonth(today.slice(0, 7));
                  navigate("transactions");
                }}
                onRecurring={() => navigate("recurring")}
                onGoals={() => navigate("goals")}
                onPlan={() => navigate("plan")}
                onAddAccount={() => open({ type: "account" })}
                capture={capture}
                chart={<ForecastOutlook budget={b} today={today} hidden={hidden} />}
                onEditHome={() => open({ type: "home-layout" })}
                checks={
                  <BudgetChecks
                    budget={b}
                    today={today}
                    busy={busy}
                    m={m}
                    save={save}
                    limit={2}
                    onStatement={() => open({ type: "not-on-statement" })}
                  />
                }
              />
            )}
            {page === "plan" && (
              <SpendingPlan
                budget={b}
                today={today}
                month={month}
                setMonth={setMonth}
                hidden={hidden}
                saving={busy}
                onSave={save}
                onOperations={() => {
                  setMonth(today.slice(0, 7));
                  navigate("transactions");
                }}
              />
            )}
            {page === "transactions" && (
              <TransactionsPage
                budget={b}
                today={today}
                hidden={hidden}
                compact={compact}
                m={m}
                open={open}
                query={query}
                setQuery={setQuery}
                typeFilter={typeFilter}
                setTypeFilter={setTypeFilter}
                accountFilter={accountFilter}
                setAccountFilter={setAccountFilter}
                month={month}
                setMonth={setMonth}
                filterValues={filterValues}
                updateFilters={updateFilters}
                transactionEpoch={transactionEpoch}
                freshId={freshSave?.id ?? null}
                operationMotion={operationMotion}
                importDraft={importDraft}
                exportCSV={exportCSV}
                capture={capture}
              />
            )}
            {page === "recurring" && (
              <RecurringPage
                budget={b}
                today={today}
                hidden={hidden}
                busy={busy}
                m={m}
                open={open}
                save={save}
                setToast={setToast}
                recurrenceMotion={recurrenceMotion}
              />
            )}
            {page === "accounts" && (
              <AccountsPage
                budget={b}
                o={o}
                today={today}
                hidden={hidden}
                busy={busy}
                m={m}
                open={open}
                setToast={setToast}
                onShowOperations={(accountId) => {
                  setAccountFilter(accountId);
                  setTypeFilter("all");
                  setMonth(today.slice(0, 7));
                  navigate("transactions");
                }}
                onRemoveAccount={(accountId) => remove("account", accountId)}
              />
            )}
            {page === "goals" && <GoalsPage budget={b} today={today} hidden={hidden} m={m} open={open} />}
            {page === "settings" && (
              <SettingsPage
                key={demo ? "demo-settings" : "personal-settings"}
                budget={b}
                user={user}
                demo={demo}
                today={today}
                hasBudget={hasBudget}
                offlinePrepared={offline.prepared}
                hidden={hidden}
                saving={saving}
                busy={busy}
                error={error}
                setError={setError}
                setToast={setToast}
                save={save}
                open={open}
                load={load}
                exportCSV={exportCSV}
                view={settingsView}
                onView={(next) => {
                  setPage("settings");
                  setSettingsView(next);
                }}
                onExploreDemo={() => {
                  markStale(null);
                  setBudget(demoBudget(today));
                  setDemo(true);
                  navigate("overview");
                }}
              />
            )}
          </main>
        </div>
        <div className="floating-actions" inert={!!modal}>
          <button
            type="button"
            className="floating-action-trigger"
            aria-label="Ouvrir les actions"
            aria-haspopup="dialog"
            aria-expanded={modal?.type === "actions"}
            onClick={() => open({ type: "actions" })}
          >
            <WalletActionIcon open={modal?.type === "actions"} />
            <span>Ajouter</span>
          </button>
        </div>
        <MobileDock expanded={!!modal}>
          <nav className="mobile-nav floating-nav" aria-label="Navigation mobile">
            <NavigationIndicator active={page} />
            {(
              [
                { id: "overview", short: "Accueil", icon: LayoutGrid, pages: ["overview", "accounts"] },
                { id: "transactions", short: "Opérations", icon: ArrowLeftRight, pages: ["transactions"] },
                { id: "plan", short: "Budget", icon: ChartPie, pages: ["plan", "recurring"] },
                { id: "goals", short: "Épargne", icon: ChartNoAxesCombined, pages: ["goals"] },
              ] as { id: Page; short: string; icon: LucideIcon; pages: Page[] }[]
            ).map(({ id, short, icon: Icon, pages }) => {
              const current = pages.includes(page);
              return (
                <button
                  type="button"
                  key={id}
                  aria-label={short}
                  className={current ? "active" : ""}
                  aria-current={current ? "page" : undefined}
                  onClick={(e) => mobileNavigate(current && id !== "overview" ? page : id, e.timeStamp)}
                >
                  <Icon size={21} strokeWidth={1.7} />
                  <span>{short}</span>
                </button>
              );
            })}
          </nav>
          <QuickAddGesture
            disabled={saving || !!modal}
            onChoose={(kind) =>
              open(kind === "transfer" ? { type: "transfer" } : { type: "transaction", direction: kind })
            }
          />
        </MobileDock>
        {!capturing && notice}
        {modal && (
          <div
            className={`modal-backdrop modal-motion ${previewOpen ? "context-preview-backdrop" : ""}`}
            ref={backdropRef}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget && !saving) setModal(null);
            }}
          >
            <div className="modal-shade" ref={shadeRef} aria-hidden="true" />
            <div
              className={`modal ${previewOpen ? "context-preview-modal" : ""} ${["import", "reconcile", "bulk", "match-transfers"].includes(modal.type) ? "wide" : ""} ${modal.type === "actions" ? "actions-modal" : ""} ${modal.type === "transaction" && !modal.item?.transferId ? "operation-modal" : ""} ${modal.type === "transaction" && !modal.item ? "capture-modal" : ""} ${modal.type === "wallet-account" ? "wallet-account-modal" : ""}`}
              style={
                modal.type === "wallet-account"
                  ? (walletSurfaceStyles(
                      b.accounts.find((a) => a.id === modal.accountId)?.color ?? "#335cff",
                    ) as CSSProperties)
                  : undefined
              }
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="dialog-title"
            >
              <div className="modal-heading" {...sheetGesture} data-panel-gesture>
                <div>
                  <h2 id="dialog-title" className={previewOpen ? "sr-only" : undefined}>
                    {modalTitle}
                  </h2>
                </div>
                {capturing && (
                  <button
                    type="button"
                    className="icon-button capture-keyboard-dismiss"
                    aria-label="Masquer le clavier"
                    title="Masquer le clavier"
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => {
                      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
                    }}
                  >
                    <Keyboard size={19} />
                    <ChevronDown size={12} />
                  </button>
                )}
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Fermer"
                  disabled={busy}
                  onClick={() => setModal(null)}
                >
                  {modal.type === "wallet-account" ? <ArrowLeft size={21} /> : <X size={21} />}
                </button>
              </div>
              {conflictPanel}
              <div className="modal-content" inert={!!conflict}>
                {modal.type === "operation-actions" &&
                  (() => {
                    const t = b.transactions.find((t) => t.id === modal.transactionId);
                    if (!t) return <p>Cette opération n’est plus disponible.</p>;
                    const linked = b.rules.find((r) => r.id === t.ruleId),
                      proposal = transactionRecurrence(t, b, today);
                    return (
                      <div className="gesture-preview">
                        <div className="gesture-operation-preview">
                          <div className="gesture-preview-head">
                            <MerchantIcon
                              label={t.label}
                              merchantId={t.merchantId}
                              customIconUrl={t.customIconUrl}
                              fallback={<CategoryIcon category={t.category} />}
                            />
                            <span>{shortDate(t.date)}</span>
                          </div>
                          <h3>{t.label}</h3>
                          <strong>{m(t.amount, true, true)}</strong>
                          <dl className="gesture-preview-context">
                            <div>
                              <dt>Compte</dt>
                              <dd>{b.accounts.find((a) => a.id === t.accountId)?.name}</dd>
                            </div>
                            <div>
                              <dt>Catégorie</dt>
                              <dd>{t.category}</dd>
                            </div>
                          </dl>
                        </div>
                        <div className="gesture-context-actions">
                          <button type="button" disabled={busy} onClick={() => open({ type: "transaction", item: t })}>
                            <Pencil size={18} />
                            Modifier
                          </button>
                          {!t.transferId && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                open({
                                  type: "transaction",
                                  sequence: Date.now(),
                                  direction: t.amount > 0 ? "income" : "expense",
                                  accountId: t.accountId,
                                  initialDate: today,
                                  initialAmount: Math.abs(t.amount),
                                  initialLabel: t.label,
                                  initialCategory: t.category,
                                  initialMerchantId: t.merchantId,
                                  initialCustomIconUrl: t.customIconUrl,
                                  initialNote: t.note,
                                })
                              }
                            >
                              <Plus size={18} />
                              Dupliquer
                            </button>
                          )}
                          {(linked || proposal) && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                open(
                                  linked
                                    ? { type: "rule", item: linked }
                                    : { type: "rule", proposal: proposal!, sourceTransactionId: t.id },
                                )
                              }
                            >
                              <Repeat2 size={18} />
                              {linked ? "Modifier la récurrence associée" : "Créer une récurrence"}
                            </button>
                          )}
                          <button
                            type="button"
                            className="destructive-action"
                            disabled={busy}
                            onClick={() => remove("transaction", t.id)}
                          >
                            <Trash2 size={18} />
                            {t.transferId ? "Supprimer ce virement" : "Supprimer cette opération"}
                          </button>
                        </div>
                        <p className="field-hint">
                          {t.transferId
                            ? "Les deux écritures de ce virement sont liées. La suppression demandera confirmation."
                            : "La duplication ouvre une nouvelle saisie à vérifier avant enregistrement."}
                        </p>
                      </div>
                    );
                  })()}
                {modal.type === "account-forecast" && (
                  <ForecastOutlook
                    key={modal.accountId}
                    budget={b}
                    today={today}
                    hidden={hidden}
                    initialAccountId={modal.accountId}
                  />
                )}
                {modal.type === "account-actions" &&
                  (() => {
                    const a = b.accounts.find((a) => a.id === modal.accountId);
                    return a ? (
                      <div className="gesture-preview">
                        <div className="gesture-account-preview" style={walletSurfaceStyles(a.color) as CSSProperties}>
                          <Wallet size={23} />
                          <h3>{a.name}</h3>
                          <strong>{m(accountBalance(b, a.id, today))}</strong>
                          <p>{a.bank || "Compte personnel"}</p>
                        </div>
                        <div className="gesture-context-actions">
                          <button type="button" onClick={() => open({ type: "wallet-account", accountId: a.id })}>
                            <Wallet size={18} />
                            Voir le compte
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => open({ type: "transaction", accountId: a.id, direction: "expense" })}
                          >
                            <Plus size={18} />
                            Ajouter une dépense
                          </button>
                          <button
                            type="button"
                            disabled={saving || b.accounts.length < 2}
                            onClick={() => open({ type: "transfer", accountId: a.id })}
                          >
                            <ArrowLeftRight size={18} />
                            Virement
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => open({ type: "balance", accountId: a.id })}
                          >
                            <Pencil size={18} />
                            Ajuster le solde
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => open({ type: "import", accountId: a.id })}
                          >
                            <Upload size={18} />
                            Importer
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p>Ce compte n’est plus disponible.</p>
                    );
                  })()}
                {modal.type === "wallet-account" &&
                  (() => {
                    const account = b.accounts.find((a) => a.id === modal.accountId);
                    return account ? (
                      <WalletAccountDetail
                        budget={b}
                        account={account}
                        today={today}
                        hidden={hidden}
                        saving={busy}
                        dialogRef={dialogRef}
                        onClose={() => setModal(null)}
                        onAdd={() => open({ type: "transaction", accountId: account.id })}
                        onTransfer={() => open({ type: "transfer", accountId: account.id })}
                        onAdjust={() => open({ type: "balance", accountId: account.id })}
                        onImport={() => open({ type: "import", accountId: account.id })}
                        onAll={() => {
                          headingAfterClose.current = true;
                          setAccountFilter(account.id);
                          setTypeFilter("all");
                          setMonth(today.slice(0, 7));
                          setModal(null);
                          navigate("transactions");
                        }}
                        onTransaction={(item) => open({ type: "transaction", item })}
                        onUpcoming={(t) => {
                          const rule = b.rules.find((r) => r.id === t.ruleId);
                          open(rule ? { type: "rule", item: rule } : { type: "transaction", item: t });
                        }}
                        onEdit={() => open({ type: "account", item: account })}
                        onVerify={() => open({ type: "reconcile", accountId: account.id })}
                      />
                    ) : (
                      <p className="field-hint">Ce compte n’est plus disponible.</p>
                    );
                  })()}
                {modal.type === "review" && (
                  <DailyReview
                    budget={b}
                    today={today}
                    hidden={hidden}
                    saving={busy}
                    serverError={error}
                    initialDate={modal.date}
                    onAdd={(date) => open({ type: "transaction", initialDate: date, returnReviewDate: date })}
                    onEdit={(item) => open({ type: "transaction", item, returnReviewDate: item.date })}
                    onImport={() => open({ type: "import" })}
                    onReconcile={(accountId) => open({ type: "reconcile", accountId })}
                    save={save}
                  />
                )}
                {modal.type === "favorites" && (
                  <CaptureFavorites
                    budget={b}
                    hidden={hidden}
                    saving={busy}
                    serverError={error}
                    onCreate={() => open({ type: "favorite" })}
                    onEdit={(item) => open({ type: "favorite", item })}
                    onUse={openFavorite}
                    save={save}
                  />
                )}
                {modal.type === "favorite" && (
                  <FavoriteEditor
                    key={modalKey(modal)}
                    draftKey={modalKey(modal)}
                    budget={b}
                    item={modal.item}
                    saving={busy}
                    serverError={error}
                    save={save}
                    onDone={() => open({ type: "favorites" })}
                    onCancel={() => open({ type: "favorites" })}
                    initialDirection={drafts?.get(modalKey(modal))?.direction?.[0] as Favorite["direction"] | undefined}
                  />
                )}
                {modal.type === "balance" && b.accounts.some((a) => a.id === modal.accountId) && (
                  <AccountBalanceAdjustment
                    key={modal.accountId}
                    budget={b}
                    accountId={modal.accountId}
                    today={today}
                    hidden={hidden}
                    saving={busy}
                    serverError={error}
                    draftKey={modalKey(modal)}
                    initialValue={drafts?.get(modalKey(modal))?.balance?.[0] ?? ""}
                    onCompare={(balance) => {
                      setReconciliationDrafts((previous) => ({
                        ...previous,
                        [modal.accountId]: { date: today, balance, checked: [], query: "" },
                      }));
                      open({ type: "reconcile", accountId: modal.accountId });
                    }}
                    onInspect={(item) =>
                      open({ type: "transaction", item, returnAccountId: modal.accountId, returnToBalance: true })
                    }
                    onImport={() => open({ type: "import", accountId: modal.accountId, returnTo: "balance" })}
                    onMissing={(difference) =>
                      open({
                        type: "transaction",
                        accountId: modal.accountId,
                        initialDate: today,
                        initialAmount: Math.abs(difference),
                        direction: difference > 0 ? "income" : "expense",
                        returnAccountId: modal.accountId,
                        returnToBalance: true,
                      })
                    }
                    save={save}
                    onDone={() => setModal(null)}
                    onCancel={() => setModal(null)}
                  />
                )}
                {modal.type === "filters" && (
                  <TransactionFilters
                    initial={filterValues}
                    accounts={b.accounts}
                    transactions={b.transactions}
                    today={today}
                    onApply={(value) => {
                      updateFilters(value);
                      setModal(null);
                    }}
                    onCancel={() => setModal(null)}
                  />
                )}
                {modal.type === "reconcile" && b.accounts.some((a) => a.id === modal.accountId) && (
                  <BankReconciliation
                    key={modal.accountId}
                    budget={b}
                    accountId={modal.accountId}
                    today={today}
                    hidden={hidden}
                    saving={busy}
                    serverError={error}
                    initialDraft={reconciliationDrafts[modal.accountId]}
                    onDraftChange={retainReconciliationDraft}
                    save={save}
                    onDone={() => {
                      setReconciliationDrafts((previous) => {
                        const next = { ...previous };
                        delete next[modal.accountId];
                        return next;
                      });
                      setModal(null);
                    }}
                    onEdit={(item) => open({ type: "transaction", item, returnAccountId: modal.accountId })}
                    onAdd={(date, amount) =>
                      open({
                        type: "transaction",
                        direction: amount > 0 ? "income" : "expense",
                        accountId: modal.accountId,
                        initialDate: date,
                        initialAmount: Math.abs(amount),
                        returnAccountId: modal.accountId,
                      })
                    }
                    onEditAccount={() =>
                      open({
                        type: "account",
                        item: b.accounts.find((a) => a.id === modal.accountId),
                        returnAccountId: modal.accountId,
                      })
                    }
                    onTransfers={() => open({ type: "match-transfers", returnAccountId: modal.accountId })}
                    onImport={() => open({ type: "import", accountId: modal.accountId, returnTo: "reconcile" })}
                  />
                )}
                {modal.type === "bulk" && (
                  <BulkEdit
                    budget={b}
                    ids={modal.ids}
                    today={today}
                    hidden={hidden}
                    saving={busy}
                    serverError={error}
                    save={save}
                    onDone={() => {
                      setTransactionEpoch((previous) => previous + 1);
                      setModal(null);
                    }}
                  />
                )}
                {modal.type === "match-transfers" && (
                  <TransferMatching
                    budget={b}
                    saving={busy}
                    hidden={hidden}
                    serverError={error}
                    save={save}
                    initialDebit={modal.initialDebit}
                    onDone={() => {
                      setTransactionEpoch((previous) => previous + 1);
                      if (modal.returnAccountId) open({ type: "reconcile", accountId: modal.returnAccountId });
                      else setModal(null);
                    }}
                  />
                )}
                {modal.type === "savings-setup" && (
                  <SavingsSetup
                    budget={b}
                    accountId={modal.accountId}
                    today={today}
                    saving={busy}
                    m={m}
                    makeId={uid}
                    save={save}
                    onDone={() => setModal(null)}
                  />
                )}
                {modal.type === "not-on-statement" && (
                  <NotOnStatementSheet
                    budget={b}
                    saving={busy}
                    m={m}
                    save={save}
                    onDone={() =>
                      modal.pointMonth
                        ? open({ type: "month-point", month: modal.pointMonth, step: 2 })
                        : setModal(null)
                    }
                    onSettings={() => open({ type: "past-recurrences" })}
                  />
                )}
                {modal.type === "past-recurrences" && (
                  <PastRecurrencesSetting
                    card={false}
                    budget={b}
                    busy={busy}
                    m={m}
                    save={save}
                    onReview={() => open({ type: "not-on-statement" })}
                  />
                )}
                {modal.type === "goal-actions" && actionGoal && (
                  <GoalActions
                    goal={actionGoal}
                    hidden={hidden}
                    m={m}
                    onGive={() => open({ type: "contribution", goal: actionGoal })}
                    onEdit={() => open({ type: "goal", item: actionGoal })}
                    onDelete={() => remove("goal", actionGoal.id)}
                  />
                )}
                {modal.type === "rule-actions" && actionRule && (
                  <RuleActions
                    budget={b}
                    rule={actionRule}
                    today={today}
                    busy={busy}
                    m={m}
                    onEdit={() => open({ type: "rule", item: actionRule })}
                    onToggle={async () => {
                      const next = {
                        ...b,
                        rules: b.rules.map((x) => (x.id === actionRule.id ? { ...x, active: !x.active } : x)),
                      };
                      if (await save(next, actionRule.active ? "Récurrence mise en pause." : "Récurrence réactivée."))
                        setModal(null);
                    }}
                    onDelete={() => remove("rule", actionRule.id)}
                  />
                )}
                {modal.type === "face-id" && (
                  <FaceIdOffer
                    onDone={(message) => {
                      setModal(null);
                      if (message) setToast(message, true);
                    }}
                  />
                )}
                {modal.type === "catch-up" && (
                  <CatchUpSheet
                    budget={b}
                    today={today}
                    pause={pause(b, today)}
                    hidden={hidden}
                    saving={busy}
                    serverError={error}
                    makeId={uid}
                    save={save}
                    onImport={(accountId) => open({ type: "import", accountId })}
                    onDone={() => setModal(null)}
                  />
                )}
                {modal.type === "purchase" && (
                  <PurchaseSheet
                    budget={b}
                    today={today}
                    accountId={captureAccount(b)}
                    hidden={hidden}
                    onAction={(action) => {
                      if (action.kind === "buy")
                        open({
                          type: "transaction",
                          direction: "expense",
                          initialAmount: action.amount,
                          initialLabel: action.label,
                          initialDate: action.date,
                          ...(action.accountId ? { accountId: action.accountId } : {}),
                        });
                      else if (action.kind === "split") {
                        const start = parseDate(today);
                        open({
                          type: "rule",
                          proposal: {
                            label: `${action.label} (en 3 fois)`,
                            amount: -action.monthly,
                            accountId: captureAccount(b),
                            category: "Autres",
                            startDate: today,
                            endDate: dateISO(new Date(start.getFullYear(), start.getMonth() + 2, start.getDate(), 12)),
                            frequency: "monthly",
                            timing: "date",
                            day: Math.min(28, start.getDate()),
                            active: true,
                            holidays: b.settings.holidayCalendar,
                            excludedDates: [],
                          },
                        });
                      } else
                        open({
                          type: "goal",
                          draft: { name: action.label, target: action.amount, monthly: action.monthly },
                        });
                    }}
                  />
                )}
                {modal.type === "savings-bridge" && (
                  <SavingsBridgeSheet
                    budget={b}
                    today={today}
                    busy={busy}
                    onClose={() => setModal(null)}
                    onConfirm={async (bridge, amount, remind) => {
                      if (
                        await save(
                          recordSavingsBridge(b, bridge, amount, bridge.by, remind, uid),
                          `Virement de ${money(amount, false)} depuis le ${bridge.source.name} enregistré · pensez à le faire à votre banque.`,
                        )
                      )
                        setModal(null);
                    }}
                  />
                )}
                {modal.type === "month-point" && (
                  <MonthPointSheet
                    budget={b}
                    today={today}
                    month={modal.month}
                    step={modal.step}
                    onStep={(step) => setModal({ ...modal, step })}
                    hidden={hidden}
                    busy={busy}
                    checks={
                      <BudgetChecks
                        budget={b}
                        today={today}
                        busy={busy}
                        m={m}
                        save={save}
                        limit={20}
                        onStatement={() => open({ type: "not-on-statement", pointMonth: modal.month })}
                      />
                    }
                    onImport={(accountId) => open({ type: "import", accountId, pointMonth: modal.month })}
                    onPriceUpdate={updatePrice}
                    onPriceDismiss={dismissPrice}
                    onFullReview={() => open({ type: "month-review", month: modal.month })}
                    onDone={async () => {
                      const name = monthName(modal.month);
                      if (
                        await save(
                          dismissCheck(b, pointKey(modal.month)),
                          `${name.charAt(0).toUpperCase() + name.slice(1)} est à jour. Prochain point le 1er ${monthName(nextPoint(today).slice(0, 7))}.`,
                        )
                      )
                        setModal(null);
                    }}
                  />
                )}
                {modal.type === "month-review" && (
                  <MonthReviewSheet
                    review={monthReview(b, modal.month)}
                    hidden={hidden}
                    busy={busy}
                    onAdvice={async (advice) => {
                      if (advice.kind === "limit") {
                        if (
                          await save(
                            {
                              ...b,
                              settings: {
                                ...b.settings,
                                categoryLimits: {
                                  ...(b.settings.categoryLimits ?? {}),
                                  [advice.category]: advice.amount,
                                },
                              },
                            },
                            `Repère de ${money(advice.amount, false)} par mois pour ${advice.category.toLowerCase()}.`,
                          )
                        )
                          setModal(null);
                      } else {
                        const from = captureAccount(b);
                        open({
                          type: "rule",
                          proposal: {
                            label: "Coussin pour les imprévus",
                            amount: -advice.monthly,
                            accountId: from,
                            toAccountId: advice.savingsAccountId,
                            category: "Épargne",
                            startDate: shiftDate(today, 1),
                            endDate: "",
                            frequency: "monthly",
                            timing: "date",
                            day: Math.min(28, parseDate(shiftDate(today, 1)).getDate()),
                            active: true,
                            holidays: b.settings.holidayCalendar,
                            excludedDates: [],
                          },
                        });
                      }
                    }}
                  />
                )}
                {modal.type === "home-layout" && (
                  <HomeLayoutEditor budget={b} saving={busy} save={save} onDone={() => setModal(null)} />
                )}
                {modal.type === "readable-names" && (
                  <ReadableNamesSheet budget={b} saving={busy} save={save} onDone={() => setModal(null)} />
                )}
                {modal.type === "imports" && (
                  <div>
                    <p className="form-intro">
                      Annuler un import supprime les opérations encore présentes de ce lot, y compris celles modifiées
                      depuis. Les autres opérations et les soldes de référence sont conservés.
                    </p>
                    {batches.length ? (
                      batches.map((batch) => (
                        <section className="card" key={batch.id}>
                          <h3>
                            {batch.count} opérations ajoutées · {batch.matchedCount} associées · {shortDate(batch.from)}{" "}
                            → {shortDate(batch.to)}
                          </h3>
                          <p>
                            {batch.accounts
                              .map((id) => b.accounts.find((a) => a.id === id)?.name ?? "Compte supprimé")
                              .join(", ")}
                          </p>
                          <p>Variation cumulée des soldes aujourd’hui après annulation : {m(-batch.impact)}</p>
                          <button
                            type="button"
                            className="secondary"
                            onClick={() =>
                              open({
                                type: "confirm",
                                title: "Annuler cet import ?",
                                message: `Les ${batch.count} opérations restantes de ce lot seront supprimées, même si elles ont été modifiées. Les associations bancaires de ce lot seront retirées en conservant leurs opérations d’origine. Aucun mouvement bancaire ne sera effectué.`,
                                action: async () => {
                                  try {
                                    return await save(removeImportBatch(b, batch.id), "Import annulé.");
                                  } catch (cause) {
                                    setError(
                                      cause instanceof Error ? cause.message : "Impossible d’annuler cet import.",
                                    );
                                    return false;
                                  }
                                },
                              })
                            }
                          >
                            Annuler cet import
                          </button>
                        </section>
                      ))
                    ) : (
                      <EmptyState
                        title="Aucun import pour le moment"
                        description="Importez un relevé CSV pour retrouver ici vos lots et leurs options d’annulation."
                        action={
                          <button type="button" className="secondary" onClick={() => open({ type: "import" })}>
                            <Upload size={16} />
                            Importer un relevé
                          </button>
                        }
                      />
                    )}
                  </div>
                )}
                {modal.type === "search" && (
                  <GlobalSearch
                    budget={b}
                    today={today}
                    hidden={hidden}
                    onTransaction={(item) => open({ type: "transaction", item })}
                    onRule={(item) => open({ type: "rule", item })}
                    onAccount={(a) => open({ type: "wallet-account", accountId: a.id })}
                    onGoal={() => {
                      headingAfterClose.current = true;
                      setModal(null);
                      navigate("goals");
                    }}
                  />
                )}
                {modal.type === "actions" && (
                  <div className="quick-actions">
                    <div className="quick-action-grid">
                      {[
                        {
                          title: "Une dépense",
                          hint: "Un achat à enregistrer",
                          icon: ArrowUpRight,
                          color: "#a77362",
                          background: "#faf0ec",
                          target: { type: "transaction", direction: "expense" },
                          needsAccount: true,
                        },
                        {
                          title: "Un revenu",
                          hint: "De l’argent qui arrive",
                          icon: ArrowDownLeft,
                          color: "#568d77",
                          background: "#edf5f0",
                          target: { type: "transaction", direction: "income" },
                          needsAccount: true,
                        },
                        {
                          title: "Virement entre comptes",
                          hint: "Déplacer de l’argent entre vos comptes",
                          icon: ArrowLeftRight,
                          color: "#568d77",
                          background: "#edf5f0",
                          target: { type: "transfer" },
                          needsAccount: false,
                        },
                        {
                          title: "Une récurrence",
                          hint: "Un revenu ou une charge",
                          icon: Repeat2,
                          color: "#7d77a8",
                          background: "#f1eff8",
                          target: { type: "rule" },
                          needsAccount: true,
                        },
                        {
                          title: "Un compte",
                          hint: "Courant, épargne ou espèces",
                          icon: Wallet,
                          color: "#6888bb",
                          background: "#edf3fc",
                          target: { type: "account" },
                          needsAccount: false,
                        },
                        {
                          title: "Un objectif",
                          hint: "Une envie à concrétiser",
                          icon: Sparkles,
                          color: "#b18b55",
                          background: "#faf4ea",
                          target: { type: "goal" },
                          needsAccount: false,
                        },
                        {
                          title: "Un import CSV",
                          hint: "Vos opérations bancaires",
                          icon: Upload,
                          color: "#7388a2",
                          background: "#eef2f7",
                          target: { type: "import" },
                          needsAccount: true,
                        },
                      ].map(({ title, hint, icon: Icon, color, background, target, needsAccount }) => (
                        <button
                          type="button"
                          key={title}
                          className="quick-action"
                          onClick={() => {
                            if (needsAccount && !b.accounts.length) {
                              setToast("Ajoutez d’abord un compte pour enregistrer vos opérations.");
                              open({ type: "account" });
                            } else open(target as Modal);
                          }}
                        >
                          <span
                            className="quick-action-icon"
                            style={{ "--category-color": color, "--category-background": background } as CSSProperties}
                          >
                            <Icon size={22} strokeWidth={1.6} />
                          </span>
                          <strong>{title}</strong>
                          <small>{hint}</small>
                          <ChevronRight size={13} className="quick-action-chevron" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {modal.type === "start" && (
                  <>
                    {!user ? (
                      <div className="sign-in-prompt">
                        <span className="empty-icon">
                          <LockKeyhole size={26} />
                        </span>
                        <p>
                          Connectez-vous pour créer votre espace personnel et retrouver vos données sur iPhone et
                          ordinateur. Votre budget est accessible avec votre adresse e-mail et votre mot de passe.
                        </p>
                        <a className="primary full-width" href="/sign-in" target="_top">
                          Se connecter ou créer un compte <ArrowRight size={17} />
                        </a>
                        <small>Les comptes de démonstration ne seront pas ajoutés à votre budget.</small>
                      </div>
                    ) : (
                      <BudgetSetup
                        name={user.name?.split(" ")[0] ?? ""}
                        onSave={save}
                        onDone={() => {
                          setModal(null);
                          setMonth(today.slice(0, 7));
                          setPage("overview");
                        }}
                      />
                    )}
                  </>
                )}
                {modal.type === "transaction" && (
                  <OperationEditor
                    key={modalKey(modal)}
                    modal={modal}
                    b={b}
                    today={today}
                    draftKey={modalKey(modal)}
                    busy={busy}
                    error={error}
                    onReset={() => resetDirection(modal)}
                    onClose={() =>
                      modal.returnToBalance && modal.returnAccountId
                        ? open({ type: "balance", accountId: modal.returnAccountId })
                        : setModal(null)
                    }
                    submit={submit}
                    open={open}
                    remove={remove}
                    hidden={hidden}
                    notice={notice}
                    offlineCapture={!online || loadError || offline.connectionUnavailable}
                    captureSaving={saving || offline.working}
                    captureSaved={savedFlash}
                    merchantDirection={merchantDirection}
                    setMerchantDirection={setMerchantDirection}
                    noteDraftOpen={!!drafts?.get(modalKey(modal))?.note?.[0]}
                    openFavorite={openFavorite}
                    m={m}
                    onAlwaysClassify={(item) =>
                      save(
                        classifyAlways(b, item),
                        `« ${categoryIdentity(item.label, item.merchantId).title} » ira toujours dans ${item.category}.`,
                      )
                    }
                  />
                )}
                {modal.type === "account" && (
                  <AccountEditor
                    key={modalKey(modal)}
                    modal={modal}
                    b={b}
                    today={today}
                    draftKey={modalKey(modal)}
                    busy={busy}
                    error={error}
                    onReset={() => resetDirection(modal)}
                    onClose={() => setModal(null)}
                    submit={submit}
                    open={open}
                    remove={remove}
                  />
                )}
                {modal.type === "rule" && (
                  <RuleEditor
                    modal={modal}
                    budget={b}
                    today={today}
                    formKey={modalKey(modal)}
                    busy={busy}
                    saving={saving}
                    error={error}
                    merchantDirection={merchantDirection}
                    setMerchantDirection={setMerchantDirection}
                    open={open}
                    submit={submit}
                    onReset={() => resetDirection(modal)}
                    onCancel={() => setModal(null)}
                  />
                )}
                {modal.type === "goal" && (
                  <GoalEditor
                    modal={modal}
                    savings={b.accounts.filter((a) => a.type === "savings")}
                    formKey={modalKey(modal)}
                    busy={busy}
                    error={error}
                    submit={submit}
                    onReset={() => resetDirection(modal)}
                    onCancel={() => setModal(null)}
                  />
                )}
                {(modal.type === "transfer" || modal.type === "contribution") && (
                  <TransferEditor
                    key={modalKey(modal)}
                    modal={modal}
                    b={b}
                    today={today}
                    draftKey={modalKey(modal)}
                    busy={busy}
                    error={error}
                    onReset={() => resetDirection(modal)}
                    onClose={() => setModal(null)}
                    submit={submit}
                    open={open}
                    remove={remove}
                    hidden={hidden}
                    transferSource={transferSource}
                    transferTarget={transferTarget}
                  />
                )}
                {modal.type === "import" && (
                  <BankImport
                    inPoint={!!modal.pointMonth}
                    onView={(accountId, month) => {
                      setAccountFilter(accountId);
                      setTypeFilter("all");
                      setMonth(month);
                      navigate("transactions");
                      setModal(null);
                    }}
                    onBack={
                      modal.pointMonth
                        ? () => open({ type: "month-point", month: modal.pointMonth!, step: 1 })
                        : importReturn
                          ? () => open(importReturn)
                          : undefined
                    }
                    onReviewStatement={() => open({ type: "not-on-statement", pointMonth: modal.pointMonth })}
                    initialAccountId={modal.accountId}
                    initialDraft={
                      importContextAccount ? (comparisonImports[importContextAccount] ?? null) : importDraft
                    }
                    onDraftChange={retainActiveImportDraft}
                    budget={b}
                    today={today}
                    saving={busy}
                    save={save}
                    serverError={error}
                    onDone={() => (importReturn ? open(importReturn) : setModal(null))}
                    onAddAccount={() => open({ type: "account" })}
                    downloadTemplate={() =>
                      downloadFile(
                        "\uFEFFDate;Libellé;Montant;Catégorie;Devise\r\n" +
                          today +
                          ";Exemple de courses;-42,50;Alimentation;EUR\r\n",
                        "pecule-modele.csv",
                        "text/csv;charset=utf-8",
                      )
                    }
                  />
                )}
                {modal.type === "calculation" && (
                  <div className="calculation-detail">
                    <CalculationSheet
                      budget={b}
                      today={today}
                      o={o}
                      m={m}
                      checks={
                        <BudgetChecks
                          budget={b}
                          today={today}
                          busy={busy}
                          m={m}
                          save={save}
                          onStatement={() => open({ type: "not-on-statement" })}
                        />
                      }
                      onPayday={() => {
                        const rule = b.rules.find((r) => r.id === o.salary?.ruleId);
                        if (rule && b.settings.horizon === "salary") open({ type: "rule", item: rule });
                        else {
                          setModal(null);
                          navigate("settings", "budget");
                        }
                      }}
                      onCompare={(accountId) => open({ type: "balance", accountId })}
                    />
                    <FormOptions title="Prévisions de mes comptes">
                      <div className="calculation-forecasts">
                        <WalletAccounts
                          forecastsOnly
                          budget={b}
                          today={today}
                          hidden={hidden}
                          onAccount={(a) => {
                            setModal(null);
                            setAccountFilter(a.id);
                            setTypeFilter("all");
                            setMonth(today.slice(0, 7));
                            navigate("transactions");
                          }}
                          onForecast={(a) => open({ type: "account-forecast", accountId: a.id })}
                          onAll={() => navigate("accounts")}
                          onAdd={() => open({ type: "account" })}
                        />
                        <ForecastOutlook budget={b} today={today} hidden={hidden} />
                      </div>
                    </FormOptions>
                    {reserveLines(b, today).length > 0 && (
                      <section className="reserve-breakdown" aria-label="Détail de la réserve">
                        <h3>Détail de la réserve</h3>
                        <dl>
                          {reserveLines(b, today).map((row) => (
                            <div key={row.id}>
                              <dt>{row.label}</dt>
                              <dd>{m(row.amount)}</dd>
                            </div>
                          ))}
                        </dl>
                      </section>
                    )}
                    <section className="signal-explanation">
                      <h3>Comprendre le signal</h3>
                      <p>
                        {getAvailableSignal(o.available, o.days, b.settings.dailyComfortCents).label} :{" "}
                        {getAvailableSignal(o.available, o.days, b.settings.dailyComfortCents).description}
                      </p>
                      <p>
                        Négatif : le disponible est sous zéro. Attention : il est positif ou nul, mais sous votre seuil
                        quotidien. Confort : le seuil quotidien est atteint. Ce seuil se règle dans Réglages.
                      </p>
                    </section>
                    <p className="field-hint">
                      Les revenus futurs ne sont pas ajoutés au disponible. Les comptes d’épargne sont exclus. Les
                      dépenses non saisies et les achats imprévus ne sont pas anticipés. Les récurrences sont
                      enregistrées automatiquement à leur date prévue ; vérifiez les montants par rapport à votre
                      banque.
                    </p>
                    <p className="field-hint">
                      La réserve est celle de cette période : réserve complémentaire + montants mensuels de vos
                      objectifs, diminués des versements d’épargne enregistrés ce mois-ci. Le montant par jour répartit
                      le disponible positif sur les jours restants, aujourd’hui inclus.
                    </p>
                    <button
                      type="button"
                      className="secondary full-width"
                      onClick={() => {
                        setModal(null);
                        navigate("settings", "budget");
                      }}
                    >
                      Ajuster mes préférences <Settings2 size={15} />
                    </button>
                  </div>
                )}
                {modal.type === "install" && (
                  <div className="install-content">
                    <Image unoptimized width={192} height={192} src="/icons/icon-192.png" alt="Pécule" />
                    <p>Un accès direct à votre budget depuis votre écran d’accueil.</p>
                    <ol>
                      <li>
                        <span>1</span>
                        <div>
                          <strong>Ouvrez Pécule dans Safari sur iPhone.</strong>
                          <p>Utilisez l’adresse du site publié.</p>
                        </div>
                      </li>
                      <li>
                        <span>2</span>
                        <div>
                          <strong>Ouvrez le menu de partage.</strong>
                          <p>Puis choisissez « Sur l’écran d’accueil ».</p>
                        </div>
                      </li>
                      <li>
                        <span>3</span>
                        <div>
                          <strong>Ajoutez Pécule.</strong>
                          <p>Activez l’ouverture comme application si l’option est proposée.</p>
                        </div>
                      </li>
                    </ol>
                    <div className="info-callout">
                      <Cloud size={17} />
                      <p>
                        Une connexion Internet est nécessaire pour charger et modifier le budget. Vos données restent
                        synchronisées sur votre compte.
                      </p>
                    </div>
                    {installPrompt && (
                      <button
                        type="button"
                        className="primary full-width"
                        onClick={async () => {
                          await installPrompt.prompt();
                          await installPrompt.userChoice;
                          setInstallPrompt(null);
                        }}
                      >
                        Installer sur cet appareil <Download size={16} />
                      </button>
                    )}
                  </div>
                )}
                {modal.type === "confirm" && (
                  <div>
                    <p className="form-intro">{modal.message}</p>
                    {error && <ErrorMessage>{error}</ErrorMessage>}
                    <div className="form-actions">
                      <button type="button" className="secondary" disabled={busy} onClick={() => setModal(null)}>
                        Annuler
                      </button>
                      <button
                        type="button"
                        className={modal.tone === "restore" ? "primary" : "danger"}
                        disabled={busy}
                        onClick={async () => {
                          if (await modal.action()) {
                            if (modal.onDone) modal.onDone();
                            else setModal(null);
                          }
                        }}
                      >
                        {saving ? (
                          <LoaderCircle size={16} className="spin" />
                        ) : modal.tone === "restore" ? (
                          <RotateCcw size={16} />
                        ) : (
                          <Trash2 size={16} />
                        )}
                        {modal.tone === "restore" ? "Restaurer" : "Confirmer"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </GestureActions.Provider>
  );
}
