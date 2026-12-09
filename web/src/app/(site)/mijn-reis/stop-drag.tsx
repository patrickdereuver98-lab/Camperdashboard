"use client";

import type { PointerEvent, ReactNode } from "react";
import { MotionConfig, Reorder, useDragControls } from "motion/react";

/**
 * Het slepen van stops, met motion (±50 kB gz). Laad dit niet direct: `StopListGroup` in ./stop-list haalt het pas op
 * na het laden van de pagina of bij de eerste aanraking van een sleepgreep (taak 7 deel 2), zodat de lijst niet op
 * deze code wacht.
 */
export function DragList({ values, onReorder, children }: { values: string[]; onReorder: (order: string[]) => void; children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <Reorder.Group axis="y" values={values} onReorder={onReorder} as="ol" data-sleep="klaar">
        {children}
      </Reorder.Group>
    </MotionConfig>
  );
}

/** Eén sleepbare stop; `children` krijgt de functie die het slepen start vanaf de greep */
export function DragItem({
  value,
  onDragEnd,
  className,
  children,
}: {
  value: string;
  onDragEnd: () => void;
  className: string;
  children: (startDrag: (e: PointerEvent) => void) => ReactNode;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={value} dragListener={false} dragControls={controls} onDragEnd={onDragEnd} className={className} data-testid="trip-stop">
      {children((e) => controls.start(e))}
    </Reorder.Item>
  );
}
