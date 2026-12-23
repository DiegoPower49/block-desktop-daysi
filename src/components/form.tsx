import { memo, CSSProperties } from "react";
import styles from "@/components/styles.module.css";
import { cn } from "@/lib/utils";
import { useActive, useProfileStore } from "@/store/profileStore";

function Cuadro({ id }: { id: number }) {
  const background = useActive((p) => p.colors.block);
  const text = useActive((p) => p.colors.textBlock);
  // Solo se vuelve a dibujar cuando cambia el texto de ESTE bloque.
  const value = useActive((p) => p.blocks.find((b) => b.id === id)?.text ?? "");
  const editNote = useProfileStore((s) => s.editNote);

  return (
    <textarea
      name={`bloque-${id}`}
      style={
        { "--theme": "#fafafa", background, color: text } as CSSProperties
      }
      className={cn(
        styles.scrollContainer,
        "resize-none border border-white/10 outline-0 focus:border-white/40 p-2 text-xs md:text-sm min-h-0",
      )}
      spellCheck={false}
      value={value}
      onChange={(e) => editNote(id, e.target.value)}
    />
  );
}

export default memo(Cuadro);
