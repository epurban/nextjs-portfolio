"use client";

import { AppIcon, AppStoreLink } from "@/components/AppStoreLink";
import { PhoneFrame, Recording, SAMPLE_PICK, WidgetScreen, type Pick } from "@/components/WidgetPhone";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";
import type { AppStats } from "@/lib/app-store";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";

const STEPS = [
  { id: "webview", title: "It’s a web page inside a native app", text: "The widget is a Pick6 page, shown in a webview in the DraftKings Sports app." },
  {
    id: "bridge",
    title: "It talks to the native app around it",
    text: "A tap sends a message via our native bridge package, which deeplinks to our Pick6 product.",
  },
  { id: "testing", title: "I led testing across iOS, Android and web", text: "I led functional testing and bug tracking across the native iOS, native Android and web teams." },
  {
    id: "scaling",
    title: "We made it fast and ready to scale",
    text: "The widget would bring Pick6 web an expected 3x in traffic at peak. I scoped Redis caching for its routes, cut the API calls made before first render, load tested, and raised our scaling profiles.",
  },
] as const;

type StepId = (typeof STEPS)[number]["id"];

const CAPACITY = { before: 4, after: 12 };

interface WidgetStoryProps {
  /** A screen recording to play in the phone. Without one, the phone shows a drawing that can be tapped. */
  recording?: string;
  /** The App Store numbers of the app the widget is in. */
  appStats?: AppStats | null;
}

