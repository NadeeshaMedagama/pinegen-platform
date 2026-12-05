"use client";

import { io, Socket } from "socket.io-client";
import getConfig from "@/app/utils/config";

type EventHandler<T = any> = (payload: T) => void;
const SOCKET_LOG_PREFIX = "[SOCKET]";
const SERVER_LOGGABLE_STREAM_TYPES = new Set([0, 2, 6, 7, 8, 9, 21, 26, 30, 101]);

export interface AIStreamEvent {
  type: number | string;
  thread_id?: string;
  data?: Record<string, unknown> | null;
}

export interface SocketEventMap {
  AIStream: AIStreamEvent;
}

export const SOCKET_EVENTS = {
  AI_STREAM: "AIStream" as const,
};

interface SocketStreamOptions<K extends keyof SocketEventMap> {
  eventName: K;
  threadId?: string | null;
}

class SocketService {
  private socket: Socket | null = null;
  private baseUrl: string | null = null;
  private connectPromise: Promise<Socket> | null = null;
  private streamEventCounter = 0;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;

  private log(
    message: string,
    context?: Record<string, any>,
    options?: { toServer?: boolean },
  ) {
    if (!options?.toServer) {
      return;
    }
    fetch("/api/socket-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `${SOCKET_LOG_PREFIX} ${message}`,
        level: "info",
        context,
        timestamp: new Date().toISOString(),
      }),
    }).catch(() => {
      // Logging should never break socket behavior.
    });
  }

  private wireLifecycleDebugLogs(socket: Socket) {
    socket.on("connect", () => {
      this.log(
        "Connected",
        { socketId: socket.id, url: this.baseUrl },
        { toServer: true },
      );
    });

    socket.on("disconnect", (reason) => {
      this.log(
        "Disconnected",
        { reason, socketId: socket.id },
        { toServer: true },
      );
    });

    socket.on("reconnect_attempt", (attempt) => {
      this.log("Reconnect attempt", { attempt }, { toServer: true });
    });

    socket.on("reconnect", (attempt) => {
      this.log(
        "Reconnected",
        { attempt, socketId: socket.id },
        { toServer: true },
      );
    });

    socket.on("connect_error", (error: Error) => {
      this.log(
        "Connect error",
        {
          message: error?.message || "unknown",
          socketId: socket.id,
        },
        { toServer: true },
      );
    });
  }

  private startHeartbeat(socket: Socket) {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    // Lightweight client-side watchdog. It keeps visibility into long-running idle periods
    // and nudges reconnects when the browser still has a socket instance but it's disconnected.
    this.heartbeatInterval = setInterval(() => {
      if (!this.socket || this.socket !== socket) return;

      if (socket.connected) {
        this.log(
          "Heartbeat: socket healthy",
          {
            socketId: socket.id,
            transport: (socket.io.engine as any)?.transport?.name,
          },
          { toServer: this.streamEventCounter % 20 === 0 },
        );
        return;
      }

      this.log(
        "Heartbeat: socket disconnected, reconnecting",
        { socketId: socket.id, active: socket.active },
        { toServer: true },
      );

      try {
        socket.connect();
      } catch {
        // no-op: Socket.IO internal retry strategy remains active.
      }
    }, 15000);
  }

  private getSocketUrl(apiUrl: string): string {
    const configSocketUrl = getConfig().SOCKET_IO_URL?.trim();
    return configSocketUrl || apiUrl;
  }

  async connect(apiUrl: string): Promise<Socket> {
    const socketUrl = this.getSocketUrl(apiUrl);
    this.log(
      "Connect requested",
      { socketUrl, hasExistingSocket: !!this.socket },
      { toServer: true },
    );

    if (this.socket && this.socket.connected && this.baseUrl === socketUrl) {
      this.log(
        "Reusing connected socket",
        { socketId: this.socket.id, socketUrl },
        { toServer: true },
      );
      return this.socket;
    }

    // Reuse the same socket instance for this backend URL and let Socket.IO reconnect.
    if (this.socket && this.baseUrl === socketUrl) {
      if (this.connectPromise) {
        return this.connectPromise;
      }

      this.connectPromise = new Promise((resolve, reject) => {
        const socket = this.socket as Socket;

        const onConnect = () => {
          socket.off("connect_error", onError);
          this.connectPromise = null;
          resolve(socket);
        };

        const onError = (error: Error) => {
          socket.off("connect", onConnect);
          this.connectPromise = null;
          reject(error);
        };

        socket.once("connect", onConnect);
        socket.once("connect_error", onError);

        if (!socket.connected) {
          this.log(
            "Reconnecting existing socket instance",
            {
              socketId: socket.id,
              socketUrl,
            },
            { toServer: true },
          );
          socket.connect();
        }
      });

      return this.connectPromise;
    }

    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.baseUrl = socketUrl;

    this.connectPromise = new Promise((resolve, reject) => {
      const socket = io(socketUrl, {
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        randomizationFactor: 0.5,
        timeout: 20000,
      });

      const onConnect = () => {
        socket.off("connect_error", onError);
        this.socket = socket;
        this.connectPromise = null;
        this.log(
          "Initial connection established",
          {
            socketId: socket.id,
            socketUrl,
          },
          { toServer: true },
        );
        resolve(socket);
      };

      const onError = (error: Error) => {
        socket.off("connect", onConnect);
        this.connectPromise = null;
        this.log(
          "Initial connection failed",
          {
            socketUrl,
            message: error?.message || "unknown",
          },
          { toServer: true },
        );
        reject(error);
      };

      this.wireLifecycleDebugLogs(socket);
      this.startHeartbeat(socket);
      socket.once("connect", onConnect);
      socket.once("connect_error", onError);
    });

    return this.connectPromise;
  }

  getSocketId(): string | null {
    return this.socket?.id ?? null;
  }

  on<K extends keyof SocketEventMap>(
    eventName: K,
    handler: EventHandler<SocketEventMap[K]>,
  ): () => void {
    if (!this.socket) {
      return () => {};
    }

    const rawSocket = this.socket as any;
    rawSocket.on(eventName, handler);
    return () => (this.socket as any)?.off(eventName, handler);
  }

  createEventReadableStream<K extends keyof SocketEventMap>(
    options: SocketStreamOptions<K>,
  ): { stream: ReadableStream<Uint8Array>; cleanup: () => void } {
    const { eventName, threadId } = options;
    const socket = this.socket;
    const encoder = new TextEncoder();

    if (!socket) {
      return {
        stream: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.error(new Error("Socket is not connected."));
          },
        }),
        cleanup: () => {},
      };
    }

    let closed = false;
    let controllerRef: ReadableStreamDefaultController<Uint8Array> | null =
      null;

    const closeStream = () => {
      if (closed) return;
      closed = true;
      if (controllerRef) {
        try {
          controllerRef.close();
        } catch {
          // no-op
        }
      }
    };

    const handleEvent = (payload: SocketEventMap[K]) => {
      if (closed) return;
      if (threadId && payload?.thread_id && payload.thread_id !== threadId)
        return;

      const sseLikeEvent = `data: ${JSON.stringify(payload)}\n\n`;
      controllerRef?.enqueue(encoder.encode(sseLikeEvent));
      this.streamEventCounter += 1;

      // Keep console insight, but avoid terminal spam:
      // - always for key lifecycle/result types
      // - plus every 25th event as heartbeat visibility
      const shouldLogToServer =
        SERVER_LOGGABLE_STREAM_TYPES.has(Number(payload?.type)) ||
        this.streamEventCounter % 25 === 0;

      const eventType = payload?.type;
      this.log(
        `Event received (type ${String(eventType)})`,
        {
          eventName,
          type: eventType,
          threadId: payload?.thread_id,
          count: this.streamEventCounter,
        },
        { toServer: shouldLogToServer },
      );

      if (payload?.type === 7) {
        closeStream();
      }
    };

    let disconnectGraceTimer: ReturnType<typeof setTimeout> | null = null;
    const clearDisconnectGraceTimer = () => {
      if (disconnectGraceTimer) {
        clearTimeout(disconnectGraceTimer);
        disconnectGraceTimer = null;
      }
    };

    const handleDisconnect = (reason: string) => {
      this.log(
        "Stream socket disconnected; waiting for reconnect grace window",
        { eventName, threadId, reason },
        { toServer: true },
      );
      clearDisconnectGraceTimer();
      disconnectGraceTimer = setTimeout(() => {
        this.log(
          "Stream socket reconnect grace expired; closing stream",
          { eventName, threadId, reason },
          { toServer: true },
        );
        closeStream();
      }, 90000);
    };

    const handleReconnect = () => {
      clearDisconnectGraceTimer();
      this.log(
        "Stream socket reconnected within grace window",
        { eventName, threadId, socketId: socket.id },
        { toServer: true },
      );
    };

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const rawSocket = socket as any;
        controllerRef = controller;
        rawSocket.on(eventName, handleEvent);
        rawSocket.on("disconnect", handleDisconnect);
        rawSocket.on("connect", handleReconnect);
      },
      cancel() {
        closeStream();
      },
    });

    const cleanup = () => {
      const rawSocket = socket as any;
      rawSocket.off(eventName, handleEvent);
      rawSocket.off("disconnect", handleDisconnect);
      rawSocket.off("connect", handleReconnect);
      clearDisconnectGraceTimer();
      this.log(
        "Stream listener cleaned up",
        { eventName, threadId },
        { toServer: true },
      );
      closeStream();
    };

    return { stream, cleanup };
  }
}

export const socketService = new SocketService();
