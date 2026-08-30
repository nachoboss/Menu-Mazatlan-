"use client";

import { useEffect, useCallback, useRef } from "react";

type EventHandler = (event: { type: string; data?: unknown }) => void;

export function useRealtime(onEvent: EventHandler) {
  const handlerRef = useRef(onEvent);
  handlerRef.current = onEvent;

  const connect = useCallback(() => {
    const source = new EventSource("/api/events");

    source.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.type !== "heartbeat" && data.type !== "connected") {
          handlerRef.current(data);
        }
      } catch {
        // ignore parse errors
      }
    };

    source.onerror = () => {
      source.close();
      setTimeout(connect, 3000);
    };

    return source;
  }, []);

  useEffect(() => {
    const source = connect();
    return () => source.close();
  }, [connect]);
}
