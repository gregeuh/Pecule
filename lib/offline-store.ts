import type { Budget, Transaction, CategoryRule } from "./budget";
import type { Favorite } from "./capture";
export type OfflineProfile = {
  userId: string;
  name: string;
  accounts: { id: string; name: string; openingDate: string }[];
  updatedAt: string;
};
export type PendingOperation = {
  id: string;
  userId: string;
  transaction: Transaction;
  createdAt: string;
  preferences?: { favorite?: Favorite; categoryRule?: { before?: CategoryRule; after: CategoryRule } };
};
const name = "pecule-offline-v1";
let connection: Promise<IDBDatabase> | undefined;
function database() {
  return (connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Le stockage local n’est pas disponible sur cet appareil."));
      return;
    }
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore("profiles", { keyPath: "userId" });
      d.createObjectStore("config");
      d.createObjectStore("pending", { keyPath: "id" }).createIndex("userId", "userId");
    };
    r.onsuccess = () => {
      r.result.onclose = () => {
        connection = undefined;
      };
      r.result.onversionchange = () => {
        r.result.close();
        connection = undefined;
      };
      resolve(r.result);
    };
    r.onerror = () => reject(new Error("Impossible d’ouvrir le stockage local."));
    r.onblocked = () => reject(new Error("Fermez les autres onglets Pécule puis réessayez."));
  }).catch((e) => {
    connection = undefined;
    throw e;
  }));
}
function notify() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("pecule-offline-change"));
    try {
      localStorage.setItem("pecule-offline-tick", `${Date.now()}:${Math.random()}`);
    } catch {
      /* IndexedDB remains authoritative. */
    }
  }
}
async function read<T>(store: string, key: IDBValidKey): Promise<T | undefined> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const r = db.transaction(store).objectStore(store).get(key);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(new Error("Impossible de lire les saisies locales."));
  });
}
export function offlinePreparationToken() {
  try {
    return localStorage.getItem("pecule-offline-generation") ?? "0";
  } catch {
    return undefined;
  }
}
export async function activeOfflineProfile() {
  try {
    if (localStorage.getItem("pecule-offline-locked") === "1") return undefined;
  } catch {
    return undefined;
  }
  const token = offlinePreparationToken(),
    id = await read<string>("config", "active"),
    generation = await read<string>("config", "generation");
  if ((generation ?? "0") !== token) return undefined;
  return id ? read<OfflineProfile>("profiles", id) : undefined;
}
export async function activateOfflineProfile(profile: OfflineProfile, token: string | undefined) {
  if (token === undefined || token !== offlinePreparationToken()) return false;
  const db = await database();
  const applied = await new Promise<boolean>((resolve, reject) => {
    let valid = false;
    const t = db.transaction(["profiles", "config"], "readwrite"),
      config = t.objectStore("config"),
      r = config.get("generation");
    r.onsuccess = () => {
      if ((r.result ?? "0") !== token) return;
      try {
        t.objectStore("profiles").put(profile);
        config.put(profile.userId, "active");
        valid = true;
      } catch {
        t.abort();
      }
    };
    t.oncomplete = () => resolve(valid);
    t.onerror = t.onabort = () => reject(new Error("La préparation hors connexion a échoué."));
  });
  if (applied && token === offlinePreparationToken()) {
    try {
      localStorage.removeItem("pecule-offline-locked");
    } catch {
      return false;
    }
    notify();
    return true;
  }
  return false;
}
export async function deactivateOfflineProfile() {
  const token = crypto.randomUUID();
  try {
    localStorage.setItem("pecule-offline-generation", token);
    localStorage.setItem("pecule-offline-locked", "1");
  } catch {}
  notify();
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction("config", "readwrite");
    t.objectStore("config").put(token, "generation");
    t.objectStore("config").delete("active");
    t.objectStore("config").delete("snapshot");
    t.oncomplete = () => resolve();
    t.onerror = t.onabort = () => reject(new Error("Impossible de verrouiller la saisie locale."));
  });
  notify();
}

