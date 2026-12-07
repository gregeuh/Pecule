"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, KeyRound, Laptop, Lock, ScanFace, Smartphone } from "lucide-react";
import { authClient } from "../lib/auth-client";
import { deviceLabel, failureGroups, methodLabel, whenLabel, type SignInRow } from "../lib/devices";
import { deactivateOfflineProfile } from "../lib/offline-store";
import type { Budget } from "../lib/budget";
import { faceIdOnDevice, forgetFaceIdOnDevice } from "./face-id";
import { SettingsGroup, SettingsRow } from "./settings-list";

const noSubscription = () => () => {};
const useMounted = () =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

/**
 * Hides the amounts as soon as Pécule leaves the screen, so the miniature the iPhone keeps in the
 * app switcher shows no balance. Set on the page itself, without waiting for React, so it is there
 * before the system takes its picture.
 */
export function PrivacyShade() {
  const mounted = useMounted();
  useEffect(() => {
    const root = document.documentElement;
    const away = () => root.setAttribute("data-away", "");
    const back = () => root.removeAttribute("data-away");
    const onVisibility = () => (document.visibilityState === "hidden" ? away() : back());
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", away);
    window.addEventListener("pageshow", back);
    return () => {
      back();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", away);
      window.removeEventListener("pageshow", back);
    };
  }, []);
  if (!mounted) return null;
  return createPortal(
    <div className="privacy-shade" aria-hidden="true">
      <span className="privacy-shade-brand">
        pécule<span className="brand-dot">.</span>
      </span>
      <small>Montants cachés</small>
    </div>,
    document.body,
  );
}

type Session = { token: string; userAgent?: string | null; updatedAt: string | Date; createdAt: string | Date };
const deviceIcon = (label: string) =>
  /iPhone|Android/.test(label) ? Smartphone : /Mac|PC|Linux|Chromebook/.test(label) ? Laptop : KeyRound;

