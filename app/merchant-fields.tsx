"use client";
import { readableLabel } from "../lib/readable-label";
import { useFormDraftValue } from "./form-drafts";
import FormOptions from "./form-options";
import AnimatedDetails from "./animated-details";
import { useId, useRef, useState, type ReactNode } from "react";
import { Search, X, RotateCcw, ImageOff, LoaderCircle, Link2 } from "lucide-react";
import {
  brands,
  brandById,
  recognizeBrand,
  normalize,
  suggestCategory,
  searchBrands,
  featuredBrands,
} from "../lib/merchants";
import { categoryIdentity, preferredCategory } from "../lib/category-rules";
import { normalizeIconUrl } from "../lib/icon-url";
import type { Favorite } from "../lib/capture";
import { categories, type CategoryRule } from "../lib/budget";
import CategoryIcon from "./category-icon";

/** The categories offered as one-tap chips in the quick capture, most used first. */
const chipCategories = {
  expense: ["Alimentation", "Restaurants", "Transport", "Shopping", "Loisirs", "Abonnements", "Logement", "Santé", "Autres"],
  income: ["Salaire", "Autres revenus"],
};
export function MerchantIcon({
  label,
  merchantId,
  customIconUrl,
  fallback,
}: {
  label: string;
  merchantId?: string;
  customIconUrl?: string;
  fallback: ReactNode;
}) {
  const [failed, setFailed] = useState("");
  const custom = customIconUrl ? normalizeIconUrl(customIconUrl) : null;
  const brand = merchantId === "none" ? undefined : merchantId ? brandById(merchantId) : recognizeBrand(label);
  const source = custom ?? (brand ? `/brands/${brand.file}` : undefined);
  if (customIconUrl && !custom) return fallback;
  // Native images keep user URLs out of the server-side image optimizer.
  return source && failed !== source ? (
    <span
      className={`merchant-icon ${!custom && brand && "darkTile" in brand && brand.darkTile ? "merchant-icon-dark" : !custom && brand?.lightTile ? "merchant-icon-light" : ""}`}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={source}
        width={28}
        height={28}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(source)}
      />
    </span>
  ) : (
    fallback
  );
}
function CustomIconPreview({ url }: { url: string }) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  return (
    <div className="custom-icon-preview">
      <span className="merchant-icon">
        {status !== "error" ? (
          // eslint-disable-next-line @next/next/no-img-element -- Load directly in the browser with no referrer.
          <img
            src={url}
            width={28}
            height={28}
            alt="Aperçu de l’icône personnalisée"
            referrerPolicy="no-referrer"
            onLoad={() => setStatus("ready")}
            onError={() => setStatus("error")}
          />
        ) : (
          <ImageOff size={20} />
        )}
      </span>
      <p role="status">
        {status === "loading" ? (
          <>
            <LoaderCircle size={15} className="spin" />
            Chargement de l’image…
          </>
        ) : status === "ready" ? (
          "Image chargée. Elle sera conservée à l’enregistrement."
        ) : (
          "Image inaccessible. Vérifiez le lien ; l’icône de catégorie sera affichée en attendant."
        )}
      </p>
    </div>
  );
}
export default function MerchantFields({
  initialLabel = "",
  initialCategory,
  initialMerchantId,
  initialCustomIconUrl,
  direction = "expense",
  categoryRules,
  remember = false,
  compact = false,
  afterLabel,
  optionsLead,
  extraDetails,
  optionsTitle,
  suggestions,
  bankLabel,
  categoryChips = false,
}: {
  /** Quick capture: the category as a row of coloured icons to tap, under the label. */
  categoryChips?: boolean;
  /** The bank's own label behind this operation: shown under the name, with a way back to it. */
  bankLabel?: string;
  suggestions?: (label: string, apply: (favorite: Favorite) => void) => ReactNode;
  afterLabel?: ReactNode;
  /** First fields inside the options, above the category and the logo. */
  optionsLead?: ReactNode;
  extraDetails?: ReactNode;
  optionsTitle?: ReactNode;
  categoryRules?: CategoryRule[];
  remember?: boolean;
  compact?: boolean;
  initialLabel?: string;
  initialCategory?: string;
  initialMerchantId?: string;
  initialCustomIconUrl?: string;
  direction?: string;
}) {
  const draftLabel = useFormDraftValue("label", initialLabel),
    draftCategory = useFormDraftValue("category", initialCategory ?? ""),
    draftMerchant = useFormDraftValue("merchantId", initialMerchantId ?? ""),
    draftIcon = useFormDraftValue("customIconUrl", initialCustomIconUrl ?? "");
  const draftChoice = useFormDraftValue("categoryChoice", "");
  const [label, setLabel] = useState(draftLabel),
    [chosen, setChosen] = useState<string | undefined>(draftChoice === "auto" ? undefined : draftCategory || undefined),
    [merchant, setMerchant] = useState(draftMerchant),
    [query, setQuery] = useState("");
  const [customIconUrl, setCustomIconUrl] = useState(draftIcon),
    [iconDraft, setIconDraft] = useState(draftIcon),
    [iconError, setIconError] = useState("");
  const iconInputId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const brand = merchant === "none" ? undefined : merchant ? brandById(merchant) : recognizeBrand(label);
  const preferred = preferredCategory(categoryRules, label, merchant || undefined, direction === "income");
  const automatic =
    (merchant && brand ? suggestCategory(brand.name, direction === "income") : undefined) ??
    suggestCategory(label, direction === "income");
  const suggested =
    preferred ??
    (merchant && brand ? suggestCategory(brand.name, direction === "income") : undefined) ??
    suggestCategory(label, direction === "income");
  const category = chosen ?? suggested ?? (direction === "income" ? "Autres revenus" : "Autres");
  const defaultCategory = direction === "income" ? "Autres revenus" : "Autres";
  const canRemember =
    category !== defaultCategory ||
    (!!automatic && automatic !== defaultCategory) ||
    (!!preferred && preferred !== defaultCategory);
  const [resultLimit, setResultLimit] = useState(12);
  const hasQuery = !!normalize(query);
  const results = hasQuery ? searchBrands(query) : featuredBrands;
  const matches = results.slice(0, resultLimit);
  const controls = (
    <>
      {optionsLead}
      <label className="field">
        <span>Catégorie</span>
        <select name="category" value={category} onChange={(e) => setChosen(e.target.value)}>
          {[...new Set([...categories, category])].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <small>
          {chosen
            ? "Cette catégorie s’applique à cette opération."
            : preferred
              ? "Votre règle mémorisée est appliquée. Vous pouvez changer la catégorie."
              : suggested
                ? "Catégorie proposée d’après l’opération. Vous pouvez la changer."
                : "Choisissez une catégorie si le libellé n’est pas reconnu."}
        </small>
      </label>
      {chosen && (
        <button type="button" className="text-button" onClick={() => setChosen(undefined)}>
          <RotateCcw size={14} />
          Reprendre la catégorie automatique
        </button>
      )}
      {remember && label.trim() && (
        <label className="bank-import-confirm">
          <input
            type="checkbox"
            name="rememberCategory"
            disabled={!canRemember}
            aria-describedby={!canRemember ? `${iconInputId}-memo-hint` : undefined}
          />
          <span>
            Utiliser aussi « {category} » pour les prochaines {direction === "income" ? "entrées" : "dépenses"} de «{" "}
            {categoryIdentity(label, merchant || undefined).title} ».
          </span>
        </label>
      )}
      {remember && label.trim() && !canRemember && (
        <p className="field-hint" id={`${iconInputId}-memo-hint`}>
          Catégorie par défaut : aucune nouvelle règle à mémoriser pour ce libellé.
        </p>
      )}
      <input type="hidden" name="categoryChoice" value={chosen === undefined ? "auto" : "manual"} />
      <input type="hidden" name="merchantId" value={merchant} />
      <input type="hidden" name="customIconUrl" value={customIconUrl} />
      <AnimatedDetails className="brand-picker">
        <summary>
          <MerchantIcon
            label={label}
            merchantId={merchant || undefined}
            customIconUrl={customIconUrl || undefined}
            fallback={<Search size={19} />}
          />
          <span>
            {customIconUrl
              ? "Logo personnalisé"
              : brand
                ? `Logo : ${brand.name}`
                : merchant === "none"
                  ? "Sans logo de marque"
                  : "Choisir ou corriger le logo"}
          </span>
        </summary>
        <div className="brand-picker-body">
          <p className="field-hint">
            {brands.length.toLocaleString("fr-FR")} marques disponibles. Recherchez l’enseigne si la reconnaissance
            automatique ne suffit pas.
          </p>
          <div className="search-input">
            <Search size={17} />
            <input
              ref={searchRef}
              type="search"
              aria-label="Rechercher une marque"
              placeholder="Nom de la marque…"
              maxLength={120}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setResultLimit(12);
              }}
            />
            {query && (
              <button
                type="button"
                className="icon-button"
                aria-label="Effacer la recherche de marque"
                onClick={(e) => {
                  setQuery("");
                  e.currentTarget.parentElement?.querySelector("input")?.focus();
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
          {
            <>
              <p className="field-hint" role="status">
                {hasQuery
                  ? results.length
                    ? `${matches.length} sur ${results.length} résultats affichés.`
                    : "Aucune marque trouvée. Ajoutez un lien vers son logo ci-dessous, ou gardez l’icône de catégorie."
                  : "Enseignes du quotidien"}
              </p>
              <ul className="brand-results">
                {matches.map((b) => (
                  <li key={b.id}>
                    <button
                      type="button"
                      aria-pressed={merchant === b.id}
                      onClick={() => {
                        setMerchant(b.id);
                        setCustomIconUrl("");
                        setIconDraft("");
                        setIconError("");
                        setQuery("");
                        requestAnimationFrame(() => searchRef.current?.focus());
                      }}
                    >
                      <MerchantIcon label="" merchantId={b.id} fallback={<Search size={17} />} />
                      <span>{b.name}</span>
                      {merchant === b.id && <span>Choisie</span>}
                    </button>
                  </li>
                ))}
              </ul>
              {results.length > matches.length && (
                <button
                  type="button"
                  className="secondary full-width"
                  onClick={() => setResultLimit((limit) => limit + 12)}
                >
                  Afficher plus de logos ({results.length - matches.length} restants)
                </button>
              )}
            </>
          }
          <div className="custom-icon-fields">
            <label className="field" htmlFor={iconInputId}>
              <span id={`${iconInputId}-label`}>
                <Link2 size={15} />
                Lien vers une image
              </span>
              <input
                id={iconInputId}
                aria-labelledby={`${iconInputId}-label`}
                type="text"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={2048}
                placeholder="https://exemple.fr/logo.png"
                value={iconDraft}
                onChange={(e) => {
                  setIconDraft(e.target.value);
                  setIconError("");
                }}
                aria-invalid={!!iconError}
                aria-describedby={`${iconInputId}-hint${iconError ? ` ${iconInputId}-error` : ""}`}
              />
              <small id={`${iconInputId}-hint`}>
                Lien direct HTTPS vers une image. Le site qui l’héberge reçoit une demande d’image, sans l’adresse de
                votre page Pécule. Cliquez sur « Utiliser cette image » avant d’enregistrer.
              </small>
            </label>
            {iconError && (
              <p className="field-error" id={`${iconInputId}-error`} role="alert">
                {iconError}
              </p>
            )}
            <div className="custom-icon-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  const url = normalizeIconUrl(iconDraft);
                  if (!url) {
                    setIconError("Indiquez un lien HTTPS valide, sans identifiant ni mot de passe.");
                    document.getElementById(iconInputId)?.focus();
                    return;
                  }
                  setCustomIconUrl(url);
                  setIconDraft(url);
                  setIconError("");
                }}
              >
                Utiliser cette image
              </button>
              {customIconUrl && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setCustomIconUrl("");
                    setIconDraft("");
                    setIconError("");
                  }}
                >
                  Retirer le lien
                </button>
              )}
            </div>
            {customIconUrl && <CustomIconPreview key={customIconUrl} url={customIconUrl} />}
          </div>
          <div className="brand-picker-actions">
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setMerchant("");
                setCustomIconUrl("");
                setIconDraft("");
                setIconError("");
                setQuery("");
              }}
            >
              Reconnaissance automatique
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setMerchant("none");
                setCustomIconUrl("");
                setIconDraft("");
                setIconError("");
                setQuery("");
              }}
            >
              Garder l’icône de catégorie
            </button>
          </div>
        </div>
      </AnimatedDetails>
      {extraDetails}
    </>
  );
  function applySuggestion(favorite: Favorite) {
    setLabel(favorite.label);
    setChosen(favorite.category);
    setMerchant(favorite.merchantId ?? "");
    setCustomIconUrl(favorite.customIconUrl ?? "");
    setIconDraft(favorite.customIconUrl ?? "");
    setIconError("");
    setQuery("");
  }
  return (
    <>
      <label className="field">
        <span>{bankLabel ? "Nom" : "Libellé"}</span>
        <input
          name="label"
          maxLength={120}
          required
          placeholder="Courses, restaurant, salaire…"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
      </label>
      {bankLabel && (
        <div className="bank-label-origin">
          <span>Libellé de la banque</span>
          <code>{bankLabel}</code>
          {label.trim() !== bankLabel && (
            <button type="button" className="text-button" onClick={() => setLabel(bankLabel)}>
              <RotateCcw size={14} />
              Revenir au libellé d’origine
            </button>
          )}
          {label.trim() && label.trim() !== bankLabel && label.trim() !== readableLabel(bankLabel) && (
            <label className="bank-import-confirm">
              <input type="checkbox" name="rememberName" defaultChecked />
              <span>
                {`Garder ce nom pour la suite : les prochaines opérations «\u00a0${bankLabel}\u00a0» importées s’appelleront «\u00a0${label.trim()}\u00a0».`}
              </span>
            </label>
          )}
          <input type="hidden" name="bankLabel" value={bankLabel} />
        </div>
      )}
      {suggestions?.(label, applySuggestion)}
      {categoryChips && (
        <div className="category-chips" role="radiogroup" aria-label="Catégorie">
          {(() => {
            const list = chipCategories[direction === "income" ? "income" : "expense"];
            return list.includes(category) ? list : [category, ...list];
          })().map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === category}
              className="category-chip"
              onClick={() => setChosen(c)}
            >
              <CategoryIcon category={c} size={20} />
              <span>{c}</span>
            </button>
          ))}
        </div>
      )}
      {afterLabel}
      {compact ? (
        <FormOptions variant="merchant" title={optionsTitle ?? `Catégorie et logo · ${category}`}>
          {controls}
        </FormOptions>
      ) : (
        controls
      )}
    </>
  );
}