/** The last figures confirmed by the server, kept on this device to open without waiting. */
export type BudgetSnapshot = { userId: string; budget: Budget; revision: number; savedAt: string };
/** Only for the account that is signed in, and never after a sign-out. */
export async function readBudgetSnapshot(userId: string): Promise<BudgetSnapshot | undefined> {
  const token = offlinePreparationToken();
  if (token === undefined) return undefined;
  const [snapshot, generation] = await Promise.all([
    read<BudgetSnapshot>("config", "snapshot"),
    read<string>("config", "generation"),
  ]);
  return snapshot?.userId === userId && (generation ?? "0") === token ? snapshot : undefined;
}
export async function keepBudgetSnapshot(snapshot: BudgetSnapshot, token: string | undefined) {
  if (token === undefined || token !== offlinePreparationToken()) return;
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction("config", "readwrite"),
      config = t.objectStore("config"),
      r = config.get("generation");
    // A sign-out in between changes the generation: nothing is written after it.
    r.onsuccess = () => {
      if ((r.result ?? "0") === token) config.put(snapshot, "snapshot");
    };
    t.oncomplete = () => resolve();
    t.onerror = t.onabort = () => reject(new Error("Les derniers chiffres n’ont pas pu être gardés."));
  });
}
export async function forgetBudgetSnapshot() {
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction("config", "readwrite");
    t.objectStore("config").delete("snapshot");
    t.oncomplete = () => resolve();
    t.onerror = t.onabort = () => reject(new Error("Les derniers chiffres n’ont pas pu être effacés."));
  });
}

export async function pendingOperations(userId: string): Promise<PendingOperation[]> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const r = db.transaction("pending").objectStore("pending").index("userId").getAll(userId);
    r.onsuccess = () =>
      resolve(r.result.sort((a: PendingOperation, b: PendingOperation) => a.createdAt.localeCompare(b.createdAt)));
    r.onerror = () => reject(new Error("Impossible de lire les opérations en attente."));
  });
}
export async function queueOperation(entry: PendingOperation) {
  if (entry.id !== entry.transaction.id) throw new Error("Identifiant local invalide.");
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction("pending", "readwrite"),
      s = t.objectStore("pending"),
      count = s.count();
    let message = "Le stockage local est plein ou indisponible. Votre saisie reste dans le formulaire.";
    count.onsuccess = () => {
      try {
        if (count.result >= 500) {
          message = "La limite de 500 saisies locales est atteinte. Synchronisez avant de continuer.";
          t.abort();
        } else s.add(entry);
      } catch {
        t.abort();
      }
    };
    t.oncomplete = () => resolve();
    t.onerror = t.onabort = () => reject(new Error(message));
  });
  notify();
}
export async function removePendingOperations(userId: string, ids: string[], expected?: PendingOperation[]) {
  const db = await database();
  const unchanged = await new Promise<boolean>((resolve, reject) => {
    let changed = false;
    const t = db.transaction("pending", "readwrite"),
      s = t.objectStore("pending");
    for (const id of ids) {
      const r = s.get(id);
      r.onsuccess = () => {
        try {
          if (r.result?.userId !== userId) return;
          const snapshot = expected?.find((e) => e.id === id);
          if (expected && JSON.stringify(snapshot) !== JSON.stringify(r.result)) {
            changed = true;
            return;
          }
          s.delete(id);
        } catch {
          t.abort();
        }
      };
    }
    t.oncomplete = () => resolve(!changed);
    t.onerror = t.onabort = () => reject(new Error("Impossible de mettre à jour les saisies locales."));
  });
  notify();
  return unchanged;
}

export async function editPendingOperation(userId: string, entry: PendingOperation) {
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction("pending", "readwrite"),
      s = t.objectStore("pending"),
      r = s.get(entry.id);
    r.onsuccess = () => {
      try {
        if (r.result?.userId !== userId || entry.userId !== userId || entry.transaction.id !== entry.id) t.abort();
        else s.put(entry);
      } catch {
        t.abort();
      }
    };
    t.oncomplete = () => resolve();
    t.onerror = t.onabort = () => reject(new Error("Cette saisie locale n’est plus disponible."));
  });
  notify();
}