/** Réglages › Sécurité › Appareils connectés: every open session, each one can be closed. */
export function DevicesPage({ setToast }: { setToast: (message: string, success?: boolean) => void }) {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [current, setCurrent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const show = useCallback(
    (
      list: Awaited<ReturnType<typeof authClient.listSessions>> | null,
      mine: Awaited<ReturnType<typeof authClient.getSession>> | null,
    ) => {
      if (!list || list.error || !list.data) {
        setSessions([]);
        setError("La liste des appareils n’a pas pu être chargée.");
        return;
      }
      setCurrent(mine?.data?.session.token ?? "");
      setSessions(list.data as Session[]);
    },
    [],
  );
  const load = useCallback(
    () =>
      Promise.all([authClient.listSessions().catch(() => null), authClient.getSession().catch(() => null)]).then(
        ([list, mine]) => show(list, mine),
      ),
    [show],
  );
  useEffect(() => {
    let active = true;
    Promise.all([authClient.listSessions().catch(() => null), authClient.getSession().catch(() => null)]).then(
      ([list, mine]) => active && show(list, mine),
    );
    return () => {
      active = false;
    };
  }, [show]);
  const here = sessions?.find((s) => s.token === current);
  const others = (sessions ?? [])
    .filter((s) => s.token !== current)
    .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  const run = async (action: () => Promise<{ error?: unknown } | null>, message: string) => {
    setBusy(true);
    setError("");
    const result = await action().catch(() => null);
    setBusy(false);
    if (!result || result.error) return setError("L’appareil n’a pas pu être déconnecté. Réessayez.");
    setToast(message, true);
    void load();
  };
  return (
    <>
      <p className="security-intro">
        Les endroits où votre compte est ouvert en ce moment. Un appareil que vous ne reconnaissez pas ? Déconnectez-le,
        puis changez votre mot de passe.
      </p>
      <SettingsGroup title="Cet appareil">
        <div className="ios-row ios-static ios-row-lead security-key">
          <span className="security-key-icon" aria-hidden="true">
            <Smartphone size={19} />
          </span>
          <span className="ios-label">
            {here ? deviceLabel(here.userAgent) : sessions ? "Cet appareil" : "Chargement…"}
            <small className="security-here">Vous êtes ici</small>
          </span>
        </div>
      </SettingsGroup>
      <SettingsGroup title="Autres appareils">
        {sessions && !others.length && (
          <div className="ios-row ios-static">
            <span className="ios-label">Aucun autre appareil. Votre compte n’est ouvert qu’ici.</span>
          </div>
        )}
        {others.map((s) => {
          const label = deviceLabel(s.userAgent);
          const Icon = deviceIcon(label);
          return (
            <div className="ios-row ios-static ios-row-lead security-key" key={s.token}>
              <span className="security-key-icon" aria-hidden="true">
                <Icon size={19} />
              </span>
              <span className="ios-label">
                {label}
                <small>Actif {whenLabel(s.updatedAt, new Date(), true)}</small>
              </span>
              <button
                type="button"
                className="security-remove"
                disabled={busy}
                aria-label={`Déconnecter ${label}`}
                onClick={() => run(() => authClient.revokeSession({ token: s.token }), `${label} est déconnecté.`)}
              >
                Déconnecter
              </button>
            </div>
          );
        })}
      </SettingsGroup>
      {error && (
        <p className="form-error security-error" role="alert">
          {error}
        </p>
      )}
      {others.length > 0 && (
        <SettingsGroup>
          <button
            type="button"
            className="ios-row ios-row-danger"
            disabled={busy}
            onClick={() => run(() => authClient.revokeOtherSessions(), "Tous les autres appareils sont déconnectés.")}
          >
            <span className="ios-label">Déconnecter tous les autres appareils</span>
          </button>
        </SettingsGroup>
      )}
    </>
  );
}

const methodIcon = (method: string) => (method === "faceid" ? ScanFace : Lock);

/** Réglages › Sécurité › Dernières connexions: 90 days, refused attempts apart. */
export function HistoryPage({ onDevices }: { onDevices: () => void }) {
  const [rows, setRows] = useState<SignInRow[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/security/sign-ins", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((data: { signIns: SignInRow[] }) => active && setRows(data.signIns))
      .catch(() => {
        if (!active) return;
        setRows([]);
        setError("L’historique n’a pas pu être chargé.");
      });
    return () => {
      active = false;
    };
  }, []);
  const now = new Date();
  const successes = (rows ?? []).filter((r) => r.ok);
  const failures = failureGroups(rows ?? []);
  const place = (r: { city: string }) => (r.city ? ` · ${r.city}` : "");
  return (
    <>
      <div className="security-callout">
        <strong>Une connexion que vous ne reconnaissez pas ?</strong>
        <span>Déconnectez tous les autres appareils, puis changez votre mot de passe.</span>
        <button type="button" className="security-callout-link" onClick={onDevices}>
          Voir mes appareils connectés
        </button>
      </div>
      {error && (
        <p className="form-error security-error" role="alert">
          {error}
        </p>
      )}
      <SettingsGroup title="Connexions">
        {rows === null ? (
          <div className="ios-row ios-static">
            <span className="ios-label">Chargement…</span>
          </div>
        ) : !successes.length ? (
          <div className="ios-row ios-static">
            <span className="ios-label">Aucune connexion enregistrée pour l’instant.</span>
          </div>
        ) : (
          successes.slice(0, 30).map((r, i) => {
            const Icon = methodIcon(r.method);
            return (
              <div className="ios-row ios-static ios-row-lead security-key" key={`${r.at}-${i}`}>
                <span className="security-key-icon" aria-hidden="true">
                  <Icon size={19} />
                </span>
                <span className="ios-label">
                  {r.device.split(" · ")[0]} · {methodLabel[r.method] ?? r.method}
                  <small>
                    {whenLabel(r.at, now)}
                    {place(r)}
                  </small>
                </span>
              </div>
            );
          })
        )}
      </SettingsGroup>
      {failures.length > 0 && (
        <SettingsGroup title="Tentatives refusées">
          {failures.map((f) => (
            <div className="ios-row ios-static ios-row-lead security-key" key={`${f.at}-${f.device}`}>
              <span className="security-key-icon security-key-alert" aria-hidden="true">
                <AlertCircle size={19} />
              </span>
              <span className="ios-label">
                {f.count === 1 ? "1 mot de passe erroné" : `${f.count} mots de passe erronés`}
                <small>
                  {whenLabel(f.at, now)} · {f.device.split(" · ")[0]}
                  {place(f)}
                </small>
              </span>
            </div>
          ))}
        </SettingsGroup>
      )}
      <p className="security-note">
        Pécule garde 90 jours d’historique. La ville est déduite de la connexion internet : elle peut être
        approximative.
      </p>
    </>
  );
}

