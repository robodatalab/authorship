# Function calls

This library calls functions across the boundary between two programs that
exchange messages, for example a client and a server, or a page and a worker.
The caller imports the remote function and passes it to `call` together with its
arguments:

```ts
const size = await FunctionCalls.call(Files.save, "a.author");
```

Message types, handlers and registration code are not required.

| File | Purpose |
| --- | --- |
| `function_calls.ts` | Runtime API: `call`, `bindOutboundChannel`, `bindInboundChannel` |
| `bind_calls.ts` | Build step, used as a webpack loader and in a Vitest plugin |

## For Developers

Functions cannot be serialized, so a call is transmitted as the path of the
function and its arguments. The path consists of the module identifier and the
names of the members that lead to the function, for example
`src/server/files` → `openFiles` → `37` → `rename`. The receiver resolves the
path, invokes the function and returns the result.

The build step generates both sides of this lookup from the source code.

**Caller.** In the first argument of each `call`, the imported module is
replaced with a reference that carries the module identifier:

```ts
// Source
FunctionCalls.call(Files.save, "a.author");

// Output
FunctionCalls.call(
    FunctionCalls.remoteModule<typeof Files>("src/server/files").save,
    "a.author",
);
```

The remote module is therefore excluded from the caller's bundle, provided that
the caller does not use it elsewhere. Its types are preserved.

**Receiver.** Each `bindInboundChannel` receives a table of the modules used in
`call` expressions in the caller's source folder:

```ts
// Source
FunctionCalls.bindInboundChannel(channel);

// Output
import * as CalledModule0 from "/project/src/server/files";
FunctionCalls.bindInboundChannel(channel, {
    "src/server/files": CalledModule0,
});
```

## For Users

Set up the config files once per project. After that, a remote call requires no
further configuration.

### Configuring the project

The examples assume a project with two programs, `src/client` and `src/server`,
and this library in `src/messaging`.

#### webpack.config.js

webpack builds each program and runs the build step on its source files. Add
`bind_calls.ts` to the TypeScript rule of both programs, after `ts-loader`:

```js
const serverConfig = {
    entry: "./src/server/main.ts",
    module: {
        rules: [
            {
                test: /\.tsx?$/,
                exclude: /node_modules/,
                use: [
                    { loader: "ts-loader" },
                    {
                        loader: path.resolve(__dirname, "src/messaging/bind_calls.ts"),
                        options: {
                            callerFolders: [path.resolve(__dirname, "src/client")],
                        },
                    },
                ],
            },
        ],
    },
};
```

`callerFolders` is the source folder of the program that calls this one. The
server is called by the client, so its configuration lists `src/client`. The
client's configuration is the same, except that it lists `src/server`.

#### package.json

The build step is written in TypeScript, which Node.js must be allowed to load.
Build both programs from the project folder:

```json
"scripts": {
    "compile": "NODE_OPTIONS=--experimental-strip-types webpack"
}
```

#### tsconfig.json

```json
"compilerOptions": {
    "lib": ["ES2022", "ES2024.Promise", "DOM"]
}
```

#### vitest.config.ts

Required only if tests execute remote calls. Vitest does not use the webpack
configuration, so the build step is added as a plugin:

```ts
import * as path from "node:path";
import * as VitestConfig from "vitest/config";
import * as BindCalls from "./src/messaging/bind_calls";

const CALLER_FOLDERS = [
    path.resolve("src/client"),
    path.resolve("src/server"),
    path.resolve("tests"),
];

const bindCallsPlugin = {
    name: "bind-calls",
    enforce: "pre" as const,
    transform(source: string, file: string) {
        return BindCalls.bindCalls(source, file, CALLER_FOLDERS);
    },
};

export default VitestConfig.defineConfig({
    plugins: [bindCallsPlugin],
});
```

`CALLER_FOLDERS` lists every folder that contains remote calls.

### Using it in the code

#### 1. Connect the programs