export const WidgetStory = ({ recording, appStats = null }: WidgetStoryProps) => {
  const scrollToElement = useSmoothScroll();
  const stageRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const listRef = useRef<HTMLUListElement>(null);
  const swipeRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [step, setStep] = useState<StepId>("webview");
  const [pick, setPick] = useState<Pick | null>(null);
  const [opened, setOpened] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scaled, setScaled] = useState(false);

  useEffect(
    () => () => {
      clearTimeout(timerRef.current);
      clearTimeout(swipeRef.current);
    },
    [],
  );

  const later = (action: () => void, ms: number) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(action, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms);
  };

  /** How far each step's card is from the middle of the row they are swiped in on small screens. */
  const getOffsets = (list: HTMLUListElement) => {
    const middle = (element: Element) => element.getBoundingClientRect().left + element.clientWidth / 2;
    return Array.from(list.children, (card) => middle(card) - middle(list));
  };

  const showStep = (next: StepId) => {
    setStep(next);
    const list = listRef.current;
    if (!list || list.scrollWidth <= list.clientWidth) return;
    const left = list.scrollLeft + getOffsets(list)[STEPS.findIndex(({ id }) => id === next)];
    list.scrollTo({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  const showPick = (next: Pick) => {
    showStep("bridge");
    setLoading(false);
    setPick(next);
    later(() => setOpened(true), 900);
  };

  const goBack = () => {
    clearTimeout(timerRef.current);
    setOpened(false);
    setPick(null);
  };

  /** The tab was tapped, not the widget, so no message is sent. */
  const openTab = () => {
    clearTimeout(timerRef.current);
    if (step !== "testing") showStep("bridge");
    setOpened(true);
  };

  /** Shows one of the widget's states, for the testing step. */
  const showState = (nextPick: Pick | null, nextLoading: boolean) => {
    clearTimeout(timerRef.current);
    setOpened(false);
    setPick(nextPick);
    setLoading(nextLoading);
  };

  const start = (next: StepId) => {
    goBack();
    setStep(next);
    setLoading(false);
    setScaled(false);
    if (next === "bridge") later(() => showPick(SAMPLE_PICK), 600);
    if (next === "scaling") later(() => setScaled(true), 700);
    if (next === "testing") {
      showState(null, true);
      later(() => {
        showState(null, false);
        later(() => showState(SAMPLE_PICK, false), 1400);
      }, 1400);
    }
  };

  const goTo = (next: StepId) => {
    start(next);
    showStep(next);
    // In a short window the top of the phone can be out of sight.
    const stage = stageRef.current;
    if (stage && stage.getBoundingClientRect().top < 0) scrollToElement(stage);
  };

  /** Starts the step whose card a swipe ended on. Runs once the row has stopped moving. */
  const handleSwipe = () => {
    clearTimeout(swipeRef.current);
    swipeRef.current = setTimeout(() => {
      const list = listRef.current;
      if (!list || list.scrollWidth <= list.clientWidth) return;
      const distances = getOffsets(list).map(Math.abs);
      const { id } = STEPS[distances.indexOf(Math.min(...distances))];
      if (id !== step) start(id);
    }, 120);
  };

  // The states to test can only be shown by the drawing.
  const filmed = recording && step !== "testing";
  const messages = [
    { text: "Someone taps the widget", done: filmed || pick !== null },
    { text: "The page sends a message over the bridge", done: filmed || pick !== null },
    { text: "The app opens the deeplink", done: filmed || (opened && pick !== null) },
    { text: "Pick6 opens in the Pick’Em tab", done: filmed || (opened && pick !== null) },
  ];
  const states = [
    { name: "Loading", on: loading, pick: null, loading: true },
    { name: "Ready", on: !loading && !pick, pick: null, loading: false },
    { name: "Picked", on: !loading && pick !== null, pick: SAMPLE_PICK, loading: false },
  ];

  return (
    <div className="grid gap-x-12 gap-y-5 lg:gap-y-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:grid-rows-[auto_auto_1fr]">
      <div>
        <div className="mb-4 flex items-center gap-3 sm:gap-4">
          <AppIcon className="size-14 sm:size-[72px]" />
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tighter text-balance">
            Pick6, inside the <AppStoreLink stats={appStats} />
          </h2>
        </div>
        <p className="max-w-[60ch]">
          I architected the widget that brings Pick6 players into our most popular native app, and led its development across teams. {recording ? "Pick a part of the story." : "Pick a part of the story, or tap the phone."}
        </p>
      </div>
      <div className="min-w-0">
        <ul
          ref={listRef}
          onScroll={handleSwipe}
          className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 [scrollbar-width:none] lg:-mx-4 lg:block lg:space-y-1 lg:overflow-visible lg:px-0"
        >
          {STEPS.map(({ id, title, text }) => (
            <li key={id} className="w-[88%] shrink-0 snap-center lg:w-auto">
              <button
                type="button"
                aria-pressed={step === id}
                onClick={() => goTo(id)}
                className={cn(
                  "flex size-full cursor-pointer flex-col rounded-xl px-4 py-3 text-left outline-none transition-colors ring-inset focus-visible:ring-2 focus-visible:ring-blue-500 max-lg:bg-muted",
                  step === id ? "bg-muted" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="mb-0.5 block text-lg leading-snug font-semibold tracking-tight">{title}</span>
                <span className="block max-lg:text-[15px] max-lg:leading-snug">{text}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-1 flex justify-center lg:hidden">
          {STEPS.map(({ id }, index) => (
            <button
              key={id}
              type="button"
              aria-label={`Part ${index + 1} of ${STEPS.length}`}
              aria-current={step === id}
              onClick={() => goTo(id)}
              className="flex size-8 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className={cn("size-2 rounded-full transition-colors", step === id ? "bg-foreground" : "bg-foreground/25")} />
            </button>
          ))}
        </div>
      </div>
      <div ref={stageRef} className="flex scroll-mt-[66px] flex-col items-center gap-8 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:flex-row">
        <div data-testid="step-detail" className="hidden min-h-[230px] w-[210px] flex-col lg:order-last lg:flex">
          {step === "webview" && (
            <div className="space-y-3">
              <p>{filmed ? "The widget is a web page." : "Outlined in blue is Pick6, a web page."}</p>
              <p className="text-muted-foreground">Everything around it is the native app.</p>
              {!filmed && <p>Tap More or Less to see what happens.</p>}
            </div>
          )}
          {step === "bridge" && (
            <ol>
              {messages.map(({ text, done }) => (
                <li key={text} className={cn("border-b border-border py-2.5 transition-colors motion-reduce:transition-none", !done && "text-muted-foreground")}>
                  {text}
                </li>
              ))}
            </ol>
          )}
          {step === "testing" && (
            <>
              <p className="mb-3">The widget has to work in every state. Try them:</p>
              <div className="flex flex-col gap-2">
                {states.map(({ name, on, ...state }) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => showState(state.pick, state.loading)}
                    className={cn(
                      "min-h-11 cursor-pointer rounded-lg border-2 px-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                      on ? "border-blue-500" : "border-border",
                    )}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </>
          )}
          {step === "scaling" && (
            <>
              <div aria-hidden className="mb-3.5 grid grid-cols-6 gap-2 lg:grid-cols-4">
                {Array.from({ length: CAPACITY.after }, (_, i) => (
                  <div
                    key={i}
                    style={{ transitionDelay: `${Math.max(0, i - CAPACITY.before) * 60}ms` }}
                    className={cn("aspect-square rounded-lg bg-primary transition-opacity motion-reduce:transition-none", i >= CAPACITY.before && !scaled && "opacity-0")}
                  />
                ))}
              </div>
              <p>{scaled ? "After: scaled up for the expected traffic" : "Before: normal Pick6 capacity"}</p>
            </>
          )}
        </div>
        <PhoneFrame>
          {filmed ? (
            <Recording src={recording} />
          ) : (
            <WidgetScreen
              outlined={step === "webview"}
              loading={loading}
              pick={pick}
              opened={opened}
              onPick={step === "testing" ? (next) => showState(next, false) : showPick}
              onOpen={openTab}
              onBack={goBack}
            />
          )}
        </PhoneFrame>
        <p role="status" className="sr-only">
          {step === "bridge" && opened && pick && `Pick6 opened in the Pick’Em tab with ${pick.player.name}`}
        </p>
      </div>
      <a
        href="https://pick6.draftkings.com/static-app/osb/merch-widget"
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-11 items-center justify-self-center underline underline-offset-4 outline-none hover:text-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500 lg:-mt-4 lg:self-start lg:justify-self-start"
      >
        See the live widget route
      </a>
    </div>
  );
};
