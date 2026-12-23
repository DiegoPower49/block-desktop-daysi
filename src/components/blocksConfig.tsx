import { useMemo } from "react";
import { gridStyle } from "@/lib/layout";
import { BLOCK_IDS, useActive, useProfileStore } from "@/store/profileStore";

export default function BlocksConfig() {
  const visible = useActive((p) => p.visibleBlocks);
  const toggleBlock = useProfileStore((s) => s.toggleBlock);
  const secondary = useActive((p) => p.colors.secondary);
  const theme = useActive((p) => p.colors.theme);
  const block = useActive((p) => p.colors.block);
  const textBlock = useActive((p) => p.colors.textBlock);
  const text = useActive((p) => p.colors.text);

  const style = useMemo(() => gridStyle(visible.length), [visible.length]);

  return (
    <div
      style={{ color: text }}
      className="flex flex-col md:flex-row gap-6 p-4 items-center md:items-start justify-center"
    >
      <div
        style={{ background: secondary }}
        className="p-4 flex flex-col gap-3 rounded w-fit"
      >
        <div className="font-bold">Cuadros a mostrar</div>
        <div className="grid grid-cols-4 gap-x-4 gap-y-3">
          {BLOCK_IDS.map((id) => {
            const checked = visible.includes(id);
            const isLast = checked && visible.length === 1;
            return (
              <label
                key={id}
                title={isLast ? "Debe quedar al menos un cuadro" : undefined}
                className={`flex items-center gap-2 select-none ${
                  isLast ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={isLast}
                  onChange={() => toggleBlock(id)}
                  style={{ accentColor: theme }}
                  className="h-4 w-4"
                />
                {id}
              </label>
            );
          })}
        </div>
        <div className="text-xs opacity-60">
          Mínimo un cuadro. Ocultar uno no borra su texto.
        </div>
      </div>

      <div
        style={{ background: secondary }}
        className="p-4 flex flex-col gap-2 rounded w-full max-w-xl"
      >
        <div className="font-bold">
          Vista previa ({visible.length}{" "}
          {visible.length === 1 ? "cuadro" : "cuadros"})
        </div>
        <div
          className="grid w-full aspect-video border border-white/20 rounded overflow-hidden"
          style={style}
        >
          {visible.map((id) => (
            <div
              key={id}
              style={{ background: block, color: textBlock }}
              className="border border-white/10 flex items-center justify-center text-2xl font-bold opacity-90"
            >
              {id}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
