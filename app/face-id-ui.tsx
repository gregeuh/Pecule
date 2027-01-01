"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { KeyRound, Laptop, Smartphone } from "lucide-react";
import { authClient } from "../lib/auth-client";
import { isLeakedPassword, LEAKED_PASSWORD } from "../lib/devices";
import {
  biometryName,
  enableFaceId,
  faceIdOnDevice,
  hiddenAt,
  LOCK_DELAYS,
  lockDue,
  markFaceIdOffered,
  readLock,
  rememberFaceIdOnDevice,
  rememberHidden,
  signInError,
  writeLock,
  type LockSetting,
} from "./face-id";
import { SettingsChoice, SettingsGroup } from "./settings-list";

/** The Face ID glyph: a face inside four corners. */
export function FaceIdIcon({ size = 24, strokeWidth = 1.8 }: { size?: number; strokeWidth?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      <path d="M9 9v1M15 9v1M12 9v4h-1M9.5 15.5c1.4 1 3.6 1 5 0" />
    </svg>
  );
}

/** « La prochaine fois, entrez avec Face ID ? » — offered once per device after a password sign-in. */
export function FaceIdOffer({ onDone }: { onDone: (message?: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const name = biometryName();
  const device = /iPhone/.test(typeof navigator === "undefined" ? "" : navigator.userAgent)
    ? "cet iPhone"
    : "cet appareil";
  return (
    <div className="face-id-offer">
      <span className="face-id-badge">
        <FaceIdIcon size={40} strokeWidth={1.6} />
      </span>
      <p>
        Plus besoin de taper votre mot de passe sur {device}. La clé reste dans votre trousseau : Pécule ne la voit
        jamais, et un faux site ne peut pas s’en servir.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className="primary full-width"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          const message = await enableFaceId().catch(
            () => "Face ID n’a pas pu être activé. Réessayez dans un instant.",
          );
          setBusy(false);
          if (message) setError(message);
          else if (faceIdOnDevice()) onDone(`${name} est activé sur cet appareil.`);
        }}
      >
        {busy ? "Activation…" : `Activer ${name}`}
      </button>
      <button
        type="button"
        className="secondary full-width"
        disabled={busy}
        onClick={() => {
          markFaceIdOffered();
          onDone();
        }}
      >
        Pas maintenant
      </button>
      <small>Toujours possible plus tard dans Réglages › Sécurité.</small>
    </div>
  );
}

type Passkey = { id: string; name?: string | null; createdAt: string | Date };
const created = (date: string | Date) =>
  new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

