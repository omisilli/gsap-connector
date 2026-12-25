"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ReactLenis, useLenis } from "lenis/react";
import { connectGsap } from "@plusguard/gsap-connector";
import { initFancybox } from "@plusguard/fancybox";
import { initImage } from "@plusguard/image";
import { initLoadingProgress, startLoading } from "@plusguard/loading-progress";
import { initScrollbar } from "@plusguard/scrollbar";
import "lenis/dist/lenis.css";
import "@plusguard/image/index.css";
import "@plusguard/skeleton/index.css";
import "@plusguard/loading-progress/index.css";
import "@plusguard/fancybox/index.css";
import "@plusguard/scrollbar/index.css";
import "../example.css";
// Demo only: the box at the top left. On a site, leave both out.
import { DemoWait, readWait } from "./DemoWait";
import "../demo.css";

/*
 * gsap-connector, in practice: the same page as examples/react, the way we would
 * build it on a site — with our other packages doing their part.
 *
 *   image              the banner's picture, the film's cover and the photo
 *                      behind the word: a grey ground until each is there
 *   skeleton           grey before the data: the banner's picture, words and
 *                      card, the pinned strip's cards, the box that arrives
 *                      late — each the size of the real one
 *   loading-progress   the line along the top until all of it is there
 *   fancybox           the film on the banner's card, opened large
 *   scrollbar, Lenis   Plus Scroll: the page's scroll and its bar — what we
 *                      recommend; the page works the same without them. The
 *                      connector runs Lenis on GSAP's clock
 *
 * Every picture is a <picture>: AVIF where the browser takes it, JPEG where not,
 * and of either the file as wide as the picture is on this screen.
 *
 * On the skeleton every site of ours has: .pg-body > .pg-bodyUp +
 * .pg-bodyDown.
 *
 * Next (App Router). Mount once, high in the tree — the root layout:
 *
 *   <body>
 *       <LoadingLine />
 *       <PlusGuard />
 *       <SmoothScroll />
 *       <Bar />
 *       <GsapConnector />
 *       <div className="pg-body">…</div>
 *   </body>
 *
 * On Next, loading-progress wants to hear of a route change as well:
 * doneLoading(), in its README.
 */
export function PlusGuard() {
    useEffect(() => {
        const stops = [initLoadingProgress(), initImage(), initScrollbar(), initFancybox()];
        return () => stops.reverse().forEach((stop) => stop());
    }, []);
    return null;
}

/* Written "loading": it runs from the first paint, and fills once the page has
   loaded and nothing on it is aria-busy any more. */
export function LoadingLine() {
    return <div data-pg-loading-progress="" data-pg-loading-progress-state="loading" suppressHydrationWarning />;
}

/* Plus Scroll, recommended: Lenis and our own bar. Either works without the
   other, and there is nothing to hand over: the bar reads the real scroll, which
   Lenis moves. autoToggle stops Lenis while fancybox's window locks the page. */
export function SmoothScroll() {
    return (
        <ReactLenis root options={{ autoRaf: true, autoToggle: true }}>
            <BarPress />
        </ReactLenis>
    );
}

/* The bar taken hold of: a glide still running stops there. */
function BarPress() {
    const lenis = useLenis();
    useEffect(() => {
        if (!lenis) return;
        const onPress = (e: PointerEvent) => {
            if ((e.target as Element).closest('[data-pg-scrollbar=""]')) lenis.scrollTo(lenis.scroll, { immediate: true });
        };
        addEventListener("pointerdown", onPress, true);
        return () => removeEventListener("pointerdown", onPress, true);
    }, [lenis]);
    return null;
}

/* The page's bar: the strip along the edge, the grip you hold, the thumb you
   see. Left out, the browser's own shows. */
export function Bar() {
    return (
        <div data-pg-scrollbar="">
            <div data-pg-scrollbar-grip="">
                <div data-pg-scrollbar-thumb="" />
            </div>
        </div>
    );
}

/* The server, played by a timer: on a site, a fetch. It takes as long as the box
   at the top left says. The line at the top runs meanwhile. */
function useServer(): boolean {
    const [ready, setReady] = useState(false);
    useEffect(() => {
        const done = startLoading();
        const timer = setTimeout(() => {
            setReady(true);
            done();
        }, readWait());
        return () => {
            clearTimeout(timer);
            done();
        };
    }, []);
    return ready;
}

/* A picture's files, by width: files("car", [960, 1920], "avif"). */
const files = (name: string, widths: number[], type: "avif" | "jpg") => widths.map((w) => `/images/${name}-${w}.${type} ${w}w`).join(", ");

/* A picture that covers a box the screen's size is as wide as the screen — or, on
   a tall one, as its height makes it. */
const COVER_WIDE = "max(100vw, 177.78svh)"; // 16:9
const COVER_TALL = "max(100vw, 56.3svh)"; // 9:16

/*
 * GSAP is the site's own — npm install gsap @gsap/react —
 * registered once, here. Import gsap from this file everywhere else, so the
 * page has one copy: the one connected below.
 */
gsap.registerPlugin(ScrollTrigger, useGSAP);
export { gsap, ScrollTrigger, useGSAP };

/*
 * Mount once, in the root layout:
 *
 *   <body>
 *       <GsapConnector />
 *       {children}
 *   </body>
 *
 * useLenis finds the root Lenis (<ReactLenis root>) from outside its
 * provider too, and is undefined on a page without one: the same component
 * serves both, and follows Lenis as routes come and go. With Lenis, keep
 * its own loop as it is (autoRaf) — the connector switches it to GSAP's
 * ticker, and back when it lets go.
 */
