import { create } from "zustand";
import { persist } from "zustand/middleware";
import { deleteDoc, doc, getDoc } from "firebase/firestore";
import { createSync, db } from "@/store/sync";

/* ───────────── Tipos ───────────── */

export type ColorKey =
  | "background"
  | "secondary"
  | "theme"
  | "text"
  | "block"
  | "textBlock";
export type Colors = Record<ColorKey, string>;

export interface Note {
  id: number;
  text: string;
}
export interface LinkItem {
  id: string;
  title: string;
  urls: string[];
}
export interface Profile {
  id: string;
  name: string;
  blocks: Note[];
  links: LinkItem[];
  colors: Colors;
  visibleBlocks: number[];
}

/* ───────────── Normalización (defensiva ante datos viejos/incompletos) ───────────── */

export const DEFAULT_COLORS: Colors = {
  background: "#0F1726",
  secondary: "#1E2939",
  theme: "#009966",
  text: "#fafafa",
  block: "#000000",
  textBlock: "#fafafa",
};
export const BLOCK_IDS = [1, 2, 3, 4, 5, 6, 7, 8];

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
export const isValidHex = (v: string) => HEX.test(v);

export const normalizeUrl = (url: string) => {
  const u = url.trim();
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : `https://${u}`;
};

const initialBlocks = (): Note[] => BLOCK_IDS.map((id) => ({ id, text: "" }));

const normalizeBlocks = (raw: unknown): Note[] => {
  const list = Array.isArray(raw) ? (raw as Partial<Note>[]) : [];
  return BLOCK_IDS.map((id) => ({
    id,
    text: list.find((x) => x?.id === id)?.text ?? "",
  }));
};

const normalizeColors = (raw: unknown): Colors => {
  const src = (raw ?? {}) as Partial<Record<ColorKey, unknown>>;
  const out = { ...DEFAULT_COLORS };
  for (const k of Object.keys(out) as ColorKey[]) {
    const v = src[k];
    if (typeof v === "string") {
      const withHash = v.startsWith("#") ? v : `#${v}`;
      if (isValidHex(withHash)) out[k] = withHash;
    }
  }
  return out;
};

const normalizeVisible = (raw: unknown): number[] => {
  const list = Array.isArray(raw)
    ? BLOCK_IDS.filter((id) => (raw as unknown[]).includes(id))
    : [];
  return list.length > 0 ? list : [...BLOCK_IDS];
};

// Acepta también el formato anterior de links (un solo "url").
const normalizeLinks = (raw: unknown): LinkItem[] => {
  if (!Array.isArray(raw)) return [];
  const out: LinkItem[] = [];
  for (const l of raw) {
    if (!l || typeof l.id !== "string") continue;
    const urls: string[] = Array.isArray(l.urls)
      ? l.urls.filter((u: unknown) => typeof u === "string")
      : typeof l.url === "string"
        ? [l.url]
        : [];
    if (urls.length === 0) continue;
    out.push({ id: l.id, title: String(l.title ?? ""), urls });
  }
  return out;
};

const blankProfile = (id: string, name: string): Profile => ({
  id,
  name,
  blocks: initialBlocks(),
  links: [],
  colors: { ...DEFAULT_COLORS },
  visibleBlocks: [...BLOCK_IDS],
});

const normalizeProfile = (id: string, raw: unknown, name: string): Profile => {
  const r = (raw ?? {}) as Record<string, unknown>;
  return {
    id,
    name: typeof r.name === "string" && r.name.trim() ? r.name : name,
    blocks: normalizeBlocks(r.blocks),
    links: normalizeLinks(r.links),
    colors: normalizeColors(r.colors),
    visibleBlocks: normalizeVisible(r.visibleBlocks),
  };
};

// Contenido de un perfil que viaja a Firestore (el nombre vive en el índice).
const serialize = (p: Profile) => ({
  blocks: p.blocks,
  links: p.links,
  colors: p.colors,
  visibleBlocks: p.visibleBlocks,
});

/* ───────────── Datos de la versión anterior (sin perfiles) ───────────── */

const PRINCIPAL = "principal";

const readLegacyLocal = (key: string) => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null")?.state ?? null;
  } catch {
    return null;
  }
};

const legacyPrincipal = (): Profile => {
  const b = readLegacyLocal("daysi-blocks");
  const l = readLegacyLocal("daysi-links");
  const s = readLegacyLocal("daysi-settings");
  return normalizeProfile(
    PRINCIPAL,
    {
      blocks: b?.blocks,
      links: l?.links,
      colors: s,
      visibleBlocks: s?.visibleBlocks,
    },
    "Principal",
  );
};

