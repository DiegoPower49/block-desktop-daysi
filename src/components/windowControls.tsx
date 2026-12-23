import { IconMinus, IconSquare, IconX } from "@tabler/icons-react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { isTauri } from "@/lib/utils";

// La ventana no tiene barra de título nativa, así que van estos botones.
export default function WindowControls() {
  if (!isTauri) return null;
  const win = getCurrentWindow();
  const btn = "p-2 rounded hover:bg-white/10 cursor-pointer";
  return (
    <>
      <button
        className={btn}
        title="Minimizar"
        onClick={() => win.minimize().catch(console.error)}
      >
        <IconMinus size={18} />
      </button>
      <button
        className={btn}
        title="Maximizar"
        onClick={() => win.toggleMaximize().catch(console.error)}
      >
        <IconSquare size={16} />
      </button>
      <button
        className="p-2 rounded hover:bg-red-600 cursor-pointer"
        title="Cerrar"
        onClick={() => win.close().catch(console.error)}
      >
        <IconX size={18} />
      </button>
    </>
  );
}
