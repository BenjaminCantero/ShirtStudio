import type { MouseEventHandler } from "react";
import { useEffect, useRef, useState } from "react";

export interface SliderProps {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

export function Slider({ value, onValueChange, min = 0, max = 100, step = 1 }: SliderProps) {
  const sliderRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const percent = ((value - min) / (max - min)) * 100;

  const onMouseDown: MouseEventHandler = () => {
    setIsDragging(true);
  };

  useEffect(() => {
    const handleMouseUp = () => {
      setIsDragging(false);
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!isDragging || !sliderRef.current) return;
      const rect = sliderRef.current.getBoundingClientRect();
      let pct = (event.clientX - rect.left) / rect.width;
      pct = Math.max(0, Math.min(1, pct));
      const newValue = min + pct * (max - min);
      const stepped = Math.round(newValue / step) * step;
      onValueChange(stepped);
    };

    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [isDragging, onValueChange, min, max, step]);

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onValueChange(Number(event.target.value));
  };

  return (
    <div className="relative h-4 w-full touch-none select-none">
      <input
        ref={sliderRef}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        onMouseDown={onMouseDown}
        className="peer accent-primary z-10 h-4 w-full cursor-pointer appearance-none bg-transparent opacity-0"
      />
      <div className="absolute left-0 top-1/2 h-1.5 w-full -translate-y-1/2 overflow-hidden rounded-full bg-surface-highest">
        <div
          className="bg-primary h-full transition-all duration-150 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div
        className="bg-primary ring-background pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-sm ring-2 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
        style={{ left: `${percent}%` }}
      />
    </div>
  );
}
