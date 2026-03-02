import { io } from "socket.io-client";

let socket;

export function connectWS() {
  if (!socket) {
    socket = io("http://localhost:4600");
  }
  return socket;
}