export function GsapConnector() {
    const lenis = useLenis();
    useEffect(() => connectGsap({ gsap, ScrollTrigger, lenis }), [lenis]);
    return null;
}

/*
 * Animations: useGSAP, scoped to a section — selectors find only what is
 * inside it, and everything it made is reverted when it unmounts.
 *
 * A card that widens as it scrolls through — scrub: true, tied to the
 * scroll itself: scroll back, it narrows. markers: ScrollTrigger's own
 * lines, while you build it.
 *
 *   .card { width: 6rem; height: 10rem; border-radius: 0.75rem; }
 */
export function WidenOnScroll({ markers = false }: { markers?: boolean }) {
    const section = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            gsap.fromTo(
                ".card",
                { width: "6rem" },
                {
                    width: "100%",
                    ease: "none",
                    scrollTrigger: { trigger: ".card", start: "top 85%", end: "top 25%", scrub: true, markers },
                },
            );
        },
        { scope: section, dependencies: [markers] },
    );

    return (
        <div ref={section}>
            <div className="card" />
        </div>
    );
}

/* Pinned: the section stands still while its strip slides across. Pinning
   adds height to the page; the connector refreshes the triggers after it. Its
   cards are the server's: grey ones until they are here, the same size, so the
   distance the strip slides is right from the start.

     .pin { height: 100svh; overflow: hidden; display: flex; align-items: center; }
     .strip { display: flex; gap: 1.5rem; padding-inline: 1.5rem; }
     .strip div { flex: 0 0 min(70vw, 32rem); height: 50svh; } */
export function PinnedStrip() {
    const section = useRef<HTMLElement>(null);
    const strip = useRef<HTMLDivElement>(null);
    const ready = useServer();

    useGSAP(
        () => {
            const width = () => (strip.current?.scrollWidth ?? 0) - innerWidth;
            gsap.to(strip.current, {
                x: () => -width(),
                ease: "none",
                scrollTrigger: {
                    trigger: section.current,
                    start: "top top",
                    end: () => `+=${width()}`,
                    scrub: true,
                    pin: true,
                    invalidateOnRefresh: true,
                },
            });
        },
        { scope: section },
    );

    return (
        <section ref={section} className="pin">
            <div ref={strip} className="strip" aria-busy={!ready} aria-label={ready ? undefined : "Loading the cards"}>
                {[1, 2, 3, 4].map((n) =>
                    ready ? <div key={n}>{n}</div> : <div key={n} data-pg-skeleton="" aria-hidden="true" />,
                )}
            </div>
        </section>
    );
}

/* What arrives late: its box at once, grey and as tall — the page changes height
   here, once — then what it holds. */
export function Late() {
    const ready = useServer();
    return ready ? <div>Arrived late — 200px</div> : <div data-pg-skeleton="" aria-busy="true" aria-label="Loading" />;
}

/*
 * Recipe — a word that opens onto a picture (see the README; its CSS goes in
 * the site's stylesheet, the classes below are the README's). The section
 * is 325svh tall from the server's HTML and its stage sticks: CSS sticky,
 * not pin, so a reload lands where it should. Over the photo, a black cover
 * with the word in white, blended "darken": the photo shows through the
 * letters. The word grows from its --pg-gsap-connector-reveal-origin until
 * its stroke covers the screen; at the end the cover fades, for a word whose
 * point sits on a gap; the moment the picture is whole, the section scrolls
 * on.
 *
 * origin: the point the word grows from, as fractions of the word. Put it
 * in the middle of a stroke near the centre — that stroke grows over the
 * screen and the picture opens out of the letter; for AUDI in this font,
 * the right leg of the U: "54% 50%". Another word or font, another value.
 * It is passed on as --pg-gsap-connector-reveal-origin, so a stylesheet
 * may set its own per breakpoint instead.
 *
 * once: only the first time — once the picture is whole the scene lets go
 * of the scroll, stays open and shrinks to one screen, remembered for the
 * tab. Off (the default): every time, both ways.
 *
 * picture: the photo, a <picture> of its own; grey, and the word reads in it,
 * until it is there.
 *
 * length: the scroll the scene takes — --pg-gsap-connector-reveal-length,
 * 225svh by default. Shorter is faster. id: for a link with a # to it.
 */
const PLAYED = "data-pg-gsap-connector-reveal-played";