/** Réglages › Sécurité: Face ID keys, the lock on return, the password. */
export function SecuritySettings({
  setToast,
  children,
}: {
  setToast: (message: string, success?: boolean) => void;
  /** Groups shown between the lock and the password. */
  children?: ReactNode;
}) {
  const [keys, setKeys] = useState<Passkey[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // This page only opens after a tap, never on the server render.
  const [onDevice, setOnDevice] = useState(faceIdOnDevice);
  const [lock, setLock] = useState<LockSetting>(readLock);
  const name = biometryName();
  const show = useCallback((result: Awaited<ReturnType<typeof authClient.passkey.listUserPasskeys>> | null) => {
    if (!result || result.error) {
      setKeys([]);
      setError("La liste des appareils n’a pas pu être chargée.");
      return;
    }
    const list = (result.data ?? []) as Passkey[];
    setKeys(list);
    // A key removed from another device leaves nothing to unlock with here.
    if (!list.length && faceIdOnDevice()) {
      rememberFaceIdOnDevice(false);
      writeLock({ ...readLock(), on: false });
      setLock((l) => ({ ...l, on: false }));
      setOnDevice(false);
    }
  }, []);
  const refresh = useCallback(
    () =>
      authClient.passkey
        .listUserPasskeys()
        .catch(() => null)
        .then(show),
    [show],
  );
  useEffect(() => {
    let active = true;
    authClient.passkey
      .listUserPasskeys()
      .catch(() => null)
      .then((result) => active && show(result));
    return () => {
      active = false;
    };
  }, [show]);
  const changeLock = (next: LockSetting) => {
    setLock(next);
    writeLock(next);
  };
  return (
    <>
      <SettingsGroup
        title="Face ID et Touch ID"
        footer="Une clé enregistrée sur l’iPhone passe aussi sur vos autres appareils Apple, par le trousseau iCloud."
      >
        {keys === null ? (
          <div className="ios-row ios-static">
            <span className="ios-label">Chargement…</span>
          </div>
        ) : (
          keys.map((key) => {
            const Icon = /Mac|PC/.test(key.name ?? "")
              ? Laptop
              : /iPhone|iPad|Android/.test(key.name ?? "")
                ? Smartphone
                : KeyRound;
            return (
              <div className="ios-row ios-static ios-row-lead security-key" key={key.id}>
                <span className="security-key-icon" aria-hidden="true">
                  <Icon size={19} />
                </span>
                <span className="ios-label">
                  {key.name || "Clé d’accès"}
                  <small>Créée le {created(key.createdAt)}</small>
                </span>
                <button
                  type="button"
                  className="security-remove"
                  disabled={busy}
                  aria-label={`Retirer ${key.name || "cette clé"}`}
                  onClick={async () => {
                    if (
                      !window.confirm(
                        `Retirer « ${key.name || "Clé d’accès"} » ? Il faudra le mot de passe sur cet appareil.`,
                      )
                    )
                      return;
                    setBusy(true);
                    setError("");
                    const result = await authClient.passkey.deletePasskey({ id: key.id }).catch(() => null);
                    setBusy(false);
                    if (!result || result.error) return setError("La clé n’a pas pu être retirée. Réessayez.");
                    if (keys.length === 1) {
                      rememberFaceIdOnDevice(false);
                      changeLock({ ...lock, on: false });
                      setOnDevice(false);
                    }
                    setToast("Clé retirée.", true);
                    void refresh();
                  }}
                >
                  Retirer
                </button>
              </div>
            );
          })
        )}
        <button
          type="button"
          className="ios-row ios-row-action security-add"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            const message = await enableFaceId().catch(
              () => "Face ID n’a pas pu être activé. Réessayez dans un instant.",
            );
            setBusy(false);
            if (message) return setError(message);
            if (faceIdOnDevice()) {
              setOnDevice(true);
              setToast(`${name} est activé sur cet appareil.`, true);
            }
            void refresh();
          }}
        >
          <span className="ios-label">{onDevice ? "Ajouter un appareil" : `Activer ${name} sur cet appareil`}</span>
        </button>
      </SettingsGroup>
      {error && (
        <p className="form-error security-error" role="alert">
          {error}
        </p>
      )}

      <SettingsGroup
        title="Verrouillage"
        footer={
          onDevice
            ? "Les montants restent cachés tant que ce n’est pas vous."
            : `Activez d’abord ${name} sur cet appareil pour pouvoir verrouiller Pécule.`
        }
      >
        <label className="ios-row ios-toggle">
          <span className="ios-label">Redemander {name} au retour</span>
          <input
            type="checkbox"
            role="switch"
            checked={lock.on && onDevice}
            disabled={!onDevice}
            onChange={(e) => changeLock({ ...lock, on: e.currentTarget.checked })}
          />
        </label>
      </SettingsGroup>
      {lock.on && onDevice && (
        <SettingsGroup title="Après une absence de" label="Délai avant verrouillage">
          {LOCK_DELAYS.map((d) => (
            <SettingsChoice
              key={d.minutes}
              label={d.label}
              checked={lock.minutes === d.minutes}
              onChoose={() => changeLock({ ...lock, minutes: d.minutes })}
            />
          ))}
        </SettingsGroup>
      )}

      {children}
      <PasswordChange setToast={setToast} />
    </>
  );
}

