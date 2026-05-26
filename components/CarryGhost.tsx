"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { asset } from "@/lib/asset";
import type { TapeStyle, ToolKind } from "@/lib/types";

interface Props {
  tool: ToolKind | null;
  tapeStyle: TapeStyle;
  pendingPhotoSrc: string | null;
  hidden?: boolean;
}

/**
 * Small mouse arrow positioned at exact click point.
 * mouse.png has the finger tip near the top-left, so we place it with
 * its top-left at the cursor position.
 */
function ClickPointer({ pos }: { pos: { x: number; y: number } }) {
  return (
    <div
      style={{
        position: "fixed",
        left: pos.x,
        top: pos.y,
        pointerEvents: "none",
        zIndex: 10000,
        transform: "translate(-22%, -10%)",
      }}
    >
      <Image
        src={asset("/icons/mouse.png")}
        alt=""
        width={32}
        height={32}
        priority
        style={{ filter: "brightness(1.3)" }}
      />
    </div>
  );
}

export function CarryGhost({ tool, pendingPhotoSrc, hidden }: Props) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  if (!pos || hidden) return null;

  if (tool === "scissors" || tool === "shape") return null;

  // Select mode — hand follows cursor
  if (tool === null) {
    return (
      <div
        className="carry-ghost carry-hand"
        style={{ left: pos.x, top: pos.y, transform: "translate(-22%, -10%)" }}
      >
        <Image
          src={asset("/icons/mouse.png")}
          alt=""
          width={56}
          height={56}
          priority
          style={{ filter: "brightness(1.3) saturate(1.05)" }}
        />
      </div>
    );
  }

  // Tape — roll positioned ABOVE cursor so tape draws downward from click point
  if (tool === "tape") {
    return (
      <>
        <div
          className="carry-ghost"
          style={{
            left: pos.x,
            top: pos.y,
            transform: "translate(-65%, -90%) rotate(-12deg)",
          }}
        >
          <Image
            src={asset("/icons/rolltape.png")}
            alt=""
            width={130}
            height={130}
            priority
            className="png-outline"
          />
        </div>
        <ClickPointer pos={pos} />
      </>
    );
  }

  // Pencil — pen tilted, click pointer on top
  if (tool === "pen" || tool === "arrow") {
    return (
      <>
        <div
          className="carry-ghost"
          style={{ left: pos.x, top: pos.y, transform: "translate(-30%, -85%) rotate(-25deg)" }}
        >
          <Image src={asset("/icons/pencil.png")} alt="" width={90} height={90} className="png-outline" />
        </div>
        <ClickPointer pos={pos} />
      </>
    );
  }

  // Object-placement tools — show tool icon offset + small mouse pointer at exact click point
  return (
    <>
      <div
        className="carry-ghost"
        style={{
          left: pos.x,
          top: pos.y,
          transform: "translate(15%, 15%)",
        }}
      >
        {tool === "photo" && pendingPhotoSrc && (
          <img
            src={pendingPhotoSrc}
            alt=""
            style={{
              width: 110,
              height: "auto",
              objectFit: "cover",
              display: "block",
              opacity: 0.9,
              boxShadow: "0 4px 12px rgba(0,0,0,0.18)",
            }}
          />
        )}
        {tool === "pin" && (
          <Image src={asset("/icons/pin.png")} alt="" width={70} height={70} className="png-outline" />
        )}
        {tool === "wax" && (
          <Image src={asset("/icons/stamp.png")} alt="" width={90} height={90} className="png-outline" />
        )}
        {tool === "sticker" && (
          <Image src={asset("/icons/sticker.png")} alt="" width={80} height={80} className="png-outline" style={{ transform: "rotate(-6deg)" }} />
        )}
        {tool === "memo" && (
          <Image src={asset("/icons/memo.png")} alt="" width={95} height={95} className="png-outline" />
        )}
        {tool === "text" && (
          <Image src={asset("/icons/keyboard.png")} alt="" width={130} height={130} className="png-outline" />
        )}
      </div>
      <ClickPointer pos={pos} />
    </>
  );
}