/** « E-mail à chaque nouvel appareil », saved on the account so it holds on every device. */
export function SecurityEmailsToggle() {
  const [on, setOn] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  // Only where Pécule can send e-mails (the same service as « Mot de passe oublié »).
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/auth-options")
      .then((r) => r.json())
      .then((data: { passwordReset?: boolean }) => active && setAvailable(data.passwordReset === true))
      .catch(() => {});
    authClient
      .getSession()
      .then(
        (r) =>
          active && setOn((r.data?.user as { securityEmails?: boolean | null } | undefined)?.securityEmails !== false),
      )
      .catch(() => active && setOn(true));
    return () => {
      active = false;
    };
  }, []);
  if (!available) return null;
  return (
    <>
      <label className="ios-row ios-toggle">
        <span className="ios-label">
          E-mail à chaque nouvel appareil
          <small>Sans lien ni montant, pour repérer une connexion qui n’est pas la vôtre</small>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={on ?? true}
          disabled={on === null}
          onChange={async (e) => {
            const next = e.currentTarget.checked;
            setOn(next);
            setError("");
            const result = await authClient
              .updateUser({ securityEmails: next } as Parameters<typeof authClient.updateUser>[0])
              .catch(() => null);
            if (!result || result.error) {
              setOn(!next);
              setError("Le réglage n’a pas pu être enregistré.");
            }
          }}
        />
      </label>
      {error && (
        <p className="form-error security-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

/** Mon compte › Supprimer mon compte: what goes, a copy first, then Face ID or the password. */
export function DeleteAccountPage({ budget }: { budget: Budget }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const faceId = useSyncExternalStore(noSubscription, faceIdOnDevice, () => false);
  const counts = [
    `${budget.accounts.length} compte${budget.accounts.length > 1 ? "s" : ""}`,
    `${budget.transactions.length} opération${budget.transactions.length > 1 ? "s" : ""}`,
    `${budget.rules.length} récurrence${budget.rules.length > 1 ? "s" : ""}`,
    `${budget.goals.length} objectif${budget.goals.length > 1 ? "s" : ""}`,
  ].join(", ");
  async function remove() {
    if (!sure || busy) return;
    setBusy(true);
    setError("");
    try {
      if (faceId && !password) {
        // Face ID proves it is you and starts a fresh session, which deletion asks for.
        const check = await authClient.signIn.passkey();
        if (check.error) {
          setBusy(false);
          if (!/CANCELLED|ABORTED|NotAllowed/i.test("code" in check.error ? String(check.error.code) : ""))
            setError("Face ID n’a pas reconnu ce compte. Utilisez votre mot de passe ci-dessous.");
          return;
        }
      }
      const result = await authClient.deleteUser(password ? { password } : {});
      if (result.error) {
        setBusy(false);
        const code = result.error.code ?? "";
        setError(
          code === "INVALID_PASSWORD"
            ? "Ce mot de passe ne correspond pas."
            : code === "SESSION_NOT_FRESH" || code === "SESSION_EXPIRED"
              ? "Par sécurité, confirmez avec votre mot de passe, ou reconnectez-vous puis revenez ici."
              : code === "CREDENTIAL_ACCOUNT_NOT_FOUND"
                ? "Votre compte n’a pas de mot de passe : reconnectez-vous avec Google, puis revenez ici."
                : "Le compte n’a pas pu être supprimé. Réessayez dans un instant.",
        );
        return;
      }
      forgetFaceIdOnDevice();
      await deactivateOfflineProfile().catch(() => {});
      window.location.assign(new URL("/compte-supprime", window.location.origin).href);
    } catch {
      setBusy(false);
      setError("Impossible de joindre Pécule. Vérifiez votre connexion puis réessayez.");
    }
  }
  return (
    <>
      <div className="security-callout security-delete-list">
        <strong>Ce qui sera effacé, pour de bon</strong>
        <ul>
          <li>Votre budget : {counts}</li>
          <li>Les versions enregistrées, les rappels et l’historique des connexions</li>
          <li>Votre adresse e-mail, votre mot de passe et vos clés Face ID</li>
        </ul>
        <span>Rien n’est gardé ailleurs : Pécule ne pourra rien récupérer ensuite.</span>
      </div>
      <SettingsGroup footer="Un fichier que vous pourrez réimporter plus tard, ou ouvrir dans un éditeur de texte.">
        <SettingsRow
          label="Télécharger mes données d’abord"
          href="/api/budget/export"
          download
          tone="action"
          chevron={false}
        />
      </SettingsGroup>
      <label className="security-confirm">
        <input type="checkbox" checked={sure} disabled={busy} onChange={(e) => setSure(e.currentTarget.checked)} />
        <span>Je comprends que mon budget et mon compte seront supprimés définitivement.</span>
      </label>
      {(!faceId || error) && (
        <label className="field security-delete-password">
          <span>Mot de passe{faceId ? " (au lieu de Face ID)" : ""}</span>
          <input
            type="password"
            autoComplete="current-password"
            maxLength={128}
            value={password}
            disabled={busy}
            onChange={(e) => setPassword(e.currentTarget.value)}
          />
          <small>Sans mot de passe (compte Google), une connexion de moins d’un jour suffit.</small>
        </label>
      )}
      {error && (
        <p className="form-error security-error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="full-width security-delete" disabled={!sure || busy} onClick={remove}>
        {busy ? "Suppression…" : faceId && !password ? "Supprimer avec Face ID" : "Supprimer mon compte"}
      </button>
    </>
  );
}
