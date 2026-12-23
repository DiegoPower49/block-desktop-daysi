import { FormEvent, useState } from "react";
import {
  IconCheck,
  IconCopy,
  IconExternalLink,
  IconPencil,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { LinkItem, useActive, useProfileStore } from "@/store/profileStore";
import { isTauri } from "@/lib/utils";

/** Abre todos los links. Devuelve un mensaje si alguno no se pudo abrir. */
async function openAll(urls: string[]): Promise<string | null> {
  if (isTauri) {
    const failed: string[] = [];
    for (const u of urls) {
      try {
        await openUrl(u);
      } catch (err) {
        console.error("No se pudo abrir", u, err);
        failed.push(u);
      }
    }
    return failed.length ? `No se pudo abrir: ${failed.join(", ")}` : null;
  }
  // Navegador: abrir varias pestañas de un clic puede ser bloqueado.
  let blocked = false;
  for (const u of urls) {
    const w = window.open(u, "_blank");
    if (w) w.opener = null;
    else blocked = true;
  }
  return blocked
    ? "El navegador bloqueó algunas pestañas. Permite las ventanas emergentes de esta página, o usa la app de escritorio."
    : null;
}

const parseUrls = (raw: string) => raw.split(/\s+/).filter(Boolean);

export default function Links() {
  const links = useActive((p) => p.links);
  const secondary = useActive((p) => p.colors.secondary);
  const theme = useActive((p) => p.colors.theme);
  const text = useActive((p) => p.colors.text);
  const block = useActive((p) => p.colors.block);
  const textBlock = useActive((p) => p.colors.textBlock);
  const addLink = useProfileStore((s) => s.addLink);
  const updateLink = useProfileStore((s) => s.updateLink);
  const removeLink = useProfileStore((s) => s.removeLink);

  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [multi, setMulti] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editUrls, setEditUrls] = useState("");

  const inputStyle = { background: block, color: textBlock };

  const run = async (urls: string[]) => {
    setNotice(await openAll(urls));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const urls = multi ? parseUrls(url) : url.trim() ? [url.trim()] : [];
    if (urls.length === 0) return;
    addLink(title, urls);
    setTitle("");
    setUrl("");
  };

  const startEdit = (l: LinkItem) => {
    setEditingId(l.id);
    setEditTitle(l.title);
    setEditUrls(l.urls.join("\n"));
    setConfirmId(null);
  };

  const saveEdit = () => {
    const urls = parseUrls(editUrls);
    if (!editingId || urls.length === 0) return;
    updateLink(editingId, editTitle, urls);
    setEditingId(null);
  };

  const copy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1200);
    } catch (err) {
      console.error(err);
    }
  };

  const remove = (id: string) => {
    if (confirmId === id) {
      removeLink(id);
      setConfirmId(null);
    } else {
      setConfirmId(id);
      setTimeout(() => setConfirmId((c) => (c === id ? null : c)), 2500);
    }
  };

  return (
    <div
      style={{ color: text }}
      className="max-w-3xl mx-auto w-full p-4 flex flex-col gap-3"
    >
      <form onSubmit={submit} className="flex flex-col gap-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nombre (opcional)"
            style={inputStyle}
            className="sm:w-1/3 h-9 border border-white/10 rounded p-2 outline-0"
          />
          {multi ? (
            <textarea
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={"Un link por línea:\nhttps://...\nhttps://..."}
              rows={4}
              spellCheck={false}
              style={inputStyle}
              className="flex-1 border border-white/10 rounded p-2 outline-0 resize-none"
            />
          ) : (
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              style={inputStyle}
              className="flex-1 h-9 border border-white/10 rounded p-2 outline-0"
            />
          )}
          <button
            type="submit"
            style={{ background: theme }}
            className="h-9 px-3 rounded flex items-center justify-center gap-1 font-semibold hover:opacity-80"
          >
            <IconPlus size={18} /> Agregar
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm select-none cursor-pointer w-fit">
          <input
            type="checkbox"
            checked={multi}
            onChange={(e) => setMulti(e.target.checked)}
            style={{ accentColor: theme }}
          />
          Varios links para abrir juntos
        </label>
      </form>

      {notice && (
        <div
          role="alert"
          className="bg-red-600/80 rounded p-2 text-sm flex items-start gap-2"
        >
          <span className="flex-1 break-words">{notice}</span>
          <button onClick={() => setNotice(null)} title="Cerrar">
            <IconX size={16} />
          </button>
        </div>
      )}

      {links.length === 0 && (
        <p className="text-center opacity-60 py-8">
          Aún no hay links guardados.
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {links.map((l) =>
          editingId === l.id ? (
            <li
              key={l.id}
              style={{ background: secondary }}
              className="rounded-lg p-2 flex flex-col gap-2"
            >
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Nombre"
                style={inputStyle}
                className="h-9 border border-white/10 rounded p-2 outline-0"
              />
              <textarea
                value={editUrls}
                onChange={(e) => setEditUrls(e.target.value)}
                placeholder="Un link por línea"
                rows={Math.min(6, Math.max(2, l.urls.length + 1))}
                spellCheck={false}
                style={inputStyle}
                className="border border-white/10 rounded p-2 outline-0 resize-none"
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setEditingId(null)}
                  className="px-3 py-1 rounded hover:bg-white/10 cursor-pointer flex items-center gap-1"
                >
                  <IconX size={16} /> Cancelar
                </button>
                <button
                  onClick={saveEdit}
                  style={{ background: theme }}
                  className="px-3 py-1 rounded cursor-pointer flex items-center gap-1 font-semibold hover:opacity-80"
                >
                  <IconCheck size={16} /> Guardar
                </button>
              </div>
            </li>
          ) : (
            <li
              key={l.id}
              style={{ background: secondary }}
              className="flex items-center gap-2 rounded-lg p-2"
            >
              <button
                onClick={() => run(l.urls)}
                className="flex-1 min-w-0 text-left cursor-pointer hover:opacity-80"
                title={l.urls.join("\n")}
              >
                <div className="font-semibold truncate">{l.title}</div>
                <div className="text-xs opacity-60 truncate">
                  {l.urls.length > 1
                    ? `${l.urls.length} links · ${l.urls.join("  ")}`
                    : l.urls[0]}
                </div>
              </button>
              <button
                onClick={() => run(l.urls)}
                style={l.urls.length > 1 ? { background: theme } : undefined}
                className="p-2 rounded hover:bg-white/10 cursor-pointer text-xs flex items-center gap-1"
                title={l.urls.length > 1 ? "Abrir todos" : "Abrir"}
              >
                <IconExternalLink size={18} />
                {l.urls.length > 1 && "Abrir todos"}
              </button>
              <button
                onClick={() => startEdit(l)}
                className="p-2 rounded hover:bg-white/10 cursor-pointer"
                title="Editar"
              >
                <IconPencil size={18} />
              </button>
              <button
                onClick={() => copy(l.id, l.urls.join("\n"))}
                className="p-2 rounded hover:bg-white/10 cursor-pointer text-xs flex items-center gap-1"
                title="Copiar"
              >
                <IconCopy size={18} />
                {copiedId === l.id && "¡Copiado!"}
              </button>
              <button
                onClick={() => remove(l.id)}
                className={`p-2 rounded cursor-pointer text-xs flex items-center gap-1 ${
                  confirmId === l.id ? "bg-red-600" : "hover:bg-white/10"
                }`}
                title="Eliminar"
              >
                <IconTrash size={18} />
                {confirmId === l.id && "¿Seguro?"}
              </button>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
