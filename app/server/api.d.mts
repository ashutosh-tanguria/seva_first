import type { IncomingMessage, ServerResponse } from 'node:http';
export function createApi(revision?: () => number): (request: IncomingMessage, response: ServerResponse, next: () => void) => void;