A channel carries messages in one direction. The sender binds the outbound end
and the receiver binds the inbound end. Results are returned through a channel in
the opposite direction, so each program normally binds one of each:

```ts
// src/server/main.ts and src/client/main.ts
import * as FunctionCalls from "../messaging/function_calls";

const inbound = FunctionCalls.bindInboundChannel(channel);
const outbound = FunctionCalls.bindOutboundChannel(channel);
```

`channel` is the connection between the programs. Any transport that delivers
strings in order can be used, provided that it implements these interfaces:

```ts
interface OutboundChannel {
    postMessage(message: string): unknown;
}

interface InboundChannel {
    onDidReceiveMessage(listener: (message: string) => void): Disposable;
}
```

Bind the channels before the first call. A call made earlier, for example while
the modules are still being imported, rejects with
`Cannot reach <path>: no outbound channel is bound`. Call `dispose()` on both
ends when the connection closes.

#### 2. Export the function

Export the function, or an object that provides it, from a module of the program
that executes it:

```ts
// src/server/files.ts
export function save(path: string): number { ... }
export const openFiles: OpenFile[] = [];
```

#### 3. Call the function

Import the module in the other program and pass the function to `call`:

```ts
// src/client/buttons.ts
import * as FunctionCalls from "../messaging/function_calls";
import * as Files from "../server/files";

const size = await FunctionCalls.call(Files.save, "a.author");
await FunctionCalls.call(Files.openFiles[37].rename, "b.author");
```

Arguments and results are type-checked against the signature of the remote
function. Calls from the server to the client use the same syntax.

#### Dedicated channels

Each inbound channel has a separate queue. To prevent long-running functions
from delaying other calls, assign their modules to a dedicated inbound channel:

```ts
FunctionCalls.bindInboundChannel(channel);
FunctionCalls.bindInboundChannel(channel, { Jobs });
```

Modules assigned to a dedicated channel are omitted from the default table. Both
channels must be bound in the same file.

## API

### `call(remoteFunction, ...args)`

Invokes `remoteFunction` in the receiving program. Returns a promise that
resolves with the result, or rejects if the function throws or cannot be found.

### `bindOutboundChannel(channel)`

Sends subsequent calls and results through `channel`, which must implement
`postMessage(message: string)`. Returns a `Disposable`. Calls still awaiting a
result when it is disposed are treated as not found.

### `bindInboundChannel(channel, calledModules?)`

Executes the calls received through `channel`, which must implement
`onDidReceiveMessage(listener)`. `calledModules` assigns modules to a dedicated
channel; if omitted, the build step supplies the table. Returns a `Disposable`.

## Behavior

### Execution order

Calls received through one inbound channel are executed sequentially, in order
of arrival. A call starts only after the previous one has completed. Functions
that await each other through the same pair of channels cause a deadlock.

### Errors

An exception thrown by the remote function rejects the promise with an `Error`
that has the same message. The original error type and stack trace are not
preserved. If the path cannot be resolved, the promise rejects with
`Nothing to call at <path>`.

### Multiple receivers

A call is sent through every bound outbound channel and is executed by every
receiver that resolves the path. The promise resolves with the first result. To
address a single client, call an object that exists only in that client, for
example `Clients.clients[clientId].show`.

### One-way channels

Without a channel in the opposite direction, the function is executed but the
promise does not settle. Do not await such calls.

## Limitations

- Arguments and results are serialized as JSON. An instance of a class keeps its
  type if the class is exported and has `serialize(): string` and
  `static deserialize(text: string)`. An instance of any other class rejects the
  call. A subclass must be named in the type of the argument or the result.
- The remote function must be accessed through a namespace import
  (`import * as Files`) or through a declaration exported by the calling file.
  Any other expression causes a build error that reports the file and line.
- The receiver does not authenticate callers, and every member of a module in the
  table can be called. Connect trusted programs only.
- `crypto.randomUUID` and `Promise.withResolvers` are required: Node.js 22 or
  later, or a current browser in a secure context (HTTPS or localhost).
