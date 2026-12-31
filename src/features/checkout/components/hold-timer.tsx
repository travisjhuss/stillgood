"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { extendHoldAction } from "../checkout-actions";
import { HOLD_MINUTES, WARNING_SECONDS, formatTimeLeft } from "../hold-rules";

const TICK_MS = 1000;
const NO_EXTENSION = "The hold cannot be extended again.";

type HoldTimerProps = {
  listingId: string;
  /** Counted by the server, so a wrong clock on the buyer's device does not matter. */
  secondsLeft: number;
  isExtended: boolean;
  /** Called once, when the time is up. */
  onEnd: () => void;
};

/**
 * Shows the time left on the hold, warns near the end and offers the one extension. The clock
 * is not read out every second. Screen readers hear only the warning and the extension.
 */
export function HoldTimer({ listingId, onEnd, ...initial }: HoldTimerProps) {
  const [secondsLeft, setEndsIn] = useCountdown(initial.secondsLeft, onEnd);
  const [isExtended, setIsExtended] = useState(initial.isExtended);
  const [wasJustExtended, setWasJustExtended] = useState(false);
  const [isExtending, setIsExtending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const box = useRef<HTMLDivElement>(null);

  const isEnding = secondsLeft <= WARNING_SECONDS;
  const title = isEnding
    ? "2 minutes left to pay."
    : wasJustExtended
      ? `${HOLD_MINUTES} more minutes added.`
      : isExtended
        ? "Held for you."
        : `Held for you for ${HOLD_MINUTES} minutes.`;

  async function extend() {
    if (isExtending) return;
    setIsExtending(true);
    const result = await extendHoldAction(listingId).catch(() => ({
      error: "That did not work. Check your connection and try again.",
    }));
    setIsExtending(false);
    if ("error" in result) return setProblem(result.error);

    setProblem(undefined);
    setEndsIn(result.secondsLeft);
    setIsExtended(true);
    setWasJustExtended(true);
    // The button is about to go away, and focus must not go with it.
    box.current?.focus();
  }

  return (
    <div ref={box} tabIndex={-1}>
      <p role="status" className="sr-only">
        {isEnding && `${title} ${isExtended ? NO_EXTENSION : "You can add 10 minutes, one time."}`}
        {!isEnding && wasJustExtended && `${title} This was your one extension.`}
      </p>
      <Message variant="notice" title={title} isAnnounced={false}>
        <p>
          <span role="timer">{formatTimeLeft(secondsLeft)}</span> left.
        </p>
        {isEnding && isExtended && <p>{NO_EXTENSION}</p>}
        {!isEnding && wasJustExtended && <p>This was your one extension.</p>}
        {isEnding && !isExtended && (
          <div className="flex flex-col gap-3 pt-1">
            <p>You can add {HOLD_MINUTES} minutes, one time.</p>
            <Button variant="outline" onClick={extend} aria-disabled={isExtending}>
              {isExtending ? "Adding time" : `Add ${HOLD_MINUTES} more minutes`}
            </Button>
          </div>
        )}
        {problem && <p role="alert">{problem}</p>}
      </Message>
    </div>
  );
}

/** Counts down to zero, and stays right after the page was asleep or in the background. */
function useCountdown(initialSeconds: number, onEnd: () => void) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const endsAt = useRef<number | null>(null);
  const callOnEnd = useRef(onEnd);
  useEffect(() => {
    callOnEnd.current = onEnd;
  }, [onEnd]);

  useEffect(() => {
    endsAt.current = Date.now() + initialSeconds * TICK_MS;
    let hasEnded = false;
    const tick = () => {
      const left = Math.max(0, ((endsAt.current ?? 0) - Date.now()) / TICK_MS);
      setSecondsLeft(left);
      if (left > 0 || hasEnded) return;
      hasEnded = true;
      callOnEnd.current();
    };
    const timer = setInterval(tick, TICK_MS);
    // Browsers slow timers down in hidden tabs, so catch up as soon as the buyer is back.
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [initialSeconds]);

  const setEndsIn = (seconds: number) => {
    endsAt.current = Date.now() + seconds * TICK_MS;
    setSecondsLeft(seconds);
  };
  return [secondsLeft, setEndsIn] as const;
}
