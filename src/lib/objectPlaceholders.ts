import * as v from "valibot";

export const Placeholders = {
	String: { placeholder: v.string() },
	Number: { placeholder: v.number() },
	Schema: function <Schema extends v.BaseSchema<any, any, any>>(schema: Schema) {
		return { placeholder: schema };
	}
};

type ExtractPlaceholdersFromArray<T extends readonly unknown[]> = T extends readonly [
	infer First,
	...infer Rest
]
	? ExtractPlaceholders<First> extends never
		? ExtractPlaceholdersFromArray<Rest>
		: [ExtractPlaceholders<First>, ...ExtractPlaceholdersFromArray<Rest>]
	: [];

export type ExtractPlaceholders<T> = T extends {
	placeholder: infer Schema extends v.BaseSchema<any, any, any>;
}
	? v.InferOutput<Schema>
	: T extends readonly unknown[]
		? ExtractPlaceholdersFromArray<T>
		: T extends object
			? {
					[
						K in keyof T as ExtractPlaceholders<T[K]> extends never ? never : K
					]: ExtractPlaceholders<T[K]>;
				}
			: never;

export type FillTemplate<T> = T extends {
	placeholder: infer Schema extends v.BaseSchema<any, any, any>;
}
	? v.InferOutput<Schema>
	: T extends readonly unknown[]
		? {
				[K in keyof T]: FillTemplate<T[K]>;
			}
		: T extends object
			? {
					[K in keyof T]: FillTemplate<T[K]>;
				}
			: T;

export function fillPlaceholders<T>(template: T, placeholders: ExtractPlaceholders<T>) {
	function walkObject(subObject: any, subPlaceholders: any) {
		if (Array.isArray(subObject)) {
			for (let idx = 0, cnt = 0; idx < subObject.length; idx++) {
				const element = subObject[idx];

				if (element.placeholder) {
					subObject[idx] = v.parse(element.placeholder, subPlaceholders[cnt]);
					cnt++;
				} else if (typeof element === "object") {
					walkObject(subObject[idx], subPlaceholders[cnt]);
					cnt++;
				}
			}
		} else if (typeof subObject === "object") {
			for (const entry of Object.entries(subObject)) {
				const [key, value] = entry as any;

				if (value.placeholder) {
					subObject[key] = v.parse(value.placeholder, subPlaceholders[key]);
				} else if (typeof value === "object") {
					walkObject(subObject[key], subPlaceholders[key]);
				}
			}
		}
	}

	const result = Object.assign({}, template);
	walkObject(result, placeholders);
	return result as FillTemplate<T>;
}
