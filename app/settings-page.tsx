"use client";
import { useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  Zap,
  CalendarRange,
  Cloud,
  Download,
  FileSpreadsheet,
  Flag,
  Gauge,
  Hand,
  LogIn,
  Palette,
  Repeat,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Tag,
  Type,
  Undo2,
  Upload,
} from "lucide-react";
import { useTheme } from "next-themes";
import { money, type Budget } from "../lib/budget";
import { appearanceChoices } from "../lib/appearance";
import { nameProposals, restoreBankLabels } from "../lib/readable-names";
import type { ConfirmationKind } from "../lib/confirmation-kind";
import { parseAmount } from "../lib/csv";
import type { Modal } from "./budget-modal";
import BudgetPreferences from "./budget-preferences";
import BudgetVersions from "./budget-versions";
import { useFormDraftStore } from "./form-drafts";
import GoogleConnection from "./google-connection";
import { ErrorMessage } from "./interface-feedback";
import ReminderSettings from "./reminder-settings";
import PastRecurrencesSetting from "./past-recurrences-setting";
import ThemePicker, { usePalette } from "./theme-picker";
import { SecuritySettings } from "./face-id-ui";
import { DeleteAccountPage, DevicesPage, HistoryPage, SecurityEmailsToggle } from "./account-security-ui";
import { RowIcon, SettingsChoice, SettingsGroup, SettingsRow, SettingsSubpage } from "./settings-list";
import { biometryName, faceIdOnDevice, readLock, writeLock } from "./face-id";
import { opensWithLast, setOpensWithLast } from "../lib/open-last";
import { forgetBudgetSnapshot } from "../lib/offline-store";
import { downloadFile } from "./download-file";

/** Which part of Réglages is open: the grouped list, or one of its sub-pages. */
export type SettingsView =
  | "list"
  | "account"
  | "security"
  | "devices"
  | "history"
  | "delete-account"
  | "appearance"
  | "budget"
  | "categories"
  | "recurrences"
  | "reminder"
  | "offline"
  | "opening"
  | "gestures"
  | "data";

export type SettingsPageProps = {
  budget: Budget;
  user: { id?: string; name: string | null; email: string } | null;
  demo: boolean;
  today: string;
  hasBudget: boolean;
  offlinePrepared: boolean;
  hidden: boolean;
  saving: boolean;
  busy: boolean;
  error: string;
  setError: (message: string) => void;
  setToast: (message: string, success?: boolean, kind?: ConfirmationKind) => void;
  save: (next: Budget, message?: string) => Promise<boolean>;
  open: (modal: Modal) => void;
  load: () => unknown;
  exportCSV: () => void;
  /** Leave the personal budget for the in-memory demonstration (drafts are cleared here). */
  onExploreDemo: () => void;
  view: SettingsView;
  onView: (view: SettingsView) => void;
};

