import { FormEvent, useState } from "react";
import {
  IconCheck,
  IconCopy,
  IconPencil,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { useActive, useProfileStore } from "@/store/profileStore";

export default function Profiles() {
  const profiles = useProfileStore((s) => s.profiles);
  const order = useProfileStore((s) => s.order);
  const activeId = useProfileStore((s) => s.activeId);
  const setActive = useProfileStore((s) => s.setActive);
  const createProfile = useProfileStore((s) => s.createProfile);
  const renameProfile = useProfileStore((s) => s.renameProfile);
  const deleteProfile = useProfileStore((s) => s.deleteProfile);

  const secondary = useActive((p) => p.colors.secondary);
  const theme = useActive((p) => p.colors.theme);
  const text = useActive((p) => p.colors.text);
  const block = useActive((p) => p.colors.block);
  const textBlock = useActive((p) => p.colors.textBlock);

  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const inputStyle = { background: block, color: textBlock };
  const onlyOne = order.length <= 1;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createProfile(name);
    setName("");
  };

  const saveRename = () => {
    if (editingId) renameProfile(editingId, editName);
    setEditingId(null);
  };

  const remove = (id: string) => {
    if (confirmId === id) {
      deleteProfile(id);
      setConfirmId(null);
    } else {
      setConfirmId(id);
      setTimeout(() => setConfirmId((c) => (c === id ? null : c)), 2500);
    }
  };

  return (
    <div
      style={{ color: text }}
      className="max-w-2xl mx-auto w-full p-4 flex flex-col gap-3"
    >
      <p className="text-sm opacity-70">
        Cada perfil tiene sus propios textos, links, colores y cuadros
        visibles.
      </p>

      <form onSubmit={submit} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre del nuevo perfil (vacío)"
          style={inputStyle}
          className="flex-1 h-9 border border-white/10 rounded p-2 outline-0"
        />
        <button
          type="submit"
          style={{ background: theme }}
          className="h-9 px-3 rounded flex items-center gap-1 font-semibold hover:opacity-80"
        >
          <IconPlus size={18} /> Crear
        </button>
      </form>

      <ul className="flex flex-col gap-2">
        {order.map((id) => {
          const p = profiles[id];
          const active = id === activeId;
          return (
            <li
              key={id}
              style={{
                background: secondary,
                outline: active ? `2px solid ${theme}` : undefined,
              }}
              className="flex items-center gap-2 rounded-lg p-2"
            >
              {editingId === id ? (
                <>
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveRename();
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    style={inputStyle}
                    className="flex-1 h-9 border border-white/10 rounded p-2 outline-0"
                  />
                  <button
                    onClick={saveRename}
                    className="p-2 rounded hover:bg-white/10 cursor-pointer"
                    title="Guardar nombre"
                  >
                    <IconCheck size={18} />
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="p-2 rounded hover:bg-white/10 cursor-pointer"
                    title="Cancelar"
                  >
                    <IconX size={18} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setActive(id)}
                    className="flex-1 min-w-0 text-left cursor-pointer hover:opacity-80 flex items-center gap-2"
                    title="Usar este perfil"
                  >
                    <span className="font-semibold truncate">{p.name}</span>
                    {active && (
                      <span
                        style={{ background: theme }}
                        className="text-xs px-2 rounded"
                      >
                        en uso
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setEditingId(id);
                      setEditName(p.name);
                    }}
                    className="p-2 rounded hover:bg-white/10 cursor-pointer"
                    title="Cambiar nombre"
                  >
                    <IconPencil size={18} />
                  </button>
                  <button
                    onClick={() => createProfile(`${p.name} (copia)`, id)}
                    className="p-2 rounded hover:bg-white/10 cursor-pointer"
                    title="Duplicar (textos, links y colores)"
                  >
                    <IconCopy size={18} />
                  </button>
                  <button
                    onClick={() => remove(id)}
                    disabled={onlyOne}
                    className={`p-2 rounded text-xs flex items-center gap-1 ${
                      confirmId === id ? "bg-red-600" : "hover:bg-white/10"
                    } disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer`}
                    title={
                      onlyOne ? "Debe existir al menos un perfil" : "Eliminar"
                    }
                  >
                    <IconTrash size={18} />
                    {confirmId === id && "¿Seguro?"}
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
