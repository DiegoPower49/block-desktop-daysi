import {
  CSSProperties,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useState,
} from "react";
import Block from "@/components/block";
import PinButton from "@/components/pinButton";
import WindowControls from "@/components/windowControls";
import { useActive, useProfileStore } from "@/store/profileStore";
import "./App.css";

// Se cargan solo al abrir la sección: la app inicia más rápido.
const Links = lazy(() => import("@/components/links"));
const BlocksConfig = lazy(() => import("@/components/blocksConfig"));
const Settings = lazy(() => import("@/components/settings"));
const Profiles = lazy(() => import("@/components/profiles"));

const TABS = [
  { id: "notas", label: "Notas" },
  { id: "links", label: "Links" },
  { id: "cuadros", label: "Cuadros" },
  { id: "colores", label: "Colores" },
  { id: "perfiles", label: "Perfiles" },
] as const;

type View = (typeof TABS)[number]["id"];

const HIDDEN_KEY = "daysi-header-hidden";

function App() {
  const [view, setView] = useState<View>("notas");
  const [headerHidden, setHeaderHidden] = useState(
    () => localStorage.getItem(HIDDEN_KEY) === "1",
  );

  const background = useActive((p) => p.colors.background);
  const secondary = useActive((p) => p.colors.secondary);
  const theme = useActive((p) => p.colors.theme);
  const text = useActive((p) => p.colors.text);

  const profiles = useProfileStore((s) => s.profiles);
  const order = useProfileStore((s) => s.order);
  const activeId = useProfileStore((s) => s.activeId);
  const setActive = useProfileStore((s) => s.setActive);

  useEffect(() => {
    const unsub = useProfileStore.getState().loadUserData();
    return unsub;
  }, []);

  const toggleHeader = useCallback(() => {
    setHeaderHidden((h) => {
      localStorage.setItem(HIDDEN_KEY, h ? "0" : "1");
      return !h;
    });
  }, []);

  // F4 oculta / muestra el menú.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F4" && !e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        toggleHeader();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleHeader]);

  const tabClass = (active: boolean) =>
    `px-3 py-1 rounded cursor-pointer text-sm font-medium transition-opacity ${
      active ? "" : "opacity-60 hover:opacity-100"
    }`;

  // Sin menú, solo se ve el recuadro de notas.
  const showNotes = headerHidden || view === "notas";

  return (
    <main
      style={{ background, color: text, "--theme": text } as CSSProperties}
      className="antialiased relative flex flex-col h-screen w-screen overflow-hidden"
    >
      {headerHidden ? (
        // Franja invisible sobre el borde superior: permite arrastrar la ventana
        // sin ocupar espacio. F4 vuelve a mostrar el menú.
        <div
          data-tauri-drag-region
          className="absolute top-0 left-0 right-0 h-2 z-10"
        />
      ) : (
        <header
          data-tauri-drag-region
          style={{ background: secondary }}
          className="flex items-center gap-1 px-2 py-1 shrink-0"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setView(t.id)}
              style={view === t.id ? { background: theme } : undefined}
              className={tabClass(view === t.id)}
            >
              {t.label}
            </button>
          ))}
          <div data-tauri-drag-region className="flex-1 self-stretch" />
          <select
            value={activeId}
            onChange={(e) => setActive(e.target.value)}
            title="Perfil"
            style={{ background, color: text }}
            className="h-8 max-w-40 rounded border border-white/10 px-2 text-sm cursor-pointer outline-0"
          >
            {order.map((id) => (
              <option key={id} value={id}>
                {profiles[id].name}
              </option>
            ))}
          </select>
          <PinButton />
          <WindowControls />
        </header>
      )}

      <div className="flex-1 min-h-0 overflow-auto">
        {showNotes && <Block />}
        {!headerHidden && (
          <Suspense fallback={null}>
            {view === "links" && <Links />}
            {view === "cuadros" && <BlocksConfig />}
            {view === "colores" && <Settings />}
            {view === "perfiles" && <Profiles />}
          </Suspense>
        )}
      </div>
    </main>
  );
}

export default App;
