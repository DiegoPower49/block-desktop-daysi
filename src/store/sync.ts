import { doc, getFirestore, onSnapshot, setDoc } from "firebase/firestore";
import { app } from "@/firebase/firebase";

export const db = getFirestore(app);

/**
 * Sincroniza un documento de Firestore sin bloquear la escritura:
 * - save(): guarda con una pausa corta (debounce) para no escribir en cada tecla.
 * - listen(): recibe cambios remotos, ignorando los ecos propios y
 *   cualquier cambio mientras haya algo local sin guardar.
 */
export function createSync(
  docId: string,
  apply: (data: Record<string, unknown>) => void,
  delay = 500,
) {
  const ref = doc(db, "database", docId);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let version = 0;
  let dirty = false;
  let getData: (() => object) | undefined;

  const run = async () => {
    timer = undefined;
    if (!getData) return;
    const current = version;
    try {
      await setDoc(ref, getData(), { merge: true });
    } catch (err) {
      console.error(`Error guardando ${docId}:`, err);
    } finally {
      if (current === version) dirty = false;
    }
  };

  const flush = () => {
    if (timer) {
      clearTimeout(timer);
      void run();
    }
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
    });
  }

  return {
    save(data: () => object) {
      getData = data;
      dirty = true;
      version++;
      if (timer) clearTimeout(timer);
      timer = setTimeout(run, delay);
    },
    listen() {
      return onSnapshot(
        ref,
        (snap) => {
          if (!snap.exists() || snap.metadata.hasPendingWrites || dirty) return;
          apply(snap.data());
        },
        (err) => console.error(`Error escuchando ${docId}:`, err),
      );
    },
  };
}
