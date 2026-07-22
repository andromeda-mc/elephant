import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { con } from "./client.svelte";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, "child"> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, "children"> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };

export function assembleRootPath(): string {
	const u = con.socket?.url;
	if (!u) {
		throw Error("No connection is open");
	}

	const url = new URL(u);
	return `/app/${url.protocol.slice(0, -1)}/${url.host}/`;
}
