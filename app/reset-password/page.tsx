"use client";
import { isLeakedPassword, LEAKED_PASSWORD } from "../../lib/devices";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { authClient } from "../../lib/auth-client";
export default function ResetPassword() {
  const token = useRef(""),
    lock = useRef(false),
    feedback = useRef<HTMLDivElement>(null);
  const [valid, setValid] = useState<boolean | null>(null),
    [visible, setVisible] = useState(false),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    token.current = query.get("token") ?? "";
    setValid(!!token.current && !query.has("error"));
    history.replaceState(null, "", "/reset-password");
  }, []);
  function fail(message: string) {
    setError(message);
    requestAnimationFrame(() => feedback.current?.focus());
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !valid) return;
    const form = event.currentTarget;
    const data = new FormData(form),
      password = String(data.get("password") ?? "");
    if (password.length < 12 || password.length > 128)
      return fail("Choisissez un mot de passe de 12 à 128 caractères.");
    if (password !== data.get("confirmation")) return fail("Les deux mots de passe doivent être identiques.");
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await authClient.resetPassword({ token: token.current, newPassword: password });
      if (result.error) {
        if (isLeakedPassword(result.error)) fail(LEAKED_PASSWORD);
        else if (result.error.status === 429) fail("Trop de tentatives. Patientez avant de réessayer.");
        else fail("Ce lien n’a pas pu être utilisé. Il a peut-être expiré ou a déjà servi. Demandez un nouveau lien.");
        return;
      }
      token.current = "";
      form.reset();
      setDone(true);
    } catch {
      fail("Impossible de joindre Pécule. Vos champs sont conservés ; réessayez.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <main className="auth-shell">
      <section className="card auth-card">
        <Link className="brand" href="/">
          pecule.
        </Link>
        <h1>Un nouveau mot de passe.</h1>
        {valid === null ? (
          <p role="status">Vérification du lien…</p>
        ) : done ? (
          <div role="status">
            <p>Votre mot de passe est modifié. Reconnectez-vous sur vos appareils avec le nouveau mot de passe.</p>
            <a className="primary full-width" href="/sign-in">
              Me connecter
            </a>
          </div>
        ) : !valid ? (
          <p>Ce lien est absent ou a expiré. Demandez un nouveau lien de réinitialisation.</p>
        ) : (
          <form noValidate onSubmit={submit} aria-busy={busy}>
            <label className="field">
              <span>Nouveau mot de passe</span>
              <input
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                disabled={busy}
                aria-describedby="password-hint reset-feedback"
              />
              <small id="password-hint">12 à 128 caractères. Vous pouvez utiliser une phrase.</small>
            </label>
            <label className="field">
              <span>Confirmer le mot de passe</span>
              <input
                name="confirmation"
                type={visible ? "text" : "password"}
                autoComplete="new-password"
                required
                maxLength={128}
                disabled={busy}
                aria-describedby="reset-feedback"
              />
            </label>
            <button className="auth-link" type="button" aria-pressed={visible} onClick={() => setVisible(!visible)}>
              {visible ? "Masquer les mots de passe" : "Afficher les mots de passe"}
            </button>
            <div className="auth-feedback" id="reset-feedback">
              {error && (
                <div className="form-error" role="alert" tabIndex={-1} ref={feedback}>
                  {error}
                </div>
              )}
            </div>
            <button type="submit" className="primary full-width" disabled={busy}>
              {busy ? "Enregistrement…" : "Changer mon mot de passe"}
            </button>
          </form>
        )}
        {!done && (
          <a className="auth-link" href="/forgot-password">
            Demander un nouveau lien
          </a>
        )}
      </section>
    </main>
  );
}
