import type { zh } from "./messages/zh.ts";

type DeepString<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly DeepString<U>[]
    : T extends object
      ? { [K in keyof T]: DeepString<T[K]> }
      : T;

export type Messages = DeepString<typeof zh>;

export type Vars = Record<string, string | number>;

export type Translate = (key: string, vars?: Vars) => string;
