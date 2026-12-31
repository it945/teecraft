"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";

const LINES = ["You draw it.", "We print it.", "You wear it."];
/** Seconds at which each line's scene starts, and where the film ends. */
const SCENES = [0, 4.2, 6, 10.02];
/** The scene that visitors who prefer no motion see, standing still. */
const STILL = 7.6;

const never = () => () => undefined;
const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The owner's film. The headline is its timeline: choose a line to jump to that scene. */
export function Film() {
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef<HTMLElement>(null);
  const stopped = useRef(false);
  const [scene, setScene] = useState(0);
  // Until the visitor or the browser decides, it plays, except for people who prefer less motion.
  const [held, setPaused] = useState<boolean | null>(null);
  const calmVisitor = useSyncExternalStore(never, prefersCalm, () => false);
  const paused = held ?? calmVisitor;

  const show = (time: number) => {
    const n = time < SCENES[1] ? 0 : time < SCENES[2] ? 1 : 2;
    const part = Math.min(1, (time - SCENES[n]) / (SCENES[n + 1] - SCENES[n]));
    if (progress.current) progress.current.style.transform = `scaleX(${((n + part) / 3).toFixed(4)})`;
    setScene(n);
  };

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const calm = prefersCalm();
    const reveal = () => void (v.style.opacity = "1");
    const toStill = () => void (v.currentTime = STILL);
    v.muted = true;
    v.addEventListener(calm ? "seeked" : "loadeddata", reveal, { once: true });
    if (calm) {
      stopped.current = true;
      v.addEventListener("loadeddata", toStill, { once: true });
    }

    let frame = 0;
    const tick = () => {
      if (!v.paused || calm) show(v.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    // The film is fetched when the visitor comes near it, not before.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        v.src = "/media/film-wide.mp4";
      },
      { rootMargin: "250px 0px" },
    );
    near.observe(v);
    // Out of sight, it rests.
    const eye = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) v.pause();
        else if (!stopped.current && v.src) v.play().catch(() => setPaused(true));
      },
      { threshold: 0.35 },
    );
    eye.observe(v);
    return () => {
      cancelAnimationFrame(frame);
      near.disconnect();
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
    <section id="film" className="hm-film" aria-label="The film">
      <div className="hm-screen">
        {/* The still picture under the film, in the exact crop of the film. */}
        <Image
          src="/media/film-wide.jpg"
          fill
          sizes="(max-width: 899px) 300vw, 100vw"
          alt="Three friends laughing in a forest, each in a printed tee. The person in front wears a dark green tee with a sun rising over mountains and a lake."
        />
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
            <h2 className="hm-lines" aria-label={LINES.join(" ")}>
              {LINES.map((text, n) => (
                <button key={text} type="button" aria-current={scene === n} onClick={() => jump(n)} style={{ opacity: scene === n ? 1 : 0.7 }}>
                  {text}
                </button>
              ))}
            </h2>
          </div>
        </div>
      </div>
    </section>
  );
}