function PasswordChange({ setToast }: { setToast: (message: string, success?: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get("current") ?? "");
    const newPassword = String(data.get("next") ?? "");
    if (!currentPassword) return setError("Indiquez votre mot de passe actuel.");
    if (newPassword.length < 12 || newPassword.length > 128)
      return setError("Choisissez un nouveau mot de passe de 12 à 128 caractères.");
    if (newPassword !== data.get("confirmation")) return setError("Les deux mots de passe doivent être identiques.");
    setBusy(true);
    setError("");
    const result = await authClient
      .changePassword({ currentPassword, newPassword, revokeOtherSessions: true })
      .catch(() => null);
    setBusy(false);
    if (!result) return setError("Impossible de joindre Pécule. Vérifiez votre connexion puis réessayez.");
    if (result.error)
      return setError(
        isLeakedPassword(result.error)
          ? LEAKED_PASSWORD
          : result.error.status === 429
            ? "Trop de tentatives. Patientez une minute avant de réessayer."
            : "Le mot de passe actuel ne correspond pas. Si vous entrez avec Google, utilisez « Mot de passe oublié » pour en créer un.",
      );
    form.reset();
    setOpen(false);
    setToast("Mot de passe changé. Vos autres appareils devront se reconnecter.", true);
  }
  return (
    <SettingsGroup
      title="Mot de passe"
      footer="Il reste votre secours, par exemple sur un nouveau téléphone. Un mot de passe déjà connu des pirates est refusé."
    >
      {!open ? (
        <button type="button" className="ios-row" onClick={() => setOpen(true)}>
          <span className="ios-label">Changer le mot de passe</span>
        </button>
      ) : (
        <form className="security-password" onSubmit={submit} noValidate aria-busy={busy}>
          <label className="field">
            <span>Mot de passe actuel</span>
            <input name="current" type="password" autoComplete="current-password" maxLength={128} disabled={busy} />
          </label>
          <label className="field">
            <span>Nouveau mot de passe</span>
            <input name="next" type="password" autoComplete="new-password" maxLength={128} disabled={busy} />
            <small>12 caractères minimum. Vous pouvez utiliser une phrase.</small>
          </label>
          <label className="field">
            <span>Confirmer le nouveau mot de passe</span>
            <input name="confirmation" type="password" autoComplete="new-password" maxLength={128} disabled={busy} />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="security-password-actions">
            <button type="button" className="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Annuler
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "Enregistrement…" : "Changer"}
            </button>
          </div>
        </form>
      )}
    </SettingsGroup>
  );
}

/**
 * Hides the app behind « Pécule est verrouillé » when it comes back after the chosen delay.
 * Only on a device where Face ID was activated and the lock switched on.
 */
export function AppLock({ userId }: { userId: string | null }) {
  // Decided on the very first render: the last figures must never flash before Face ID.
  const [locked, setLocked] = useState(
    () => typeof window !== "undefined" && !!userId && faceIdOnDevice() && lockDue(readLock(), hiddenAt()),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [minutes, setMinutes] = useState(() => (typeof window === "undefined" ? 15 : readLock().minutes));
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!userId) return;
    const check = () => {
      const lock = readLock();
      if (faceIdOnDevice() && lockDue(lock, hiddenAt())) {
        setMinutes(lock.minutes);
        setLocked(true);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") rememberHidden();
      else check();
    };
    const onHide = () => rememberHidden();
    check();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onHide);
    };
  }, [userId]);
  useEffect(() => {
    if (!locked) return;
    const others = [...document.body.children].filter((el) => !el.classList.contains("app-lock-portal"));
    others.forEach((el) => el.setAttribute("inert", ""));
    requestAnimationFrame(() => buttonRef.current?.focus());
    return () => others.forEach((el) => el.removeAttribute("inert"));
  }, [locked]);
  if (!locked || typeof document === "undefined") return null;
  const name = biometryName();
  const unlock = async () => {
    setBusy(true);
    setError("");
    const result = await authClient.signIn.passkey().catch(() => null);
    setBusy(false);
    if (!result || result.error) return setError(signInError(result?.error ?? { status: 500 }));
    const signedIn = (result.data as { user?: { id?: string } } | null)?.user?.id;
    if (signedIn && signedIn !== userId) return window.location.assign(new URL("/", window.location.origin).href);
    rememberHidden(Date.now());
    setLocked(false);
  };
  return createPortal(
    <div className="app-lock-portal">
      <section className="app-lock" role="dialog" aria-modal="true" aria-labelledby="app-lock-title">
        <span className="app-lock-brand" aria-hidden="true">
          pécule<span className="brand-dot">.</span>
        </span>
        <div className="app-lock-preview" aria-hidden="true">
          <span>Ce qu’il vous reste jusqu’à la paie</span>
          <strong>•••• €</strong>
          <i />
        </div>
        <div className="app-lock-body">
          <span className="face-id-badge">
            <FaceIdIcon size={40} strokeWidth={1.6} />
          </span>
          <h1 id="app-lock-title">Pécule est verrouillé</h1>
          <p>
            {minutes === 0
              ? "Pécule se verrouille dès que vous le quittez."
              : `Pécule n’a pas été ouvert depuis plus de ${minutes === 60 ? "une heure" : `${minutes} minutes`}.`}{" "}
            Les montants restent cachés jusque-là.
          </p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button ref={buttonRef} type="button" className="primary full-width" disabled={busy} onClick={unlock}>
            <FaceIdIcon size={22} />
            {busy ? "Vérification…" : `Déverrouiller avec ${name}`}
          </button>
          <a className="app-lock-password" href="/sign-out">
            Utiliser le mot de passe
          </a>
        </div>
      </section>
    </div>,
    document.body,
  );
}
