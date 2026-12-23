import { useMemo } from "react";
import Cuadro from "@/components/form";
import { gridStyle } from "@/lib/layout";
import { useActive } from "@/store/profileStore";

export default function Block() {
  const visible = useActive((p) => p.visibleBlocks);
  const style = useMemo(() => gridStyle(visible.length), [visible.length]);

  return (
    <div className="grid w-full h-full min-h-0" style={style}>
      {visible.map((id) => (
        <Cuadro key={id} id={id} />
      ))}
    </div>
  );
}