/** An amount saved when the field is left (or on Entrée): no « Enregistrer » button, iPhone style. */
/** An on/off line, like the iPhone switches. */
function ToggleRow({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="ios-row ios-toggle">
      <span className="ios-label">{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
    </label>
  );
}

/** « Ouverture »: the last figures at once, and Face ID before them. */
function OpeningSettings({ onSecurity }: { onSecurity: () => void }) {
  const [last, setLast] = useState(opensWithLast);
  const [lock, setLock] = useState(readLock);
  const biometry = biometryName();
  return (
    <>
      <SettingsGroup footer="Vos derniers chiffres sont gardés sur cet appareil, pour s’afficher sans attendre. Ils sont effacés si vous vous déconnectez.">
        <ToggleRow
          label="Ouvrir avec mes derniers chiffres"
          checked={last}
          disabled={false}
          onChange={(on) => {
            setLast(on);
            setOpensWithLast(on);
            if (!on) void forgetBudgetSnapshot().catch(() => {});
          }}
        />
      </SettingsGroup>
      {faceIdOnDevice() ? (
        <SettingsGroup
          footer={`Rien ne s’affiche tant que ${biometry} ne vous a pas reconnu. Le délai se règle dans Sécurité.`}
        >
          <ToggleRow
            label={`Redemander ${biometry} au retour`}
            checked={lock.on}
            disabled={false}
            onChange={(on) => {
              const next = { ...lock, on };
              setLock(next);
              writeLock(next);
            }}
          />
        </SettingsGroup>
      ) : (
        <SettingsGroup footer={`Activez ${biometry} pour que rien ne s’affiche avant de vous avoir reconnu.`}>
          <SettingsRow label={`Activer ${biometry}`} onClick={onSecurity} />
        </SettingsGroup>
      )}
    </>
  );
}

function AmountRow({
  label,
  cents,
  min,
  error,
  disabled,
  onSave,
}: {
  label: string;
  cents: number;
  min: number;
  error: string;
  disabled: boolean;
  onSave: (cents: number) => void;
}) {
  const [value, setValue] = useState(
    (cents / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2, useGrouping: false }),
  );
  const [invalid, setInvalid] = useState(false);
  const commit = () => {
    const next = parseAmount(value);
    if (next === null || next < min || next > 100000000000) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (next !== cents) onSave(next);
  };
  return (
    <>
      <label className="ios-row ios-amount">
        <span className="ios-label">{label}</span>
        <input
          inputMode="decimal"
          value={value}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          onChange={(e) => setValue(e.currentTarget.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <span className="ios-value" aria-hidden="true">
          €
        </span>
      </label>
      {invalid && (
        <p className="ios-row-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

/** Réglages: a grouped list; each line shows its value and opens a sub-page, a sheet or a file. */
export default function SettingsPage({
  budget: b,
  user,
  demo,
  today,
  hasBudget,
  offlinePrepared,
  hidden,
  busy,
  error,
  setError,
  setToast,
  save,
  open,
  load,
  exportCSV,
  onExploreDemo,
  view,
  onView,
}: SettingsPageProps) {
  const drafts = useFormDraftStore();
  const { theme = "system" } = useTheme();
  const restoreInput = useRef<HTMLInputElement>(null);
  const waiting = nameProposals(b).length,
    renamed = b.transactions.filter((t) => t.bankLabel).length + b.rules.filter((r) => r.bankLabel).length,
    plural = renamed > 1 ? "s" : "";
  const m = (n: number, decimals = true, signed = false) => (hidden ? "•••• €" : money(n, decimals, signed));
  const confirmRestore = (title: string, message: string, next: Budget, done: string) =>
    open({ type: "confirm", tone: "restore", title, message, action: () => save(next, done) });
  const alert = b.settings.bigDebitAlert ?? { enabled: false, threshold: 10000, onlyTight: false };
  const settings = (patch: Partial<Budget["settings"]>, message: string) =>
    save({ ...b, settings: { ...b.settings, ...patch } }, message);
  const go = (next: SettingsView) => {
    setError("");
    onView(next);
    window.scrollTo({ top: 0 });
  };
  const parent: Partial<Record<SettingsView, SettingsView>> = {
    categories: "budget",
    devices: "security",
    history: "security",
    "delete-account": "account",
  };
  const back = () => go(parent[view] ?? "list");
  const palette = usePalette();
  const limits = Object.keys(b.settings.categoryLimits ?? {}).length,
    rules = (b.settings.categoryRules ?? []).length;
  const firstName = b.name.trim();

  const restoreFile = (
    <input
      ref={restoreInput}
      className="sr-only"
      type="file"
      tabIndex={-1}
      aria-hidden="true"
      accept=".json,application/json"
      onChange={async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = "";
        if (file.size > 4000000) {
          setToast("La sauvegarde dépasse 4 Mo.");
          return;
        }
        try {
          const { budgetSchema } = await import("../lib/validation");
          const result = budgetSchema.safeParse(JSON.parse(await file.text()));
          if (!result.success) throw new Error("La sauvegarde Pécule est invalide.");
          confirmRestore(
            "Restaurer cette sauvegarde ?",
            "Cette sauvegarde remplacera votre budget actuel. Téléchargez d’abord votre budget si vous souhaitez le conserver.",
            result.data,
            "Votre sauvegarde a été restaurée.",
          );
        } catch (err) {
          setToast(err instanceof Error ? err.message : "Fichier illisible.");
        }
      }}
    />
  );

  if (view === "security" && user && !demo)
    return (
      <SettingsSubpage title="Sécurité" onBack={back}>
        <SecuritySettings setToast={setToast}>
          <SettingsGroup title="Activité du compte">
            <SettingsRow label="Appareils connectés" onClick={() => go("devices")} />
            <SettingsRow label="Dernières connexions" onClick={() => go("history")} />
            <SecurityEmailsToggle />
          </SettingsGroup>
        </SecuritySettings>
      </SettingsSubpage>
    );
  if (view === "devices" && user && !demo)
    return (
      <SettingsSubpage title="Appareils connectés" onBack={back} backLabel="Sécurité">
        <DevicesPage setToast={setToast} />
      </SettingsSubpage>
    );
  if (view === "history" && user && !demo)
    return (
      <SettingsSubpage title="Dernières connexions" onBack={back} backLabel="Sécurité">
        <HistoryPage onDevices={() => go("devices")} />
      </SettingsSubpage>
    );
  if (view === "delete-account" && user && !demo)
    return (
      <SettingsSubpage title="Supprimer mon compte" onBack={back} backLabel="Mon compte">
        <DeleteAccountPage budget={b} />
      </SettingsSubpage>
    );
  if (view === "account")
    return (
      <SettingsSubpage title="Mon compte" onBack={back}>
        <SettingsGroup title="Votre prénom" footer="Pécule l’utilise pour vous saluer sur l’accueil.">
          <label className="ios-row ios-amount">
            <span className="sr-only">Votre prénom</span>
            <input
              className="ios-text"
              maxLength={60}
              defaultValue={b.name}
              placeholder="Votre prénom"
              disabled={busy}
              onBlur={(e) => {
                const name = e.currentTarget.value.trim();
                if (name !== b.name) void save({ ...b, name }, "Prénom enregistré.");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
          </label>
        </SettingsGroup>
        {user ? (
          <>
            <SettingsGroup title="Connexion">
              <div className="ios-row ios-static">
                <span className="ios-label">
                  Adresse e-mail<small className="account-email">{user.email}</small>
                </span>
              </div>
            </SettingsGroup>
            <GoogleConnection email={user.email} />
            <SettingsGroup>
              <SettingsRow label="Se déconnecter" href="/sign-out" chevron={false} tone="danger" />
            </SettingsGroup>
            {!demo && (
              <SettingsGroup footer="Efface votre compte et tout votre budget, après une dernière confirmation.">
                <SettingsRow
                  label="Supprimer mon compte"
                  tone="danger"
                  chevron={false}
                  onClick={() => go("delete-account")}
                />
              </SettingsGroup>
            )}
          </>
        ) : (
          <SettingsGroup footer="Pour retrouver vos données sur tous vos appareils.">
            <SettingsRow label="Me connecter" href="/sign-in" tone="action" />
          </SettingsGroup>
        )}
      </SettingsSubpage>
    );

  if (view === "appearance")
    return (
      <SettingsSubpage title="Apparence" onBack={back}>
        <ThemePicker
          onSaved={() => setToast("Votre apparence a été mise à jour sur cet appareil.", true, "settings")}
        />
      </SettingsSubpage>
    );

  if (view === "budget")
    return (
      <SettingsSubpage title="Mon budget" onBack={back}>
        <SettingsGroup
          title="Calculer mon disponible jusqu’à…"
          label="Calculer mon disponible jusqu’à"
          footer="Sans salaire prévu, Pécule utilise la fin du mois."
        >
          <SettingsChoice
            label="Mon prochain salaire"
            checked={b.settings.horizon === "salary"}
            disabled={busy}
            onChoose={() => void settings({ horizon: "salary" }, "Calcul jusqu’au prochain salaire.")}
          />
          <SettingsChoice
            label="La fin du mois"
            checked={b.settings.horizon === "month"}
            disabled={busy}
            onChoose={() => void settings({ horizon: "month" }, "Calcul jusqu’à la fin du mois.")}
          />
        </SettingsGroup>
        <SettingsGroup
          title="Montants"
          footer="La réserve s’ajoute à celles de vos objectifs : elle est retirée du disponible, sans mouvement bancaire. Sous le seuil de confort, le disponible passe en orange."
        >
          <AmountRow
            key={`reserve-${b.settings.reserve}`}
            label="Réserve en plus"
            cents={b.settings.reserve}
            min={0}
            disabled={busy}
            error="La réserve doit être un montant positif ou nul."
            onSave={(reserve) => void settings({ reserve }, "Réserve enregistrée.")}
          />
          <AmountRow
            key={`comfort-${b.settings.dailyComfortCents}`}
            label="Seuil de confort par jour"
            cents={b.settings.dailyComfortCents ?? 1000}
            min={1}
            disabled={busy}
            error="Indiquez un seuil quotidien entre 0,01 € et 1 000 000 €."
            onSave={(dailyComfortCents) => void settings({ dailyComfortCents }, "Seuil quotidien enregistré.")}
          />
        </SettingsGroup>
        <SettingsGroup title="Catégories">
          <SettingsRow label="Seuils par catégorie" value={limits} onClick={() => go("categories")} />
          <SettingsRow label="Règles de catégories" value={rules} onClick={() => go("categories")} />
        </SettingsGroup>
      </SettingsSubpage>
    );

  if (view === "categories")
    return (
      <SettingsSubpage title="Catégories" onBack={back}>
        <div className="ios-embedded">
          <BudgetPreferences
            key={JSON.stringify(b.settings)}
            budget={b}
            saving={busy}
            hidden={hidden}
            save={save}
            confirm={(title, message, action) => open({ type: "confirm", title, message, action })}
          />
        </div>
      </SettingsSubpage>
    );

  if (view === "recurrences")
    return (
      <SettingsSubpage title="Récurrences" onBack={back}>
        <div className="ios-embedded">
          <PastRecurrencesSetting
            budget={b}
            busy={busy}
            m={m}
            save={save}
            onReview={() => open({ type: "not-on-statement" })}
          />
        </div>
        <SettingsGroup
          title="Jours fériés des nouvelles récurrences"
          label="Calendrier par défaut des nouvelles récurrences"
          footer="Chaque récurrence garde son propre calendrier. Jours fériés nationaux, hors spécificités régionales."
        >
          <SettingsChoice
            label="France"
            detail="Lundi à vendredi, hors jours fériés"
            checked={b.settings.holidayCalendar === "FR"}
            disabled={busy}
            onChoose={() => void settings({ holidayCalendar: "FR" }, "Calendrier enregistré.")}
          />
          <SettingsChoice
            label="Sans jours fériés"
            detail="Lundi à vendredi"
            checked={b.settings.holidayCalendar === "none"}
            disabled={busy}
            onChoose={() => void settings({ holidayCalendar: "none" }, "Calendrier enregistré.")}
          />
        </SettingsGroup>
      </SettingsSubpage>
    );

  if (view === "reminder")
    return (
      <SettingsSubpage title="Rappel du soir" onBack={back}>
        <div className="ios-embedded">
          <ReminderSettings demo={demo} />
        </div>
        <SettingsGroup
          title="Gros prélèvements"
          footer={`Le message arrive la veille, à l’heure du rappel du soir, à la place du rappel habituel. « Juste » veut dire sous votre seuil de confort de ${m(b.settings.dailyComfortCents ?? 1000, false)} par jour.`}
        >
          <ToggleRow
            label="Prévenir la veille"
            checked={alert.enabled}
            disabled={busy}
            onChange={(enabled) =>
              void settings(
                { bigDebitAlert: { ...alert, enabled } },
                enabled
                  ? "Pécule vous préviendra la veille des gros prélèvements."
                  : "Rappel des gros prélèvements coupé.",
              )
            }
          />
          {alert.enabled && (
            <>
              <AmountRow
                key={`big-${alert.threshold}`}
                label="À partir de"
                cents={alert.threshold}
                min={100}
                disabled={busy}
                error="Indiquez un montant d’au moins 1 €."
                onSave={(threshold) => void settings({ bigDebitAlert: { ...alert, threshold } }, "Montant enregistré.")}
              />
              <ToggleRow
                label="Seulement si le compte devient juste"
                checked={alert.onlyTight}
                disabled={busy}
                onChange={(onlyTight) => void settings({ bigDebitAlert: { ...alert, onlyTight } }, "C’est enregistré.")}
              />
            </>
          )}
        </SettingsGroup>
      </SettingsSubpage>
    );

  if (view === "opening" && user && !demo)
    return (
      <SettingsSubpage title="Ouverture" onBack={back}>
        <OpeningSettings onSecurity={() => go("security")} />
      </SettingsSubpage>
    );
  if (view === "offline")
    return (
      <SettingsSubpage title="Saisie hors connexion" onBack={back}>
        <SettingsGroup footer="Seuls les noms des comptes et les opérations en attente sont conservés sur l’appareil. Ouvrez Pécule avec le même compte pour synchroniser ; une déconnexion verrouille ce formulaire sans supprimer les saisies en attente.">
          <div className="ios-row ios-static">
            <span className="ios-label">
              {demo ? "Pas encore préparée" : offlinePrepared ? "Prête sur cet appareil" : "En préparation"}
              <small>
                {demo
                  ? "Connectez-vous et ouvrez votre budget en ligne pour préparer cet appareil."
                  : offlinePrepared
                    ? "Vous pouvez noter une dépense même sans réseau."
                    : "La préparation se fait pendant une ouverture en ligne. Gardez Pécule ouvert tant qu’elle n’est pas terminée."}
              </small>
            </span>
          </div>
          <SettingsRow label="Ouvrir la saisie locale" href="/offline.html" tone="action" />
        </SettingsGroup>
      </SettingsSubpage>
    );

  if (view === "gestures")
    return (
      <SettingsSubpage title="Gestes et raccourcis" onBack={back}>
        <SettingsGroup footer="Les boutons restent disponibles. Aucune écriture n’est enregistrée par un geste seul.">
          {[
            "Balayez le contenu de l’accueil pour changer d’onglet. Les bords restent réservés à iOS.",
            "Glissez le + vers le haut pour une dépense. Maintenez-le pour choisir Dépense, Revenu ou Virement.",
            "Maintenez une opération pour son aperçu, ou balayez-la vers la gauche pour ses actions.",
            "Maintenez une carte de compte pour ses raccourcis.",
            "Tirez l’en-tête d’un panneau vers le bas pour le fermer. Votre brouillon reste conservé.",
            "Touchez l’onglet actif du menu pour remonter. Sur Opérations, deux appuis rapprochés ouvrent la recherche.",
          ].map((text) => (
            <p key={text} className="ios-row ios-static ios-note">
              {text}
            </p>
          ))}
        </SettingsGroup>
      </SettingsSubpage>
    );

  if (view === "data")
    return (
      <SettingsSubpage title="Vos données" onBack={back}>
        <SettingsGroup
          title="Sauvegarder"
          footer="Un fichier sur votre appareil, à garder où vous voulez. Le CSV s’ouvre dans Numbers ou Excel."
        >
          {demo ? (
            <SettingsRow
              icon={<Download size={19} aria-hidden="true" />}
              label="Télécharger une sauvegarde"
              value="JSON"
              chevron={false}
              tone="action"
              onClick={() =>
                downloadFile(JSON.stringify(b, null, 2), `pecule-sauvegarde-${today}.json`, "application/json")
              }
            />
          ) : (
            <SettingsRow
              icon={<Download size={19} aria-hidden="true" />}
              label="Télécharger une sauvegarde"
              value="JSON"
              chevron={false}
              tone="action"
              href="/api/budget/export"
              download
            />
          )}
          <SettingsRow
            icon={<FileSpreadsheet size={19} aria-hidden="true" />}
            label="Exporter mes opérations"
            value="CSV"
            chevron={false}
            tone="action"
            onClick={exportCSV}
          />
        </SettingsGroup>
        <SettingsGroup
          title="Revenir en arrière"
          footer="Chacun demande une confirmation avant de remplacer quoi que ce soit."
        >
          <SettingsRow
            icon={<Upload size={19} aria-hidden="true" />}
            label="Restaurer une sauvegarde"
            chevron={false}
            tone="action"
            onClick={() => restoreInput.current?.click()}
          />
          {renamed > 0 && (
            <SettingsRow
              icon={<Undo2 size={19} aria-hidden="true" />}
              label="Remettre les libellés de la banque"
              chevron={false}
              tone="action"
              onClick={() =>
                confirmRestore(
                  "Remettre les libellés de la banque ?",
                  `${renamed} opération${plural} et récurrence${plural} reprendront le libellé exact de votre banque. Les noms mémorisés pour les prochains imports sont conservés.`,
                  restoreBankLabels(b),
                  "Libellés de la banque remis.",
                )
              }
            />
          )}
        </SettingsGroup>
        {restoreFile}
        {!demo && (
          <div className="ios-embedded ios-versions">
            <BudgetVersions
              onError={setToast}
              onRestore={(restored, savedAt) =>
                confirmRestore(
                  "Restaurer cette version ?",
                  `Votre budget reviendra à son état du ${savedAt}. La version actuelle restera disponible dans les versions précédentes.`,
                  restored,
                  "La version a été restaurée.",
                )
              }
            />
          </div>
        )}
        <SettingsGroup title="Démonstration">
          <SettingsRow
            icon={<Sparkles size={19} aria-hidden="true" />}
            label="Explorer la démonstration"
            chevron={false}
            tone="action"
            onClick={() => {
              drafts?.clearAll();
              onExploreDemo();
            }}
          />
          {demo && (
            <SettingsRow
              icon={<ArrowRight size={19} aria-hidden="true" />}
              label={hasBudget ? "Retrouver mon budget" : "Créer mon budget personnel"}
              chevron={false}
              tone="action"
              onClick={() => (hasBudget ? void load() : open({ type: "start" }))}
            />
          )}
        </SettingsGroup>
        <p className="ios-trust">
          <ShieldCheck size={20} aria-hidden="true" />
          {demo
            ? "Vous explorez la démonstration. Aucune donnée de cette démo n’est enregistrée sur votre compte."
            : "Vos données vous appartiennent. Elles sont enregistrées sur votre compte, synchronisées entre vos appareils, et ne sont partagées avec personne."}
        </p>
      </SettingsSubpage>
    );

  const themeLabel = theme === "light" ? "Clair" : theme === "dark" ? "Sombre" : "Automatique";
  const colorLabel = appearanceChoices.find((c) => c.id === palette)?.label ?? "Cuivre";
  return (
    <div className="settings-workspace ios-settings">
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <SettingsGroup>
        {user ? (
          <SettingsRow
            icon={
              <span className="ios-avatar" aria-hidden="true">
                {(firstName || user.email).charAt(0).toUpperCase()}
              </span>
            }
            label={firstName || "Votre prénom"}
            detail={user.email}
            onClick={() => go("account")}
          />
        ) : (
          <SettingsRow
            icon={
              <span className="ios-avatar" aria-hidden="true">
                <LogIn size={22} />
              </span>
            }
            label="Me connecter"
            detail="Pour retrouver vos données sur vos appareils"
            href="/sign-in"
          />
        )}
        {user && !demo && (
          <SettingsRow
            icon={<RowIcon icon={ScanFace} color="#2f6f5e" />}
            label="Sécurité"
            detail="Face ID, verrouillage, mot de passe"
            onClick={() => go("security")}
          />
        )}
      </SettingsGroup>

      <SettingsGroup title="Apparence">
        <SettingsRow
          icon={<RowIcon icon={Sun} color="#3d4a5c" />}
          label="Thème"
          value={themeLabel}
          onClick={() => go("appearance")}
        />
        <SettingsRow
          icon={<RowIcon icon={Palette} color="#9a5126" />}
          label="Couleur"
          value={colorLabel}
          onClick={() => go("appearance")}
        />
      </SettingsGroup>

      <SettingsGroup title="Mon budget">
        <SettingsRow
          icon={<RowIcon icon={CalendarRange} color="#2a55c9" />}
          label="Calculer jusqu’à"
          value={b.settings.horizon === "salary" ? "Mon salaire" : "Fin du mois"}
          onClick={() => go("budget")}
        />
        <SettingsRow
          icon={<RowIcon icon={ShieldCheck} color="#1f7a4d" />}
          label="Réserve en plus"
          value={m(b.settings.reserve, b.settings.reserve % 100 !== 0)}
          onClick={() => go("budget")}
        />
        <SettingsRow
          icon={<RowIcon icon={Gauge} color="#a8521a" />}
          label="Seuil de confort"
          value={`${m(b.settings.dailyComfortCents ?? 1000, (b.settings.dailyComfortCents ?? 1000) % 100 !== 0)} / jour`}
          onClick={() => go("budget")}
        />
        <SettingsRow
          icon={<RowIcon icon={Tag} color="#6d45b8" />}
          label="Catégories"
          value={
            limits + rules
              ? `${limits} seuil${limits > 1 ? "s" : ""} · ${rules} règle${rules > 1 ? "s" : ""}`
              : undefined
          }
          onClick={() => go("categories")}
        />
      </SettingsGroup>

      <SettingsGroup
        title="Récurrences et opérations"
        footer={
          waiting
            ? `${waiting} libellé${waiting > 1 ? "s" : ""} de la banque attend${waiting > 1 ? "ent" : ""} un nom plus clair.`
            : undefined
        }
      >
        <SettingsRow
          icon={<RowIcon icon={Repeat} color="#1a6b5f" />}
          label="Quand les compter"
          value={b.settings.pastRecurrences === "statement" ? "Sur le relevé" : "Dès leur date"}
          onClick={() => go("recurrences")}
        />
        <SettingsRow
          icon={<RowIcon icon={Flag} color="#a8324a" />}
          label="Jours fériés"
          value={b.settings.holidayCalendar === "FR" ? "France" : "Aucun"}
          onClick={() => go("recurrences")}
        />
        <SettingsRow
          icon={<RowIcon icon={Type} color="#44546a" />}
          label="Noms lisibles"
          value={waiting ? undefined : "Tous lisibles"}
          badge={waiting}
          onClick={() =>
            waiting ? open({ type: "readable-names" }) : setToast("Tous vos libellés sont lisibles.", true, "settings")
          }
        />
      </SettingsGroup>

      <SettingsGroup title="Sur cet appareil">
        {user && !demo && (
          <SettingsRow icon={<RowIcon icon={Zap} color="#9a5126" />} label="Ouverture" onClick={() => go("opening")} />
        )}
        <SettingsRow
          icon={<RowIcon icon={Bell} color="#c2412c" />}
          label="Rappel du soir"
          onClick={() => go("reminder")}
        />
        <SettingsRow
          icon={<RowIcon icon={Cloud} color="#2f6f9f" />}
          label="Saisie hors connexion"
          value={!demo && offlinePrepared ? "Prête" : undefined}
          onClick={() => go("offline")}
        />
        <SettingsRow
          icon={<RowIcon icon={Hand} color="#6b5b4e" />}
          label="Gestes et raccourcis"
          onClick={() => go("gestures")}
        />
        <SettingsRow
          icon={<RowIcon icon={Smartphone} color="#2e7d32" />}
          label="Installer sur l’écran d’accueil"
          onClick={() => open({ type: "install" })}
        />
      </SettingsGroup>

      <SettingsGroup
        title="Vos données"
        footer={
          demo
            ? "Vous explorez la démonstration : rien n’est enregistré sur votre compte."
            : "Vos données sont sur votre compte, synchronisées entre vos appareils, et ne sont partagées avec personne."
        }
      >
        <SettingsRow
          icon={<RowIcon icon={Download} color="#4a5568" />}
          label="Sauvegarder et exporter"
          onClick={() => go("data")}
        />
      </SettingsGroup>

      {user && (
        <SettingsGroup>
          <SettingsRow label="Se déconnecter" href="/sign-out" chevron={false} tone="danger" />
        </SettingsGroup>
      )}

      <p className="ios-version">
        <span>pécule.</span>
        Version 1.0
      </p>
    </div>
  );
}
