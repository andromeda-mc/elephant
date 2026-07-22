import { fillPlaceholders, type ExtractPlaceholders } from "./objectPlaceholders";
import * as v from "valibot";

type Message = {
	data: string;
} & Record<string, any>;

interface Job<
	Template extends Message = Message,
	Schema extends v.BaseSchema<any, any, any> = v.BaseSchema<any, any, any>
> {
	template: Template;
	returnSchema: Schema;
}

interface Handler {
	schema: v.BaseSchema<any, any, any>;
	handler: (data: unknown) => void;
}

interface Settings<StartingState, Jobs extends Record<string, Job>> {
	jobs: Jobs;
	startingState: StartingState;

	onSocketOpened: () => void;
	onSocketClosed: (ev: CloseEvent) => void;
	onSocketErrored: () => void;
}

type MessageListener = (response: Message) => void;

export class WebSocketClient<StartingState, Jobs extends Record<string, Job>> {
	socket: WebSocket | undefined;
	private messageListener = new Set<MessageListener>();
	private handlers: Record<string, Handler> = {};

	settings;
	state = $state() as StartingState;

	constructor(settings: Settings<StartingState, Jobs>) {
		this.settings = settings;
		this.state = Object.assign({}, this.settings.startingState);
	}

	private setupEvents() {
		if (!this.socket) {
			throw Error("No connection is open");
		}

		this.socket.onopen = this.settings.onSocketOpened;
		this.socket.onerror = this.settings.onSocketErrored;

		this.socket.onmessage = (event) => {
			const msg = JSON.parse(event.data);

			if (!msg.data) {
				console.warn("Message without command received", msg);
				return;
			}

			return this.handleWsMessage(msg);
		};
	}

	connect(url: string | URL) {
		if (this.socket) {
			throw Error("A connection is already open");
		}

		return new Promise<void>((resolve, reject) => {
			this.socket = new WebSocket(url);

			this.socket.onopen = () => {
				this.setupEvents();
				resolve();
			};

			this.socket.onerror = (ev) => {
				this.disconnect();
				reject(ev);
			};

			this.socket.onclose = (event) => {
				this.socket = undefined;
				this.state = Object.assign({}, this.settings.startingState);
				this.settings.onSocketClosed(event);
			};
		});
	}

	disconnect() {
		this.socket?.close();
	}

	private handleWsMessage(msg: Message) {
		const command = msg.data;

		for (const listener of this.messageListener) {
			listener(msg);
		}

		const handler = this.handlers[command];
		if (!handler) return;

		const result = v.safeParse(handler.schema, msg);
		if (!result.success) {
			console.warn(`Handler for command "${command}" found, but schema validation failed`, msg);
			return;
		}

		handler.handler(result.output);
	}

	addMessageListener(listener: MessageListener) {
		this.messageListener.add(listener);
	}

	removeMessageListener(listener: MessageListener) {
		this.messageListener.delete(listener);
	}

	runJob<Name extends keyof Jobs>(
		name: Name,
		placeholders: ExtractPlaceholders<Jobs[Name]["template"]>
	): Promise<v.InferOutput<Jobs[Name]["returnSchema"]>> {
		const job = this.settings.jobs[name];
		const sendCommand = job.template.data;

		return new Promise((resolve, reject) => {
			if (!this.socket) {
				return reject(Error("No connection is open"));
			}

			const listener: MessageListener = (message) => {
				if (message.responseTo !== sendCommand) return;

				this.removeMessageListener(listener);
				if (message.data === "exception") {
					return reject(message);
				} else {
					return resolve(message);
				}
			};

			this.addMessageListener(listener);

			const message = fillPlaceholders(job.template, placeholders);
			const msg = JSON.stringify(message);

			this.socket.send(msg);
		});
	}

	addHandler<Schema extends v.BaseSchema<any, any, any>>(
		command: string,
		schema: Schema,
		handler: (data: v.InferOutput<Schema>) => void
	) {
		this.handlers[command] = { schema, handler };
	}
}

export type ReturnTypeOfJob<
	C extends { settings: Settings<unknown, Record<string, Job>> },
	Name extends keyof C["settings"]["jobs"]
> = Promise<v.InferOutput<C["settings"]["jobs"][Name]["returnSchema"]>>;
