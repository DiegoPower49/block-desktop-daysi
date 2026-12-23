import { useEffect, useState } from "react";
import { IconPin, IconPinFilled } from "@tabler/icons-react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { isTauri } from "@/lib/utils";

const KEY = "daysi-always-on-top";

export default function PinButton() {
  const [pinned, setPinned] = useState(() => localStorage.getItem(KEY) === "1");

  useEffect(() => {
    localStorage.setItem(KEY, pinned ? "1" : "0");
    if (isTauri) getCurrentWindow().setAlwaysOnTop(pinned).catch(console.error);
  }, [pinned]);

  return (
    <button
      onClick={() => setPinned((p) => !p)}
      disabled={!isTauri}
      title={
        !isTauri
          ? "Disponible solo en la app de escritorio"
          : pinned
            ? "Quitar de encima de las demás ventanas"
            : "Mantener encima de las demás ventanas"
      }
      aria-pressed={pinned}
      className="p-2 rounded hover:bg-white/10 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {pinned ? <IconPinFilled size={20} /> : <IconPin size={20} />}
    </button>
  );
}
