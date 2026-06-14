import Block from "@/components/block";
import { cn } from "@/lib/utils";
import { CSSProperties } from "react";
import styles from "@/components/styles.module.css";
import { useSettingsStore } from "@/store/settingsStore";
import { requestNotificationPermission } from "@/utils/notifications";
import "./App.css";

function App() {
  const text = useSettingsStore((state) => state.text);
  return (
    <main className={`antialiased flex flex-col max-h-screen w-screen`}>
      <div
        style={{ "--theme": "#fafafa", color: text } as CSSProperties}
        className={cn(
          styles.scrollContainer,
          "flex overflow-x-hidden bg-gray-900 flex-col  h-screen items-center  ",
        )}
      >
        <div className={cn("flex-1 flex flex-col w-full pt-2")}>
          <Block />
        </div>
      </div>
    </main>
  );
}

export default App;
