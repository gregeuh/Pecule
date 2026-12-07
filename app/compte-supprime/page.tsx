import Link from "next/link";

export const metadata = { title: "Compte supprimé · Pécule" };

/** Where Pécule lands once an account is deleted: no session, nothing left to load. */
export default function AccountDeleted() {
  return (
    <main className="auth-shell">
      <section className="card auth-card" aria-labelledby="deleted-title">
        <span className="brand">
          pecule<span className="brand-dot">.</span>
        </span>
        <h1 id="deleted-title">Votre compte est supprimé</h1>
        <p>Votre budget, vos réglages et votre adresse e-mail ont été effacés. Pécule n’en garde aucune copie.</p>
        <Link className="primary full-width auth-button-link" href="/">
          Découvrir la démonstration
        </Link>
      </section>
    </main>
  );
}