/* ───────────── Store ───────────── */

interface ProfileState {
  profiles: Record<string, Profile>;
  order: string[];
  activeId: string;

  setActive: (id: string) => void;
  createProfile: (name: string, copyFromId?: string) => void;
  renameProfile: (id: string, name: string) => void;
  deleteProfile: (id: string) => void;

  editNote: (id: number, text: string) => void;
  toggleBlock: (id: number) => void;
  setColor: (key: ColorKey, color: string) => void;
  addLink: (title: string, urls: string[]) => void;
  updateLink: (id: string, title: string, urls: string[]) => void;
  removeLink: (id: string) => void;

  loadUserData: () => () => void;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => {
      const syncs = new Map<string, ReturnType<typeof createSync>>();
      const subs = new Map<string, () => void>();
      let started = false;

      const patchProfile = (id: string, data: Partial<Profile>) =>
        set((s) =>
          s.profiles[id]
            ? {
                profiles: {
                  ...s.profiles,
                  [id]: { ...s.profiles[id], ...data },
                },
              }
            : s,
        );

      const profileSync = (id: string) => {
        let sync = syncs.get(id);
        if (!sync) {
          sync = createSync(`profile-${id}`, (data) => {
            const p = normalizeProfile(id, data, "");
            patchProfile(id, {
              blocks: p.blocks,
              links: p.links,
              colors: p.colors,
              visibleBlocks: p.visibleBlocks,
            });
          });
          syncs.set(id, sync);
        }
        return sync;
      };

      const saveProfile = (id: string) =>
        profileSync(id).save(() => serialize(get().profiles[id]));

      const listen = (id: string) => {
        if (started && !subs.has(id)) subs.set(id, profileSync(id).listen());
      };

      const indexSync = createSync("profiles", (data) => {
        const list = (Array.isArray(data.list) ? data.list : []).filter(
          (i: { id?: unknown; name?: unknown }) =>
            typeof i?.id === "string" && typeof i?.name === "string",
        ) as { id: string; name: string }[];
        if (list.length === 0) return;

        set((st) => {
          const profiles: Record<string, Profile> = {};
          for (const { id, name } of list) {
            profiles[id] = st.profiles[id]
              ? { ...st.profiles[id], name }
              : blankProfile(id, name);
          }
          const order = list.map((i) => i.id);
          return {
            profiles,
            order,
            activeId: profiles[st.activeId] ? st.activeId : order[0],
          };
        });

        for (const [id, unsub] of subs) {
          if (!list.some((i) => i.id === id)) {
            unsub();
            subs.delete(id);
            syncs.delete(id);
          }
        }
        list.forEach((i) => listen(i.id));
      });

      const saveIndex = () =>
        indexSync.save(() => ({
          list: get().order.map((id) => ({
            id,
            name: get().profiles[id].name,
          })),
        }));

      const mutateActive = (fn: (p: Profile) => Partial<Profile>) => {
        const id = get().activeId;
        const p = get().profiles[id];
        if (!p) return;
        patchProfile(id, fn(p));
        saveProfile(id);
      };

      // Primera vez con perfiles: trae lo que había en los documentos antiguos.
      const migrateLegacy = async () => {
        try {
          const index = await getDoc(doc(db, "database", "profiles"));
          if (index.exists()) return;
          const [b, l, s] = await Promise.all(
            ["blocks", "links", "settings"].map((d) =>
              getDoc(doc(db, "database", d)),
            ),
          );
          const base = get().profiles[PRINCIPAL];
          if (base) {
            patchProfile(PRINCIPAL, {
              blocks: b.exists()
                ? normalizeBlocks(b.data().blocks)
                : base.blocks,
              links: l.exists() ? normalizeLinks(l.data().links) : base.links,
              colors: s.exists() ? normalizeColors(s.data()) : base.colors,
              visibleBlocks: s.exists()
                ? normalizeVisible(s.data().visibleBlocks)
                : base.visibleBlocks,
            });
            saveProfile(PRINCIPAL);
          }
          saveIndex();
        } catch (err) {
          console.error("Error migrando datos anteriores:", err);
        }
      };

      return {
        profiles: { [PRINCIPAL]: legacyPrincipal() },
        order: [PRINCIPAL],
        activeId: PRINCIPAL,

        setActive: (id) => {
          if (get().profiles[id]) set({ activeId: id });
        },

        createProfile: (name, copyFromId) => {
          const id = crypto.randomUUID().slice(0, 8);
          const source = copyFromId ? get().profiles[copyFromId] : undefined;
          const clean = name.trim() || "Nuevo perfil";
          const profile: Profile = source
            ? structuredClone({ ...source, id, name: clean })
            : blankProfile(id, clean);
          set((s) => ({
            profiles: { ...s.profiles, [id]: profile },
            order: [...s.order, id],
            activeId: id,
          }));
          saveProfile(id);
          saveIndex();
          listen(id);
        },

        renameProfile: (id, name) => {
          const clean = name.trim();
          if (!clean || !get().profiles[id]) return;
          patchProfile(id, { name: clean });
          saveIndex();
        },

        deleteProfile: (id) => {
          const { order, activeId } = get();
          if (order.length <= 1 || !get().profiles[id]) return;
          const nextOrder = order.filter((o) => o !== id);
          set((s) => {
            const profiles = { ...s.profiles };
            delete profiles[id];
            return {
              profiles,
              order: nextOrder,
              activeId: activeId === id ? nextOrder[0] : activeId,
            };
          });
          subs.get(id)?.();
          subs.delete(id);
          syncs.delete(id);
          saveIndex();
          deleteDoc(doc(db, "database", `profile-${id}`)).catch(console.error);
        },

        editNote: (id, text) =>
          mutateActive((p) => ({
            blocks: p.blocks.map((b) => (b.id === id ? { ...b, text } : b)),
          })),

        toggleBlock: (id) => {
          const p = get().profiles[get().activeId];
          if (!p) return;
          const next = p.visibleBlocks.includes(id)
            ? p.visibleBlocks.filter((b) => b !== id)
            : [...p.visibleBlocks, id].sort((a, b) => a - b);
          if (next.length === 0) return; // siempre debe quedar al menos uno
          mutateActive(() => ({ visibleBlocks: next }));
        },

        setColor: (key, color) => {
          const value = color.startsWith("#") ? color : `#${color}`;
          if (!isValidHex(value)) return;
          mutateActive((p) => ({ colors: { ...p.colors, [key]: value } }));
        },

        addLink: (title, urls) => {
          const clean = urls.map(normalizeUrl);
          if (clean.length === 0) return;
          const link: LinkItem = {
            id: crypto.randomUUID(),
            title: title.trim() || clean[0].replace(/^https?:\/\//i, ""),
            urls: clean,
          };
          mutateActive((p) => ({ links: [...p.links, link] }));
        },

        updateLink: (id, title, urls) => {
          const clean = urls.map(normalizeUrl);
          if (clean.length === 0) return;
          mutateActive((p) => ({
            links: p.links.map((l) =>
              l.id === id
                ? {
                    ...l,
                    title:
                      title.trim() || clean[0].replace(/^https?:\/\//i, ""),
                    urls: clean,
                  }
                : l,
            ),
          }));
        },

        removeLink: (id) =>
          mutateActive((p) => ({ links: p.links.filter((l) => l.id !== id) })),

        loadUserData: () => {
          started = true;
          const unsubIndex = indexSync.listen();
          get().order.forEach(listen);
          void migrateLegacy();
          return () => {
            started = false;
            unsubIndex();
            subs.forEach((u) => u());
            subs.clear();
          };
        },
      };
    },
    {
      name: "daysi-profiles",
      partialize: (s) => ({
        profiles: s.profiles,
        order: s.order,
        activeId: s.activeId,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<ProfileState> | undefined;
        if (!p?.profiles || !Array.isArray(p.order)) return current;
        const profiles: Record<string, Profile> = {};
        for (const id of p.order) {
          if (p.profiles[id]) {
            profiles[id] = normalizeProfile(id, p.profiles[id], "Perfil");
          }
        }
        const order = p.order.filter((id) => profiles[id]);
        if (order.length === 0) return current;
        return {
          ...current,
          profiles,
          order,
          activeId: profiles[p.activeId ?? ""] ? p.activeId! : order[0],
        };
      },
    },
  ),
);

/** Lee un dato del perfil activo; solo redibuja si ese dato cambia. */
export const useActive = <T,>(select: (p: Profile) => T): T =>
  useProfileStore((s) => select(s.profiles[s.activeId]));
