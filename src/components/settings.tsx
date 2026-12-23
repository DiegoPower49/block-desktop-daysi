import { useEffect, useState } from "react";
import {
  ColorKey,
  isValidHex,
  useActive,
  useProfileStore,
} from "@/store/profileStore";

const stripHash = (v: string) => v.replace("#", "").trim();

function ColorField({ id, label }: { id: ColorKey; label: string }) {
  const color = useActive((p) => p.colors[id]);
  const setColor = useProfileStore((s) => s.setColor);
  const secondary = useActive((p) => p.colors.secondary);
  const block = useActive((p) => p.colors.block);
  const textBlock = useActive((p) => p.colors.textBlock);

  // Mientras escribe, el texto es libre; solo se aplica cuando es un color válido.
  const [draft, setDraft] = useState(stripHash(color));
  useEffect(() => setDraft(stripHash(color)), [color]);

  const invalid = !isValidHex(`#${draft}`);

  return (
    <div
      style={{ background: secondary }}
      className="p-4 flex flex-col gap-2 rounded w-fit"
    >
      <div className="font-bold">{label}</div>
      <div className="flex gap-2 items-center">
        #
        <input
          value={draft}
          maxLength={6}
          onChange={(e) => {
            const v = stripHash(e.target.value);
            setDraft(v);
            if (isValidHex(`#${v}`)) setColor(id, `#${v}`);
          }}
          onBlur={() => setDraft(stripHash(color))}
          type="text"
          spellCheck={false}
          style={{
            background: block,
            color: textBlock,
            borderColor: invalid ? "#dc2626" : undefined,
          }}
          className="h-8 border w-32 rounded p-2"
        />
        <span style={{ background: color }} className="h-8 w-8 border" />
      </div>
      {invalid && (
        <div className="text-xs text-red-400">
          Usa 3 o 6 caracteres (0-9, a-f)
        </div>
      )}
    </div>
  );
}

export default function Settings() {
  return (
    <div className="flex flex-col md:flex-row md:gap-8 items-center justify-center md:items-start p-4">
      <div className="flex flex-col gap-2 p-4">
        <ColorField id="background" label="Fondo" />
        <ColorField id="secondary" label="Color Secundario" />
        <ColorField id="theme" label="Tema" />
        <ColorField id="text" label="Texto" />
      </div>
      <div className="flex flex-col gap-2 p-4">
        <ColorField id="block" label="Fondo de los Blocks" />
        <ColorField id="textBlock" label="Texto de los Blocks" />
      </div>
    </div>
  );
}
