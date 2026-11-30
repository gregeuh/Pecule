"use client";
import InfoNote from "./info-note";
import type { CSSProperties } from "react";
import { ArrowLeftRight, ChevronRight, LockKeyhole, Pencil, Trash2 } from "lucide-react";
import { accountBalance, type Budget } from "../lib/budget";
import { accountKind, walletColor, walletInk } from "../lib/wallet-presentation";
import AccountActivity from "./account-activity";
import AccountVerification from "./account-verification";
import type { Modal } from "./budget-modal";

export type AccountsPageProps = {
  budget: Budget;
  /** Totals from overview(): current accounts and savings. */
  o: { total: number; saved: number };
  today: string;
  hidden: boolean;
  busy: boolean;
  /** Amount formatter that honours the privacy mode. */
  m: (n: number, decimals?: boolean, signed?: boolean) => string;
  open: (modal: Modal) => void;
  setToast: (message: string) => void;
  /** Opens Opérations filtered on this account for the current month. */
  onShowOperations: (accountId: string) => void;
  onRemoveAccount: (accountId: string) => void;
};

/** Mes comptes: balances, account cards, activity, verification and editing. */
export default function AccountsPage({
  budget: b,
  o,
  today,
  hidden,
  busy,
  m,
  open,
  setToast,
  onShowOperations,
  onRemoveAccount,
}: AccountsPageProps) {
  return (
    <>
      <section className="accounts-total">
        <span>Tous vos comptes</span>
        <strong>{m(o.total + o.saved)}</strong>
        <p>
          dont <b>{m(o.total)}</b> disponibles · <b>{m(o.saved)}</b> à l’abri
        </p>
      </section>
      <div className="accounts-actions ios-plate">
        <button
          type="button"
          className="ios-row ios-row-lead"
          onClick={() =>
            b.accounts.length >= 2
              ? open({ type: "transfer" })
              : setToast("Ajoutez un deuxième compte pour enregistrer un virement.")
          }
        >
          <span className="ios-icon" style={{ background: "#2e9e62" }} aria-hidden="true">
            <ArrowLeftRight size={17} strokeWidth={2.2} />
          </span>
          <span className="ios-label">Virement entre comptes</span>
          <ChevronRight className="ios-chevron" size={17} aria-hidden="true" />
        </button>
      </div>
      <div className="account-grid">
        {b.accounts.map((a) => (
          <article className="card account-card" key={a.id}>
            <div
              className="account-card-face"
              style={{ "--face": walletColor(a.color), "--face-ink": walletInk(a.color) } as CSSProperties}
            >
              <div className="account-card-top">
                <span>
                  <h3>{a.name}</h3>
                  <span className="account-kind">
                    {accountKind(a)}
                    {a.bank ? ` · ${a.bank}` : ""}
                  </span>
                </span>
                <button
                  type="button"
                  className="account-face-edit"
                  aria-label={`Modifier ${a.name}`}
                  onClick={() => open({ type: "account", item: a })}
                >
                  <Pencil size={15} aria-hidden="true" />
                  Modifier
                </button>
              </div>
              <div className="account-balance">{m(accountBalance(b, a.id, today))}</div>
            </div>
            <div className="account-card-tools">
              <AccountVerification
                budget={b}
                accountId={a.id}
                today={today}
                saving={busy}
                onVerify={() => open({ type: "reconcile", accountId: a.id })}
              />
              <AccountActivity
                budget={b}
                accountId={a.id}
                today={today}
                hidden={hidden}
                onTransaction={(t) => open({ type: "transaction", item: t })}
                onUpcoming={(t) => {
                  const rule = b.rules.find((r) => r.id === t.ruleId);
                  open(rule ? { type: "rule", item: rule } : { type: "transaction", item: t });
                }}
                onAll={() => {
                  onShowOperations(a.id);
                }}
              />
              <div className="account-card-buttons">
                <button
                  type="button"
                  className="secondary balance-adjust-trigger"
                  aria-label={`Ajuster le solde de ${a.name}`}
                  disabled={busy}
                  onClick={() => open({ type: "balance", accountId: a.id })}
                >
                  <Pencil size={15} />
                  Ajuster le solde
                </button>
                <button
                  type="button"
                  className="destructive-action"
                  aria-label={`Supprimer ${a.name}`}
                  onClick={() => onRemoveAccount(a.id)}
                >
                  <Trash2 size={15} />
                  Supprimer
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <InfoNote title="Chacun ses comptes, chacun son espace." icon={LockKeyhole}>
        <p>
          Vos comptes sont liés à votre connexion personnelle. Ajouter un compte ici ne crée pas de connexion avec votre
          banque.
        </p>
      </InfoNote>
    </>
  );
}