export function WordReveal({
    picture,
    word = "AUDI",
    origin = "54% 50%",
    once = false,
    length,
    id: ownId,
}: {
    picture: ReactNode;
    word?: string;
    origin?: string;
    once?: boolean;
    length?: string;
    id?: string;
}) {
    const section = useRef<HTMLElement>(null);
    const lenis = useLenis();
    const autoId = `pg-gsap-connector-reveal-${useId().replace(/[^\w-]/g, "")}`;
    const id = ownId ?? autoId; // one key per scene

    useGSAP(
        () => {
            const scene = section.current;
            if (!scene) return;
            const playedKey = `pg-gsap-connector-reveal:${location.pathname}#${scene.id}`;
            let played = false;
            try {
                played = once && !!sessionStorage.getItem(playedKey);
            } catch {}
            scene.toggleAttribute(PLAYED, played); // a client-side visit: the early script did not run
            if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
                gsap.set(".pg-gsap-connector-reveal-cover", { autoAlpha: 0 });
                return;
            }
            if (played) return; // one screen, the picture open — the CSS does it

            // Whole: the trigger goes, the timeline stays — finished; the
            // section is one screen from now on, the scroll kept on what it
            // showed.
            const stayOpen = (st: ScrollTrigger) => {
                if (st.progress < 0.99) return;
                const timeline = st.animation;
                st.kill(false, true);
                gsap.to(timeline!, { progress: 1, duration: 0.4, ease: "power1.out" });
                try {
                    sessionStorage.setItem(playedKey, "1");
                } catch {}
                const stage = scene.firstElementChild!;
                const before = stage.getBoundingClientRect().top;
                scene.setAttribute(PLAYED, "");
                const shift = stage.getBoundingClientRect().top - before;
                if (shift) {
                    const top = scrollY + shift;
                    if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
                    else scrollTo({ top, behavior: "instant" });
                }
                requestAnimationFrame(() => ScrollTrigger.refresh()); // the page below moved
            };
            gsap.timeline({
                scrollTrigger: {
                    trigger: scene,
                    start: "top top",
                    end: "bottom bottom",
                    scrub: lenis ? true : 1, // one smoothing
                    onUpdate: once ? stayOpen : undefined,
                    onRefresh: once ? stayOpen : undefined, // a load below it
                },
            })
                .fromTo(".pg-gsap-connector-reveal-word", { scale: 1 }, { scale: 60, ease: "power3.in", duration: 1 }, 0)
                .fromTo(".pg-gsap-connector-reveal-cover", { autoAlpha: 1 }, { autoAlpha: 0, ease: "power1.inOut", duration: 0.15 }, 0.85);
        },
        { scope: section, dependencies: [lenis, word, origin, once, length], revertOnUpdate: true },
    );

    return (
        <>
            <section
                ref={section}
                id={id}
                className="pg-gsap-connector-reveal"
                data-pg-gsap-connector-reveal={once ? "once" : undefined}
                style={length ? ({ "--pg-gsap-connector-reveal-length": length } as CSSProperties) : undefined}
                suppressHydrationWarning // the early script may mark it played
            >
                <div className="pg-gsap-connector-reveal-stage">
                    <div className="pg-imageGroup" data-pg-image-frame="">
                        {picture}
                    </div>
                    <div className="pg-gsap-connector-reveal-cover" aria-hidden="true">
                        <span
                            className="pg-gsap-connector-reveal-word"
                            style={{ "--pg-gsap-connector-reveal-origin": origin } as CSSProperties}
                        >
                            {word}
                        </span>
                    </div>
                </div>
            </section>
            {/* Played already in this tab: one screen tall before the page is
                drawn, so a reload lands where it was. */}
            {once && (
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(s){try{if(sessionStorage.getItem("pg-gsap-connector-reveal:"+location.pathname+"#"+s.id))s.setAttribute("${PLAYED}","")}catch(e){}})(document.getElementById(${JSON.stringify(id)}))`,
                    }}
                />
            )}
        </>
    );
}

/*
 * Recipe — a video that grows as it passes (see the README; its CSS goes in
 * the site's stylesheet, the classes below are the README's). 16:9 in the
 * page; as it comes to the middle of the screen it grows to its box — the
 * whole area by default, or --pg-gsap-connector-grow-to-width / -to-height
 * — and as the page goes on it shrinks back. Nothing is pinned. The section
 * is one screen, 100svh, from the server's HTML: the room it grows in is
 * already there. GSAP moves --pg-gsap-connector-grow-progress, 0 to 1 and
 * back; the CSS works the size out from it.
 *
 * It plays while the section is in sight and stops when it is not —
 * unless the viewer stopped it. autoplay={false}: it waits for play from
 * the start; once played, it plays in sight like the other. poster: the
 * picture shown while it waits. It starts muted; the sound button turns
 * it on.
 *
 * phoneSrc: a phone's own video; src is then for screens from wideMedia up
 * (48rem by default), chosen as the page loads — <source media>, the
 * browser's own choice. What it grows to per screen size is the
 * stylesheet's: --pg-gsap-connector-grow-to-height: auto, and 100% from
 * 48rem up, gives 16:9 on a phone, the whole area elsewhere. className and style go on the section,
 * for that: --pg-gsap-connector-grow-to-width / -to-height, -width (its
 * size at rest), -radius.
 */
export function VideoGrow({
    src,
    phoneSrc,
    wideMedia = "(min-width: 48rem)",
    poster,
    label,
    autoplay = true,
    id,
    className,
    style,
}: {
    src: string;
    phoneSrc?: string;
    wideMedia?: string;
    poster?: string;
    label: string;
    autoplay?: boolean;
    id?: string;
    className?: string;
    style?: CSSProperties;
}) {
    const section = useRef<HTMLElement>(null);
    const frame = useRef<HTMLDivElement>(null);
    const video = useRef<HTMLVideoElement>(null);
    const stopped = useRef(!autoplay); // by the viewer, or waiting from the start
    useEffect(() => {
        stopped.current = !autoplay;
    }, [autoplay]);
    const lenis = useLenis();
    const [playing, setPlaying] = useState(false);
    const [muted, setMuted] = useState(true);
    const [full, setFull] = useState(false);

    // The size.
    useGSAP(
        () => {
            if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            gsap.timeline({
                scrollTrigger: { trigger: section.current, start: "top bottom", end: "bottom top", scrub: lenis ? true : 1 }, // one smoothing
            })
                .fromTo(frame.current, { "--pg-gsap-connector-grow-progress": 0 }, { "--pg-gsap-connector-grow-progress": 1, ease: "power1.inOut", duration: 0.25 }, 0.2)
                .to(frame.current, { "--pg-gsap-connector-grow-progress": 0, ease: "power1.inOut", duration: 0.25 }, 0.55)
                .set({}, {}, 1);
        },
        { scope: section, dependencies: [lenis], revertOnUpdate: true },
    );

    // The video: in sight or not, and its state for the buttons.
    useEffect(() => {
        const scene = section.current;
        const v = video.current;
        if (!scene || !v) return;
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) stopped.current = true;
        const show = () => {
            setPlaying(!v.paused);
            setMuted(v.muted);
        };
        const onFull = () => setFull(document.fullscreenElement === frame.current);
        const types = ["play", "pause", "volumechange"] as const;
        types.forEach((type) => v.addEventListener(type, show));
        document.addEventListener("fullscreenchange", onFull);
        const sight = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !stopped.current) v.play().catch(() => {});
                if (!entry.isIntersecting) v.pause();
            },
            { threshold: 0.25 },
        );
        sight.observe(scene);
        return () => {
            sight.disconnect();
            types.forEach((type) => v.removeEventListener(type, show));
            document.removeEventListener("fullscreenchange", onFull);
        };
    }, []);

    const togglePlay = () => {
        const v = video.current!;
        stopped.current = !v.paused;
        if (stopped.current) v.pause();
        else v.play().catch(() => {});
    };
    const toggleSound = () => {
        video.current!.muted = !video.current!.muted;
    };
    const toggleFull = () => {
        const v = video.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else if (frame.current?.requestFullscreen) frame.current.requestFullscreen().catch(() => {});
        else v.webkitEnterFullscreen?.(); // iPhone: the video alone
    };

    return (
        <section
            ref={section}
            id={id}
            className={["pg-gsap-connector-grow", className].filter(Boolean).join(" ")}
            style={style}
            data-pg-gsap-connector-grow-autoplay={autoplay ? undefined : "false"}
        >
            <div className="pg-gsap-connector-grow-to">
                <div
                    ref={frame}
                    className="pg-gsap-connector-grow-frame"
                    data-pg-gsap-connector-grow-playing={playing ? "" : undefined}
                    data-pg-gsap-connector-grow-muted={muted ? "" : undefined}
                >
                    <video ref={video} src={phoneSrc ? undefined : src} poster={poster} muted loop playsInline preload="metadata" aria-label={label}>
                        {phoneSrc && <source src={src} media={wideMedia} type="video/mp4" />}
                        {phoneSrc && <source src={phoneSrc} type="video/mp4" />}
                    </video>
                    <div className="pg-gsap-connector-grow-buttons">
                        <button type="button" onClick={toggleSound} aria-label={muted ? "Sound on" : "Sound off"}>
                            <svg className="is-muted" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6" />
                            </svg>
                            <svg className="is-sound" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M4 9h4l5-4v14l-5-4H4zM17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12" />
                            </svg>
                        </button>
                        <button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
                            <svg className="is-play" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M8 5.5v13l10.5-6.5z" />
                            </svg>
                            <svg className="is-pause" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M9 5v14M15 5v14" />
                            </svg>
                        </button>
                        <button type="button" onClick={toggleFull} aria-label={full ? "Leave full screen" : "Full screen"}>
                            <svg className="is-expand" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                            </svg>
                            <svg className="is-shrink" viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}

/*
 * Recipe — a banner the page slides over. The banner stays at the top and
 * the page comes up over it: no package of its own, a little CSS and a
 * tween or two. Put it first in the page; children are what comes after it — one
 * box with its own ground, above the banner.
 *
 *   .pg-gsap-connector-banner { position: sticky; top: 0; height: 100svh; overflow: clip; isolation: isolate; background: #000; }
 *   .pg-gsap-connector-banner-shade { position: absolute; inset: 0; z-index: 10; background: #000; opacity: 0; pointer-events: none; }
 *   .pg-gsap-connector-banner[data-pg-gsap-connector-banner-covered] { visibility: hidden; }
 *   .pg-gsap-connector-over { position: relative; z-index: 1; background: var(--bg); }
 *
 * Sticky, first in <body>: it stays for the whole page, and the box after
 * it begins right under it — no margin of a screen's height. One stretch of
 * scroll, on the box: its top from the screen's foot to the screen's top —
 * then it covers the banner. Over it the banner moves up a share of its
 * height (yPercent: every screen feels the same) — 70% of it unless move says
 * otherwise: {25} slower, {100} as fast as the page; {false}: it stays where
 * it is. darken: a dark comes over it too, 0 to 1 — off unless asked.
 *
 * Covered, the banner is hidden — not drawn, not reached by a key — and
 * onCovered tells you, to hold a film or a slider in it: true as it is
 * covered, false as it shows again. One smoothing: scrub true with Lenis, 1 without.
 */
export function SlideOverBanner({
    banner,
    children,
    move = 70,
    darken = false,
    onCovered,
    label = "Banner",
    id = "content",
}: {
    banner: ReactNode;
    children: ReactNode;
    /** How far it moves up as the page comes, a share of its own height: 70 unless set — or false. */
    move?: number | false;
    /** A dark comes over it — off unless asked. */
    darken?: boolean;
    onCovered?: (covered: boolean) => void;
    label?: string;
    /** The box's id — the banner's down button links to it. */
    id?: string;
}) {
    const root = useRef<HTMLDivElement>(null);
    const lenis = useLenis();
    const told = useRef(onCovered);
    told.current = onCovered;

    useGSAP(
        () => {
            const top = root.current;
            const bar = top?.querySelector<HTMLElement>(".pg-gsap-connector-banner");
            const over = top?.querySelector<HTMLElement>(".pg-gsap-connector-over");
            if (!bar || !over) return;
            const stretch = { trigger: over, start: "top bottom", end: "top top", scrub: lenis ? true : 1 };
            if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
                if (move) gsap.fromTo(bar, { yPercent: 0 }, { yPercent: -move, ease: "none", scrollTrigger: stretch });
                if (darken) {
                    gsap.fromTo(".pg-gsap-connector-banner-shade", { opacity: 0 }, { opacity: 1, ease: "none", scrollTrigger: stretch });
                }
            }
            const COVERED = "data-pg-gsap-connector-banner-covered";
            const cover = (st: ScrollTrigger) => {
                const covered = st.progress >= 1;
                if (covered === bar.hasAttribute(COVERED)) return;
                bar.toggleAttribute(COVERED, covered);
                told.current?.(covered);
            };
            // onRefresh: a reload, or a # link, that lands below it.
            ScrollTrigger.create({ trigger: over, start: "top bottom", end: "top top", onUpdate: cover, onRefresh: cover });
            return () => {
                if (bar.hasAttribute(COVERED)) told.current?.(false);
                bar.removeAttribute(COVERED);
            };
        },
        { scope: root, dependencies: [lenis, move, darken], revertOnUpdate: true },
    );

    return (
        <div ref={root}>
            <section className="pg-gsap-connector-banner" aria-label={label} data-pg-gsap-connector-banner-darken={darken ? "" : undefined}>
                {banner}
                <div className="pg-gsap-connector-banner-shade" aria-hidden="true" />
            </section>
            <div className="pg-gsap-connector-over" id={id}>
                {children}
            </div>
        </div>
    );
}

/* The photo behind the word. */
export function Car() {
    const widths = [960, 1440, 1920];
    return (
        <picture>
            <source type="image/avif" srcSet={files("car", widths, "avif")} sizes={COVER_WIDE} />
            <img
                data-pg-image=""
                suppressHydrationWarning
                loading="lazy"
                src="/images/car-1440.jpg"
                srcSet={files("car", widths, "jpg")}
                sizes={COVER_WIDE}
                width={1920}
                height={1080}
                alt="AUDI — a car, seen through the letters"
            />
        </picture>
    );
}

/*
 * The banner here: a picture, its words, and the film on a card at the
 * corner — as @plusguard/video's example has it. The card opens the film in
 * @plusguard/fancybox's window: the example's, not the recipe's. All of it is the
 * server's: grey until then, in the same places and as tall. A phone has a
 * picture of its own, upright.
 */
const FILMS = "https://cdn.jsdelivr.net/gh/omisilli/video@v1.0.0/examples/media/";

export function BannerEntrance() {
    const city = { media: "(min-width: 48rem)", sizes: COVER_WIDE, width: 1920, height: 1080 };
    const film = { media: "(min-width: 48rem)", sizes: "17rem", width: 1280, height: 720 };
    const ready = useServer();
    if (!ready)
        return (
            <div className="entrance" aria-busy="true" aria-label="Loading the banner">
                <div className="entrance-picture" data-pg-skeleton="" aria-hidden="true" />
                <div className="entrance-words" aria-hidden="true">
                    <h2 data-pg-skeleton="text" />
                    <p data-pg-skeleton="text" />
                </div>
                <div className="entrance-card" aria-hidden="true">
                    <div className="pg-imageGroup" data-pg-skeleton="" />
                    <span data-pg-skeleton="text" />
                </div>
            </div>
        );
    return (
        <div className="entrance" aria-busy="false">
            <div className="pg-imageGroup entrance-picture" data-pg-image-frame="">
                <picture>
                    <source {...city} type="image/avif" srcSet={files("city", [960, 1440, 1920], "avif")} />
                    <source {...city} srcSet={files("city", [960, 1440, 1920], "jpg")} />
                    <source type="image/avif" srcSet={files("city-phone", [400, 608], "avif")} sizes={COVER_TALL} />
                    <img
                        data-pg-image=""
                        suppressHydrationWarning
                        fetchPriority="high"
                        src="/images/city-phone-608.jpg"
                        srcSet={files("city-phone", [400, 608], "jpg")}
                        sizes={COVER_TALL}
                        width={608}
                        height={1080}
                        alt=""
                    />
                </picture>
            </div>
            <div className="entrance-words">
                <h2>The city, from above</h2>
                <p>Scroll, and the page comes up over the picture. The film waits on the card and opens large.</p>
            </div>
            <a
                className="entrance-card"
                href={`${FILMS}film-phone.mp4`}
                data-pg-fancybox="entrance"
                data-pg-fancybox-files={`${FILMS}film.mp4 48rem`}
                data-pg-fancybox-caption="Cities by the water"
            >
                <div className="pg-imageGroup" data-pg-image-frame="">
                    <picture>
                        <source {...film} type="image/avif" srcSet={files("film", [320, 640, 960], "avif")} />
                        <source {...film} srcSet={files("film", [320, 640, 960], "jpg")} />
                        <source type="image/avif" srcSet={files("film-phone", [360, 720], "avif")} sizes="13.5rem" />
                        <img
                            data-pg-image=""
                            suppressHydrationWarning
                            loading="lazy"
                            src="/images/film-phone-360.jpg"
                            srcSet={files("film-phone", [360, 720], "jpg")}
                            sizes="13.5rem"
                            width={720}
                            height={900}
                            alt=""
                        />
                    </picture>
                    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M8 5.5v13l10.5-6.5z" />
                    </svg>
                </div>
                <span>
                    <b>Watch the film</b> 40 sec
                </span>
            </a>
        </div>
    );
}

/* ---------------------------------------------------------------------
 * The example page, as the static one: the same sections, in the same
 * order, and the same switches in the address — ?nolenis, ?nobar, ?off (without
 * the connector), ?move, ?darken, ?once, ?length, ?autoplay=off, ?growto. Each is a link
 * to this page with the others kept, read once the page is on screen.
 * ------------------------------------------------------------------- */

function useQuery(): URLSearchParams {
    const [query, setQuery] = useState(() => new URLSearchParams());
    useEffect(() => setQuery(new URLSearchParams(location.search)), []);
    return query;
}

/* This page's address with one switch set or cleared, the others kept. */
function link(query: URLSearchParams, name: string, on: boolean, value = "") {
    const next = new URLSearchParams(query);
    if (on) next.set(name, value);
    else next.delete(name);
    return `?${next.toString().replace(/=(&|$)/g, "$1")}`;
}

/* A switch: a link, marked when it is the one in force. */
function Switch({ href, current, children, onClick }: { href: string; current: boolean; children: string; onClick?: () => void }) {
    return (
        <a href={href} aria-current={current ? "true" : undefined} onClick={onClick}>
            {children}
        </a>
    );
}

/* What is running — redrawn on every refresh, so the card's start moves
   here as the page grows (or does not, without the connector). */
function Status({ connected }: { connected: boolean }) {
    const lenis = useLenis();
    const [text, setText] = useState("");
    useEffect(() => {
        const show = () => {
            const t = ScrollTrigger.getAll().find((st) => st.trigger?.classList.contains("card"));
            setText(
                `connector    : ${connected ? "on" : "off"}\n` +
                    `Lenis        : ${lenis ? (lenis.options.autoRaf ? "its own loop" : "on GSAP's ticker") : "none — the browser's scroll"}\n` +
                    `card trigger : starts at ${t ? Math.round(t.start) : "…"}px`,
            );
        };
        show();
        ScrollTrigger.addEventListener("refresh", show);
        return () => ScrollTrigger.removeEventListener("refresh", show);
    }, [connected, lenis]);
    return <div className="status">{text}</div>;
}

const GROW_TO: Record<string, { className?: string; style?: CSSProperties }> = {
    full: {},
    wide: { style: { "--pg-gsap-connector-grow-to-height": "auto" } as CSSProperties },
    "1200": { style: { "--pg-gsap-connector-grow-to-width": "min(100%, 1200px)", "--pg-gsap-connector-grow-to-height": "auto" } as CSSProperties },
    split: { className: "growto-split" },
};

export default function InPractice() {
    const query = useQuery();
    const withLenis = !query.has("nolenis");
    const withBar = !query.has("nobar");
    const connected = !query.has("off");
    const once = query.has("once");
    const length = /^\d+$/.test(query.get("length") ?? "") ? query.get("length")! : "225";
    const autoplayOff = query.get("autoplay") === "off";
    const growTo = ["wide", "1200", "split"].includes(query.get("growto") ?? "") ? query.get("growto")! : "full";
    const moveNow = ["25", "50", "100", "false"].includes(query.get("move") ?? "") ? query.get("move")! : "70";
    const darken = query.has("darken");
    const [late, setLate] = useState(0);

    return (
        <>
            {/* Demo only: how long the made-up server takes. */}
            <DemoWait />
            <LoadingLine />
            <PlusGuard />
            {withLenis && <SmoothScroll />}
            {withBar && <Bar />}
            {connected && <GsapConnector />}

            {/* The skeleton: the page in .pg-bodyUp, the footer in .pg-bodyDown. What
                is fixed over the page stands outside it. */}
            <div className="pg-body">
                <div className="pg-bodyUp">
                    <SlideOverBanner banner={<BannerEntrance />} label="Istanbul from above" move={moveNow === "false" ? false : Number(moveNow)} darken={darken}>
                    <main>
                    <div className="page" data-pg-scrollbar-gutter="">
                        <header>
                            <h1>gsap-connector</h1>
                            <p>
                                GSAP&apos;s ScrollTrigger and the page, with or without Lenis. GSAP itself is loaded by the
                                page — the connector takes it: <code>connectGsap({"{ gsap, ScrollTrigger, lenis }"})</code>.
                            </p>
                            <div className="row">
                                <Switch href={link(query, "nolenis", false)} current={withLenis}>
                                    With Lenis
                                </Switch>
                                <Switch href={link(query, "nolenis", true)} current={!withLenis}>
                                    Without Lenis
                                </Switch>
                                <Switch href={link(query, "off", connected)} current={!connected}>
                                    {connected ? "Without the connector" : "With the connector"}
                                </Switch>
                            </div>
                            <div className="row">
                                <Switch href={link(query, "nobar", false)} current={withBar}>
                                    Our scrollbar
                                </Switch>
                                <Switch href={link(query, "nobar", true)} current={!withBar}>
                                    Browser&apos;s
                                </Switch>
                            </div>
                            <SchemeSwitch />
                        </header>

                        <section>
                            <h2>What is running</h2>
                            <Status connected={connected} />
                        </section>

                        <section>
                            <h2>Recipe — a banner the page slides over</h2>
                            <p>
                                The banner at the top stays where it is, and the page comes up over it — no package of its own:
                                a little CSS and a tween or two. The banner is first in <code>.pg-bodyUp</code> and{" "}
                                <code>position: sticky</code>; everything after it is one box with its own ground, above it. As
                                the box comes, the banner moves up, slower than the page; once the box covers the screen the banner
                                is hidden.
                            </p>
                            <p>
                                One trigger, on the box: from its top at the screen&apos;s foot (<code>start: &quot;top bottom&quot;</code>)
                                to its top at the screen&apos;s top (<code>end: &quot;top top&quot;</code>) — the scroll it takes to
                                cover the banner, a screen&apos;s height on any screen. <code>yPercent: -70</code> moves the banner
                                70% of its own height in that time — a share of its height, not pixels, so a phone and a wide
                                screen feel the same. With Lenis{" "}
                                <code>scrub: true</code>, without it <code>scrub: 1</code> — smoothed once.
                            </p>
                            <p>
                                How far it moves is <code>move</code>, a share of its own height: <code>70</code> unless it says
                                otherwise. Less is slower — <code>25</code> keeps it nearly where it is; <code>100</code> is as
                                fast as the page — it goes with it. <code>false</code>: it stays where it is. Any number works.
                            </p>
                            <div className="row">
                                {(
                                    [
                                        ["25", "-25%"],
                                        ["50", "-50%"],
                                        ["70", "-70%"],
                                        ["100", "-100%"],
                                        ["false", "Stays where it is"],
                                    ] as const
                                ).map(([value, text]) => (
                                    <Switch key={value} href={link(query, "move", value !== "70", value)} current={moveNow === value}>
                                        {text}
                                    </Switch>
                                ))}
                            </div>
                            <p>
                                It darkens too, if you want it — off unless asked: <code>darken</code> on the banner, and a dark
                                from <code>0</code> to <code>1</code> comes over it as the box comes.
                            </p>
                            <div className="row">
                                <Switch href={link(query, "darken", false)} current={!darken}>
                                    No dark
                                </Switch>
                                <Switch href={link(query, "darken", true)} current={darken}>
                                    Darkens
                                </Switch>
                            </div>
                            <p>
                                The banner here is a picture, its words, and the film on a card, opened large by
                                @plusguard/fancybox; any banner works the same — a slider, a video, words.
                            </p>
                        </section>

                        <section>
                            <h2>The page grows — the trigger moves with it</h2>
                            <p>
                                Content that arrives late — a list loaded after the page, an image, an accordion — moves
                                everything below it. ScrollTrigger measures its start and end on load and resize only; the
                                connector refreshes them when the page changes height. Grow the page, and the card&apos;s start
                                in &quot;What is running&quot; moves with it, and the card widens in its place all the same — or,
                                without the connector, both stay where they were. The box comes grey at once, as tall as it
                                will be, and the line along the top runs until the server has answered: the triggers move
                                once, not twice.
                            </p>
                            <div className="row">
                                <button type="button" onClick={() => setLate((n) => n + 1)}>
                                    Grow the page above the card
                                </button>
                                <button type="button" onClick={() => setLate((n) => Math.max(0, n - 1))}>
                                    Take it away
                                </button>
                            </div>
                        </section>

                        <div className="grown">
                            {Array.from({ length: late }, (_, i) => (
                                <Late key={i} />
                            ))}
                        </div>

                        <section>
                            <h2>A card that widens as it scrolls through</h2>
                            <p>
                                <code>scrub: true</code> — tied to the scroll itself: scroll back, it narrows. With Lenis the
                                scroll glides, and the card glides with it.
                            </p>
                        </section>
                        <div className="space" />
                        <WidenOnScroll />
                        <div className="space" />
                    </div>

                    <PinnedStrip />

                    <div className="page" data-pg-scrollbar-gutter="">
                        <section>
                            <h2>Pinned, with or without Lenis</h2>
                            <p>
                                The section above stood still while its strip slid across — <code>pin: true</code>, scrubbed by
                                the scroll. Pinning adds height to the page; the connector refreshes the triggers after it. Its
                                cards come from the server: the grey ones are as wide, so the strip slides the same distance.
                            </p>
                        </section>
                        <section>
                            <h2>A reload, or a link with a #, lands in the right place</h2>
                            <p>
                                Reload the page down here: you are where you were. With Lenis, the triggers are made only after
                                Lenis has loaded — after the page itself — so the pin adds its height to a page the browser has
                                already measured, and the scroll would come back short by that height. The connector keeps the
                                scroll for the tab and puts it back once the triggers are refreshed.
                            </p>
                            <p>
                                An address with a <code>#</code> goes straight to its element — a link shared to the recipe
                                below opens on the recipe, not a pin&apos;s height above it. Open it in a new tab; then the same
                                without the connector, and see where it lands. A hidden element (a closed tab) is left to the
                                page&apos;s own anchor code; <code>restoreScroll: false</code> turns all of this off.
                            </p>
                            <div className="row">
                                <a href={`${link(query, "off", false)}#reveal`} target="_blank" rel="noreferrer">
                                    Open #reveal in a new tab
                                </a>
                                <a href={`${link(query, "off", true)}#reveal`} target="_blank" rel="noreferrer">
                                    The same, without the connector
                                </a>
                            </div>
                        </section>
                        <section>
                            <h2>Recipe — a word that opens onto a picture</h2>
                            <p>
                                No package of its own: plain GSAP, a few lines above. The picture shows only through the
                                letters; as the scroll goes on the word comes at you from inside the U and leaves the screen,
                                the picture opening out of the letter — and the moment the picture is whole, the page scrolls
                                on. Every time: scroll back, and it closes again. Only the first time: once open, it stays open
                                and shrinks to one screen — no stretch to wait through, up or down, and a reload keeps it so —{" "}
                                <code>once</code>.
                            </p>
                            <div className="row">
                                <Switch href={link(query, "once", false)} current={!once}>
                                    Every time
                                </Switch>
                                {/* Choosing it again plays it again: the tab forgets it was played. */}
                                <Switch
                                    href={link(query, "once", true)}
                                    current={once}
                                    onClick={() => {
                                        try {
                                            sessionStorage.removeItem(`pg-gsap-connector-reveal:${location.pathname}#reveal`);
                                        } catch {}
                                    }}
                                >
                                    Only the first time
                                </Switch>
                            </div>
                            <p>
                                How fast: the scroll the scene takes, <code>--pg-gsap-connector-reveal-length</code> in the CSS
                                — 225svh by default, a little over two screens. Shorter is faster.
                            </p>
                            <div className="row">
                                {["225", "150", "100"].map((l) => (
                                    <Switch key={l} href={link(query, "length", l !== "225", l)} current={length === l}>
                                        {`${l}svh`}
                                    </Switch>
                                ))}
                            </div>
                        </section>
                    </div>

                    <WordReveal
                        id="reveal"
                        picture={<Car />}
                        once={once}
                        length={length === "225" ? undefined : `${length}svh`}
                    />

                    <div className="page" data-pg-scrollbar-gutter="">
                        <section>
                            <h2>After the recipe</h2>
                            <p>Scroll back up: the picture closes into the word again.</p>
                        </section>
                        <section>
                            <h2>Recipe — a video that grows as it passes</h2>
                            <p>
                                No package of its own either: plain GSAP. A 16:9 video in the page; as it comes to the middle of
                                the screen it grows, and as the page goes on it shrinks back to its place. Nothing is pinned —
                                the page scrolls on all the while. It plays while it is in sight and stops when it is not —
                                unless you stopped it: then it waits for you. Its buttons, at the bottom right: sound, play /
                                pause and full screen.
                            </p>
                            <p>
                                Or it waits for play from the start — <code>autoplay={"{false}"}</code>; once played, it plays
                                in sight like the other. A picture to show while it waits is the video&apos;s own{" "}
                                <code>poster</code>.
                            </p>
                            <div className="row">
                                <Switch href={link(query, "autoplay", false)} current={!autoplayOff}>
                                    Plays in sight
                                </Switch>
                                <Switch href={link(query, "autoplay", true, "off")} current={autoplayOff}>
                                    Waits for play
                                </Switch>
                            </div>
                            <p>
                                The light pink is the area kept for it, one screen: nothing around moves or is covered. What it
                                grows to is a box in its middle — the whole area, or less: CSS,{" "}
                                <code>--pg-gsap-connector-grow-to-width</code> and <code>-to-height</code>. Its size at rest,{" "}
                                <code>--pg-gsap-connector-grow-width</code>, and its corners,{" "}
                                <code>--pg-gsap-connector-grow-radius</code>.
                            </p>
                            <div className="row">
                                {(
                                    [
                                        ["full", "The whole area"],
                                        ["wide", "The page's width, 16:9"],
                                        ["1200", "Up to 1200px, 16:9"],
                                        ["split", "The whole area on a computer, 16:9 on a phone"],
                                    ] as const
                                ).map(([to, text]) => (
                                    <Switch key={to} href={link(query, "growto", to !== "full", to)} current={growTo === to}>
                                        {text}
                                    </Switch>
                                ))}
                            </div>
                            <p>
                                A phone can have a video of its own: <code>phoneSrc</code>, the last{" "}
                                <code>&lt;source&gt;</code>, after a wider screen&apos;s with its <code>media</code> — the
                                browser takes the first that fits, as the page loads. Here a phone gets{" "}
                                <code>grow-phone.mp4</code>, upright (9:16): grown, it fills the screen with little cut off; at
                                rest, in the 16:9 frame, its middle shows. A computer gets <code>grow.mp4</code>, 16:9.
                            </p>
                        </section>
                    </div>

                    <VideoGrow
                        id="grow-video"
                        src="/media/grow.mp4"
                        phoneSrc="/media/grow-phone.mp4"
                        label="A video that grows as it passes"
                        autoplay={!autoplayOff}
                        className={GROW_TO[growTo].className}
                        style={GROW_TO[growTo].style}
                    />

                    <div className="page" data-pg-scrollbar-gutter="">
                        <section>
                            <h2>After it</h2>
                            <p>Scroll back up: it grows and shrinks again, the other way.</p>
                        </section>
                        <div className="space" />
                    </div>
                    </main>
                    </SlideOverBanner>
                </div>
                <div className="pg-bodyDown">
                    <footer data-pg-scrollbar-gutter="">A footer, after the page: the banner has let go by then.</footer>
                </div>
            </div>
        </>
    );
}

