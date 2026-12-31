"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";

const LINES = ["You draw it.", "We print it.", "You wear it."];
/** Seconds at which each line's scene starts, and where the film ends. */
const SCENES = [0, 4.2, 6, 10.02];
/** The scene that visitors who prefer no motion see, standing still. */
const STILL = 7.6;

/** The owner's film. The headline is its timeline: choose a line to jump to that scene. */
export function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef<HTMLElement>(null);
  const stopped = useRef(false);
  const [scene, setScene] = useState(0);
  const [paused, setPaused] = useState(false);

  const show = (time: number) => {
    const n = time < SCENES[1] ? 0 : time < SCENES[2] ? 1 : 2;
    const part = Math.min(1, (time - SCENES[n]) / (SCENES[n + 1] - SCENES[n]));
    if (progress.current) progress.current.style.transform = `scaleX(${((n + part) / 3).toFixed(4)})`;
    setScene(n);
  };

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reveal = () => void (v.style.opacity = "1");
    const toStill = () => void (v.currentTime = STILL);
    v.muted = true;
    v.src = window.matchMedia("(max-width: 899px)").matches ? "/media/film-phone.mp4" : "/media/film-wide.mp4";
    v.addEventListener(calm ? "seeked" : "loadeddata", reveal, { once: true });
    if (calm) {
      stopped.current = true;
      v.addEventListener("loadeddata", toStill, { once: true });
      v.addEventListener("seeked", () => setPaused(true), { once: true });
    }

    let frame = 0;
    const tick = () => {
      if (!v.paused || calm) show(v.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    // Out of sight, the film rests.
    const eye = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) v.pause();
        else if (!stopped.current) v.play().catch(() => setPaused(true));
      },
      { threshold: 0.35 },
    );
    eye.observe(v);
    return () => {
      cancelAnimationFrame(frame);
      eye.disconnect();
      v.removeEventListener("loadeddata", toStill);
    };
  }, []);

  const hold = () => {
    const v = video.current;
    if (!v) return;
    stopped.current = !v.paused;
    setPaused(!v.paused);
    if (v.paused) void v.play().catch(() => setPaused(true));
    else v.pause();
  };
  const jump = (n: number) => {
    const v = video.current;
    if (!v || !Number.isFinite(v.duration)) return;
    v.currentTime = SCENES[n] + 0.02;
    show(v.currentTime);
  };

  return (
    <div className="hm-screen">
      <picture>
        <source media="(max-width: 899px)" srcSet="/media/film-phone.jpg" />
        {/* The still picture under the film. It must be ready at once, in the exact crop of the film. */}
        <img
          src="/media/film-wide.jpg"
          fetchPriority="high"
          alt="Three friends laughing in a forest, each in a printed tee. The person in front wears a dark green tee with a sun rising over mountains and a lake."
        />
      </picture>
      <video ref={video} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
      <div className="hm-scrim" />
      <button type="button" className="hm-hold" aria-label={paused ? "Play the film" : "Pause the film"} onClick={hold}>
        <Icon name={paused ? "play" : "pause"} />
      </button>
      <div className="hm-acts">
        <div className="hm-w">
          <div className="hm-track" aria-hidden="true">
            <i />
            <i ref={progress} />
          </div>
          <h1 aria-label={LINES.join(" ")}>
            {LINES.map((text, n) => (
              <button key={text} type="button" aria-current={scene === n} onClick={() => jump(n)} style={{ opacity: scene === n ? 1 : 0.78 }}>
                {text}
              </button>
            ))}
          </h1>
        </div>
      </div>
    </div>
  );
}