/* ---------- The example's own: the colour scheme, one for every example ---- */

function SchemeSwitch() {
    const [choice, setChoice] = useScheme();
    // Before the paint, not after it: no flash of the other one.
    useLayoutEffect(() => {
        const system = matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const dark = choice === "dark" || (choice === "system" && system.matches);
            document.documentElement.dataset.scheme = dark ? "dark" : "light";
        };
        apply();
        system.addEventListener("change", apply);
        return () => system.removeEventListener("change", apply);
    }, [choice]);
    return (
        <div className="scheme" role="group" aria-label="Colour scheme">
            {["system", "light", "dark"].map((c) => (
                <button key={c} type="button" aria-pressed={c === choice} onClick={() => setChoice(c)}>
                    {c[0].toUpperCase() + c.slice(1)}
                </button>
            ))}
        </div>
    );
}

function useScheme() {
    const value = useSyncExternalStore(
        listen,
        () => localStorage.getItem("pg-example-scheme") || "system",
        () => "system",
    );
    const set = (next: string) => {
        localStorage.setItem("pg-example-scheme", next);
        dispatchEvent(new Event("pg-example:kept"));
    };
    return [value, set] as const;
}
function listen(changed: () => void) {
    addEventListener("storage", changed);
    addEventListener("pg-example:kept", changed);
    return () => {
        removeEventListener("storage", changed);
        removeEventListener("pg-example:kept", changed);
    };
}
